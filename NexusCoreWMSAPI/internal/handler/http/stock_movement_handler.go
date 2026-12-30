package http

import (
    "encoding/json"
    "errors"
    "net/http"
    "strconv"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    appmiddleware "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/handler/http/middleware"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/pkg/response"
    "github.com/go-chi/chi/v5"
    "github.com/go-playground/validator/v10"
    "github.com/google/uuid"
)

type StockMovementHandler struct {
    service         domain.StockMovementService
    validate        *validator.Validate
    auditLogService domain.AuditLogService
}

func NewStockMovementHandler(service domain.StockMovementService, validate *validator.Validate, auditLogService domain.AuditLogService) *StockMovementHandler {
    return &StockMovementHandler{
        service:         service,
        validate:        validate,
        auditLogService: auditLogService,
    }
}

func (h *StockMovementHandler) RegisterRoutes(r chi.Router, jwtSecret string) {
    r.Group(func(r chi.Router) {
        r.Use(appmiddleware.Authenticate(jwtSecret))
        r.Post("/stock-movements", h.RecordMovement)
        r.Get("/stock-movements", h.ListMovements)
    })
}

func (h *StockMovementHandler) RecordMovement(w http.ResponseWriter, r *http.Request) {
    claims, ok := appmiddleware.GetUserFromContext(r.Context())
    if !ok {
        response.Error(w, http.StatusUnauthorized, "unauthorized", nil)
        return
    }

    userID, err := uuid.Parse(claims.UserID)
    if err != nil {
        response.Error(w, http.StatusUnauthorized, "invalid user ID in token", nil)
        return
    }

    var req domain.CreateStockMovementRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        response.Error(w, http.StatusBadRequest, "invalid JSON payload", err.Error())
        return
    }

    if err := h.validate.Struct(req); err != nil {
        response.Error(w, http.StatusBadRequest, "validation failed", err.Error())
        return
    }

    recorded, err := h.service.RecordMovement(r.Context(), userID, req)
    if err != nil {
        switch {
        case errors.Is(err, domain.ErrProductNotFound):
            response.Error(w, http.StatusNotFound, err.Error(), nil)
        case errors.Is(err, domain.ErrInsufficientStock),
            errors.Is(err, domain.ErrInvalidMovementType),
            errors.Is(err, domain.ErrInvalidCondition):
            response.Error(w, http.StatusBadRequest, err.Error(), nil)
        default:
            response.Error(w, http.StatusInternalServerError, "failed to record stock movement", err.Error())
        }
        return
    }

    if h.auditLogService != nil {
        h.auditLogService.Record(r.Context(), &userID, claims.Email, claims.Email, "STOCK_MOVEMENT", "stock_movement", recorded.ID.String(), nil, recorded)
    }

    response.Success(w, http.StatusCreated, "stock movement recorded successfully", recorded)
}

func (h *StockMovementHandler) ListMovements(w http.ResponseWriter, r *http.Request) {
    var filter domain.StockMovementFilter

    if pidStr := r.URL.Query().Get("product_id"); pidStr != "" {
        pid, err := uuid.Parse(pidStr)
        if err != nil {
            response.Error(w, http.StatusBadRequest, "invalid product_id UUID", nil)
            return
        }
        filter.ProductID = &pid
    }

    filter.MovementType = r.URL.Query().Get("movement_type")

    if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
        if limit, err := strconv.Atoi(limitStr); err == nil {
            filter.Limit = limit
        }
    }

    movements, err := h.service.ListMovements(r.Context(), filter)
    if err != nil {
        response.Error(w, http.StatusInternalServerError, "failed to list stock movements", err.Error())
        return
    }

    response.Success(w, http.StatusOK, "stock movements retrieved", movements)
}