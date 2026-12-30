package http

import (
    "net/http"
    "strconv"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/handler/http/middleware"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/pkg/response"
    "github.com/go-chi/chi/v5"
    "github.com/google/uuid"
)

type AuditLogHandler struct {
    auditService domain.AuditLogService
}

func NewAuditLogHandler(auditService domain.AuditLogService) *AuditLogHandler {
    return &AuditLogHandler{auditService: auditService}
}

func (h *AuditLogHandler) RegisterRoutes(r chi.Router, jwtSecret string) {
    r.Route("/admin/audit-logs", func(r chi.Router) {
        r.Use(middleware.Authenticate(jwtSecret))
        r.Use(middleware.RequireRole("admin"))
        r.Get("/", h.List)
    })
}

func (h *AuditLogHandler) List(w http.ResponseWriter, r *http.Request) {
    q := r.URL.Query()
    filter := domain.AuditLogFilter{
        Action:     q.Get("action"),
        EntityType: q.Get("entity_type"),
    }
    if limitStr := q.Get("limit"); limitStr != "" {
        if l, err := strconv.Atoi(limitStr); err == nil {
            filter.Limit = l
        }
    }
    if uidStr := q.Get("user_id"); uidStr != "" {
        if uid, err := uuid.Parse(uidStr); err == nil {
            filter.UserID = &uid
        }
    }

    logs, err := h.auditService.List(r.Context(), filter)
    if err != nil {
        response.Error(w, http.StatusInternalServerError, "Failed to fetch audit logs", err.Error())
        return
    }

    response.Success(w, http.StatusOK, "Audit logs retrieved successfully", logs)
}