package postgres

import (
    "context"
    "errors"
    "fmt"
    "strings"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/jackc/pgx/v5"
    "github.com/jackc/pgx/v5/pgxpool"
)

type stockMovementRepository struct {
    pool *pgxpool.Pool
}

func NewStockMovementRepository(pool *pgxpool.Pool) domain.StockMovementRepository {
    return &stockMovementRepository{pool: pool}
}

func (r *stockMovementRepository) RecordMovement(ctx context.Context, m *domain.StockMovement) (*domain.StockMovement, error) {
    tx, err := r.pool.Begin(ctx)
    if err != nil {
        return nil, fmt.Errorf("begin tx: %w", err)
    }
    defer tx.Rollback(ctx)

    // 1. Lock baris produk (pessimistic locking)
    var currentStock int
    var sku, name string
    err = tx.QueryRow(ctx, `
        SELECT stock, sku, name
        FROM products
        WHERE id = $1
        FOR UPDATE
    `, m.ProductID).Scan(&currentStock, &sku, &name)
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return nil, domain.ErrProductNotFound
        }
        return nil, fmt.Errorf("lock product: %w", err)
    }

    // 2. Hitung saldo stok baru sesuai tipe mutasi WMS
    newStock := currentStock
    switch m.MovementType {
    case domain.MovementTypeIn:
        newStock = currentStock + m.Quantity
    case domain.MovementTypeOut:
        if currentStock < m.Quantity {
            return nil, domain.ErrInsufficientStock
        }
        newStock = currentStock - m.Quantity
    case domain.MovementTypeAdjustment:
        // Untuk stock opname/adjustment, Quantity adalah stok fisik terbaru
        newStock = m.Quantity
    case domain.MovementTypeReturn:
        // Hanya retur kondisi GOOD yang masuk kembali ke stok aktif
        if m.Condition == domain.ConditionGood {
            newStock = currentStock + m.Quantity
        }
    default:
        return nil, domain.ErrInvalidMovementType
    }

    // 3. Update stok produk
    _, err = tx.Exec(ctx, `
        UPDATE products
        SET stock = $1, updated_at = NOW()
        WHERE id = $2
    `, newStock, m.ProductID)
    if err != nil {
        return nil, fmt.Errorf("update product stock: %w", err)
    }

    // 4. Catat ke audit ledger stock_movements
    err = tx.QueryRow(ctx, `
        INSERT INTO stock_movements (
            product_id, movement_type, quantity_change, stock_after,
            reference_no, condition, notes, created_by
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, created_at
    `,
        m.ProductID, m.MovementType, m.Quantity, newStock,
        m.ReferenceNo, m.Condition, m.Notes, m.CreatedBy,
    ).Scan(&m.ID, &m.CreatedAt)
    if err != nil {
        return nil, fmt.Errorf("insert stock movement: %w", err)
    }

    if err := tx.Commit(ctx); err != nil {
        return nil, fmt.Errorf("commit tx: %w", err)
    }

    m.StockAfter = newStock
    m.ProductSKU = sku
    m.ProductName = name
    return m, nil
}

func (r *stockMovementRepository) ListMovements(ctx context.Context, filter domain.StockMovementFilter) ([]domain.StockMovement, error) {
    var args []interface{}
    var conditions []string

    if filter.ProductID != nil {
        args = append(args, *filter.ProductID)
        conditions = append(conditions, fmt.Sprintf("sm.product_id = $%d", len(args)))
    }
    if filter.MovementType != "" {
        args = append(args, strings.ToUpper(filter.MovementType))
        conditions = append(conditions, fmt.Sprintf("sm.movement_type = $%d", len(args)))
    }

    whereClause := ""
    if len(conditions) > 0 {
        whereClause = "WHERE " + strings.Join(conditions, " AND ")
    }

    limit := filter.Limit
    if limit <= 0 || limit > 200 {
        limit = 50
    }
    args = append(args, limit)

    query := fmt.Sprintf(`
        SELECT
            sm.id, sm.product_id, p.sku, p.name,
            sm.movement_type, sm.quantity_change, sm.stock_after,
            sm.reference_no, sm.condition, sm.notes,
            sm.created_by, COALESCE(u.full_name, 'System'),
            sm.created_at
        FROM stock_movements sm
        JOIN products p ON p.id = sm.product_id
        LEFT JOIN users u ON u.id = sm.created_by
        %s
        ORDER BY sm.created_at DESC
        LIMIT $%d
    `, whereClause, len(args))

    rows, err := r.pool.Query(ctx, query, args...)
    if err != nil {
        return nil, fmt.Errorf("list stock movements: %w", err)
    }
    defer rows.Close()

    var result []domain.StockMovement
    for rows.Next() {
        var m domain.StockMovement
        if err := rows.Scan(
            &m.ID, &m.ProductID, &m.ProductSKU, &m.ProductName,
            &m.MovementType, &m.Quantity, &m.StockAfter,
            &m.ReferenceNo, &m.Condition, &m.Notes,
            &m.CreatedBy, &m.CreatedByName, &m.CreatedAt,
        ); err != nil {
            return nil, fmt.Errorf("scan stock movement: %w", err)
        }
        result = append(result, m)
    }
    return result, nil
}