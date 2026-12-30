package service

import (
"context"
"log/slog"
"strings"

"github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
"github.com/google/uuid"
)

type stockMovementService struct {
repo   domain.StockMovementRepository
cache  domain.ProductCacheRepository
logger *slog.Logger
}

func NewStockMovementService(
repo domain.StockMovementRepository,
cache domain.ProductCacheRepository,
logger *slog.Logger,
) domain.StockMovementService {
return &stockMovementService{
repo:   repo,
cache:  cache,
logger: logger,
}
}

func (s *stockMovementService) RecordMovement(ctx context.Context, userID uuid.UUID, req domain.CreateStockMovementRequest) (*domain.StockMovement, error) {
movementType := strings.ToUpper(strings.TrimSpace(req.MovementType))
condition := strings.ToUpper(strings.TrimSpace(req.Condition))
if condition == "" {
condition = domain.ConditionGood
}

m := &domain.StockMovement{
ProductID:    req.ProductID,
MovementType: movementType,
Quantity:     req.Quantity,
ReferenceNo:  strings.TrimSpace(req.ReferenceNo),
Condition:    condition,
Notes:        strings.TrimSpace(req.Notes),
CreatedBy:    &userID,
}

recorded, err := s.repo.RecordMovement(ctx, m)
if err != nil {
return nil, err
}

if err := s.cache.InvalidateAll(ctx); err != nil {
s.logger.Warn("failed to invalidate product cache after stock movement", "error", err)
}

return recorded, nil
}

func (s *stockMovementService) ListMovements(ctx context.Context, filter domain.StockMovementFilter) ([]domain.StockMovement, error) {
return s.repo.ListMovements(ctx, filter)
}