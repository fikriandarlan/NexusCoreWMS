package postgres

import (
    "context"
    "fmt"
    "strings"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/jackc/pgx/v5/pgxpool"
)

type auditLogRepository struct {
    db *pgxpool.Pool
}

func NewAuditLogRepository(db *pgxpool.Pool) domain.AuditLogRepository {
    return &auditLogRepository{db: db}
}

func (r *auditLogRepository) Create(ctx context.Context, log *domain.AuditLog) error {
    query := `
        INSERT INTO audit_logs (id, user_id, user_name, user_email, action, entity_type, entity_id, before_data, after_data)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING created_at
    `
    var before, after any
    if len(log.BeforeData) > 0 {
        before = []byte(log.BeforeData)
    }
    if len(log.AfterData) > 0 {
        after = []byte(log.AfterData)
    }
    err := r.db.QueryRow(ctx, query,
        log.ID,
        log.UserID,
        log.UserName,
        log.UserEmail,
        log.Action,
        log.EntityType,
        log.EntityID,
        before,
        after,
    ).Scan(&log.CreatedAt)
    if err != nil {
        return fmt.Errorf("failed to create audit log: %w", err)
    }
    return nil
}

func (r *auditLogRepository) List(ctx context.Context, filter domain.AuditLogFilter) ([]domain.AuditLog, error) {
    limit := filter.Limit
    if limit <= 0 || limit > 200 {
        limit = 50
    }

    var conds []string
    var args []any
    idx := 1

    if filter.Action != "" {
        conds = append(conds, fmt.Sprintf("action = $%d", idx))
        args = append(args, strings.ToUpper(strings.TrimSpace(filter.Action)))
        idx++
    }
    if filter.EntityType != "" {
        conds = append(conds, fmt.Sprintf("entity_type = $%d", idx))
        args = append(args, strings.ToUpper(strings.TrimSpace(filter.EntityType)))
        idx++
    }
    if filter.UserID != nil {
        conds = append(conds, fmt.Sprintf("user_id = $%d", idx))
        args = append(args, *filter.UserID)
        idx++
    }

    whereClause := ""
    if len(conds) > 0 {
        whereClause = "WHERE " + strings.Join(conds, " AND ")
    }

    args = append(args, limit)
    query := fmt.Sprintf(`
        SELECT id, user_id, user_name, user_email, action, entity_type, entity_id, before_data, after_data, created_at
        FROM audit_logs
        %s
        ORDER BY created_at DESC
        LIMIT $%d
    `, whereClause, idx)

    rows, err := r.db.Query(ctx, query, args...)
    if err != nil {
        return nil, fmt.Errorf("failed to list audit logs: %w", err)
    }
    defer rows.Close()

    var logs []domain.AuditLog
    for rows.Next() {
        var l domain.AuditLog
        if err := rows.Scan(
            &l.ID, &l.UserID, &l.UserName, &l.UserEmail,
            &l.Action, &l.EntityType, &l.EntityID,
            &l.BeforeData, &l.AfterData, &l.CreatedAt,
        ); err != nil {
            return nil, fmt.Errorf("failed to scan audit log: %w", err)
        }
        logs = append(logs, l)
    }
    if logs == nil {
        logs = []domain.AuditLog{}
    }
    return logs, rows.Err()
}