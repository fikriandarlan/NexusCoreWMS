package postgres

import (
    "context"
    "errors"
    "fmt"
    "strings"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/google/uuid"
    "github.com/jackc/pgx/v5"
    "github.com/jackc/pgx/v5/pgconn"
    "github.com/jackc/pgx/v5/pgxpool"
)

type inventoryRepository struct {
    pool *pgxpool.Pool
}

func NewInventoryRepository(pool *pgxpool.Pool) domain.InventoryRepository {
    return &inventoryRepository{pool: pool}
}

func (r *inventoryRepository) CreateCategory(ctx context.Context, cat *domain.Category) error {
    query := `
        INSERT INTO categories (name, description)
        VALUES ($1, $2)
        RETURNING id, created_at
    `
    err := r.pool.QueryRow(ctx, query, cat.Name, cat.Description).Scan(&cat.ID, &cat.CreatedAt)
    if err != nil {
        var pgErr *pgconn.PgError
        if errors.As(err, &pgErr) && pgErr.Code == "23505" {
            return domain.ErrCategoryAlreadyExists
        }
        return fmt.Errorf("create category: %w", err)
    }
    return nil
}

func (r *inventoryRepository) ListCategories(ctx context.Context) ([]domain.Category, error) {
    rows, err := r.pool.Query(ctx, `
        SELECT id, name, description, created_at
        FROM categories
        ORDER BY name ASC
    `)
    if err != nil {
        return nil, fmt.Errorf("list categories: %w", err)
    }
    defer rows.Close()

    var categories []domain.Category
    for rows.Next() {
        var c domain.Category
        if err := rows.Scan(&c.ID, &c.Name, &c.Description, &c.CreatedAt); err != nil {
            return nil, fmt.Errorf("scan category: %w", err)
        }
        categories = append(categories, c)
    }
    return categories, nil
}

func (r *inventoryRepository) CreateProduct(ctx context.Context, prod *domain.Product) error {
    if strings.TrimSpace(prod.Location) == "" {
        prod.Location = "UNASSIGNED"
    }
    query := `
        INSERT INTO products (category_id, sku, name, description, price, stock, min_stock, location, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id, created_at, updated_at
    `
    err := r.pool.QueryRow(ctx, query,
        prod.CategoryID, prod.SKU, prod.Name, prod.Description,
        prod.Price, prod.Stock, prod.MinStock, prod.Location, prod.IsActive,
    ).Scan(&prod.ID, &prod.CreatedAt, &prod.UpdatedAt)
    if err != nil {
        var pgErr *pgconn.PgError
        if errors.As(err, &pgErr) && pgErr.Code == "23505" {
            return domain.ErrSKUAlreadyExists
        }
        return fmt.Errorf("create product: %w", err)
    }
    return nil
}

func (r *inventoryRepository) GetProductByID(ctx context.Context, id uuid.UUID) (*domain.Product, error) {
    query := `
        SELECT
            p.id, p.category_id, COALESCE(c.name, ''),
            p.sku, p.name, p.description, p.price, p.stock,
            p.min_stock, p.location, p.is_active,
            p.created_at, p.updated_at
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.id = $1
    `
    var p domain.Product
    err := r.pool.QueryRow(ctx, query, id).Scan(
        &p.ID, &p.CategoryID, &p.CategoryName,
        &p.SKU, &p.Name, &p.Description, &p.Price, &p.Stock,
        &p.MinStock, &p.Location, &p.IsActive,
        &p.CreatedAt, &p.UpdatedAt,
    )
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return nil, domain.ErrProductNotFound
        }
        return nil, fmt.Errorf("get product by id: %w", err)
    }
    return &p, nil
}

func (r *inventoryRepository) ListProducts(ctx context.Context, filter domain.ProductFilter) ([]domain.Product, error) {
    var args []interface{}
    var conditions []string

    if strings.TrimSpace(filter.Search) != "" {
        args = append(args, "%"+strings.TrimSpace(filter.Search)+"%")
        conditions = append(conditions, fmt.Sprintf("(p.name ILIKE $%d OR p.sku ILIKE $%d)", len(args), len(args)))
    }
    if filter.CategoryID > 0 {
        args = append(args, filter.CategoryID)
        conditions = append(conditions, fmt.Sprintf("p.category_id = $%d", len(args)))
    }
    if filter.OnlyActive {
        conditions = append(conditions, "p.is_active = true")
    }
    if filter.LowStock {
        conditions = append(conditions, "p.stock <= p.min_stock")
    }

    whereClause := ""
    if len(conditions) > 0 {
        whereClause = "WHERE " + strings.Join(conditions, " AND ")
    }

    query := fmt.Sprintf(`
        SELECT
            p.id, p.category_id, COALESCE(c.name, ''),
            p.sku, p.name, p.description, p.price, p.stock,
            p.min_stock, p.location, p.is_active,
            p.created_at, p.updated_at
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        %s
        ORDER BY p.created_at DESC
    `, whereClause)

    rows, err := r.pool.Query(ctx, query, args...)
    if err != nil {
        return nil, fmt.Errorf("list products: %w", err)
    }
    defer rows.Close()

    var products []domain.Product
    for rows.Next() {
        var p domain.Product
        if err := rows.Scan(
            &p.ID, &p.CategoryID, &p.CategoryName,
            &p.SKU, &p.Name, &p.Description, &p.Price, &p.Stock,
            &p.MinStock, &p.Location, &p.IsActive,
            &p.CreatedAt, &p.UpdatedAt,
        ); err != nil {
            return nil, fmt.Errorf("scan product: %w", err)
        }
        products = append(products, p)
    }
    return products, nil
}

func (r *inventoryRepository) UpdateProduct(ctx context.Context, prod *domain.Product) error {
    if strings.TrimSpace(prod.Location) == "" {
        prod.Location = "UNASSIGNED"
    }
    query := `
        UPDATE products
        SET category_id = $1, name = $2, description = $3,
            price = $4, stock = $5, min_stock = $6, location = $7,
            is_active = $8, updated_at = NOW()
        WHERE id = $9
        RETURNING updated_at
    `
    err := r.pool.QueryRow(ctx, query,
        prod.CategoryID, prod.Name, prod.Description,
        prod.Price, prod.Stock, prod.MinStock, prod.Location,
        prod.IsActive, prod.ID,
    ).Scan(&prod.UpdatedAt)
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return domain.ErrProductNotFound
        }
        return fmt.Errorf("update product: %w", err)
    }
    return nil
}

func (r *inventoryRepository) DeleteProduct(ctx context.Context, id uuid.UUID) error {
    cmd, err := r.pool.Exec(ctx, `DELETE FROM products WHERE id = $1`, id)
    if err != nil {
        return fmt.Errorf("delete product: %w", err)
    }
    if cmd.RowsAffected() == 0 {
        return domain.ErrProductNotFound
    }
    return nil
}