package domain

import (
"context"
"errors"
"time"

"github.com/google/uuid"
)

const (
MovementTypeIn         = "IN"
MovementTypeOut        = "OUT"
MovementTypeAdjustment = "ADJUSTMENT"
MovementTypeReturn     = "RETURN"

ConditionGood   = "GOOD"
ConditionReject = "REJECT"
)

var (
ErrInsufficientStock   = errors.New("insufficient stock for this movement")
ErrInvalidMovementType = errors.New("invalid stock movement type")
ErrInvalidCondition    = errors.New("invalid item condition")
)

type StockMovement struct {
ID            uuid.UUID  `json:"id"`
ProductID     uuid.UUID  `json:"product_id"`
ProductSKU    string     `json:"product_sku,omitempty"`
ProductName   string     `json:"product_name,omitempty"`
MovementType  string     `json:"movement_type"`
Quantity      int        `json:"quantity"`
StockAfter    int        `json:"stock_after"`
ReferenceNo   string     `json:"reference_no"`
Condition     string     `json:"condition"`
Notes         string     `json:"notes"`
CreatedBy     *uuid.UUID `json:"created_by,omitempty"`
CreatedByName string     `json:"created_by_name,omitempty"`
CreatedAt     time.Time  `json:"created_at"`
}

type CreateStockMovementRequest struct {
ProductID    uuid.UUID `json:"product_id" validate:"required"`
MovementType string    `json:"movement_type" validate:"required,oneof=IN OUT ADJUSTMENT RETURN"`
Quantity     int       `json:"quantity" validate:"required,gt=0"`
ReferenceNo  string    `json:"reference_no" validate:"max=100"`
Condition    string    `json:"condition" validate:"omitempty,oneof=GOOD REJECT"`
Notes        string    `json:"notes" validate:"max=500"`
}

type StockMovementFilter struct {
ProductID    *uuid.UUID
MovementType string
Limit        int
}

type StockMovementRepository interface {
RecordMovement(ctx context.Context, movement *StockMovement) (*StockMovement, error)
ListMovements(ctx context.Context, filter StockMovementFilter) ([]StockMovement, error)
}

type StockMovementService interface {
RecordMovement(ctx context.Context, userID uuid.UUID, req CreateStockMovementRequest) (*StockMovement, error)
ListMovements(ctx context.Context, filter StockMovementFilter) ([]StockMovement, error)
}