package service

import (
    "context"
    "encoding/json"
    "log/slog"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/google/uuid"
)

type auditLogService struct {
    repo   domain.AuditLogRepository
    logger *slog.Logger
}

func NewAuditLogService(repo domain.AuditLogRepository, logger *slog.Logger) domain.AuditLogService {
    return &auditLogService{repo: repo, logger: logger}
}

func (s *auditLogService) Record(ctx context.Context, userID *uuid.UUID, userName, userEmail, action, entityType, entityID string, before, after any) {
    var beforeJSON, afterJSON json.RawMessage
    if before != nil {
        if b, err := json.Marshal(before); err == nil {
            beforeJSON = b
        }
    }
    if after != nil {
        if a, err := json.Marshal(after); err == nil {
            afterJSON = a
        }
    }

    entry := &domain.AuditLog{
        ID:         uuid.New(),
        UserID:     userID,
        UserName:   userName,
        UserEmail:  userEmail,
        Action:     action,
        EntityType: entityType,
        EntityID:   entityID,
        BeforeData: beforeJSON,
        AfterData:  afterJSON,
    }

    if err := s.repo.Create(ctx, entry); err != nil && s.logger != nil {
        s.logger.Warn("failed to record audit log", "action", action, "error", err)
    }
}

func (s *auditLogService) List(ctx context.Context, filter domain.AuditLogFilter) ([]domain.AuditLog, error) {
    return s.repo.List(ctx, filter)
}