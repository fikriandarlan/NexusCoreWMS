package domain

import (
    "context"
    "encoding/json"
    "time"

    "github.com/google/uuid"
)

type AuditLog struct {
    ID         uuid.UUID       `json:"id"`
    UserID     *uuid.UUID      `json:"user_id,omitempty"`
    UserName   string          `json:"user_name"`
    UserEmail  string          `json:"user_email"`
    Action     string          `json:"action"`
    EntityType string          `json:"entity_type"`
    EntityID   string          `json:"entity_id"`
    BeforeData json.RawMessage `json:"before_data,omitempty"`
    AfterData  json.RawMessage `json:"after_data,omitempty"`
    CreatedAt  time.Time       `json:"created_at"`
}

type AuditLogFilter struct {
    Action     string
    EntityType string
    UserID     *uuid.UUID
    Limit      int
}

type AuditLogRepository interface {
    Create(ctx context.Context, log *AuditLog) error
    List(ctx context.Context, filter AuditLogFilter) ([]AuditLog, error)
}

type AuditLogService interface {
    Record(ctx context.Context, userID *uuid.UUID, userName, userEmail, action, entityType, entityID string, before, after any)
    List(ctx context.Context, filter AuditLogFilter) ([]AuditLog, error)
}