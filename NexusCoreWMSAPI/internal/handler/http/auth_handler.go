package http

import (
    "encoding/json"
    "errors"
    "net/http"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/handler/http/middleware"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/pkg/response"
    "github.com/go-chi/chi/v5"
    "github.com/go-playground/validator/v10"
    "github.com/google/uuid"
)

type AuthHandler struct {
    authService  domain.AuthService
    auditService domain.AuditLogService
    validate     *validator.Validate
}

func NewAuthHandler(authService domain.AuthService, validate *validator.Validate, auditService ...domain.AuditLogService) *AuthHandler {
    var audit domain.AuditLogService
    if len(auditService) > 0 {
        audit = auditService[0]
    }
    return &AuthHandler{
        authService:  authService,
        auditService: audit,
        validate:     validate,
    }
}

func (h *AuthHandler) RegisterRoutes(r chi.Router, jwtSecret string) {
    r.Route("/auth", func(r chi.Router) {
        // Registrasi publik ditutup — hanya Super Admin yang boleh membuat akun staff
        r.Post("/register", func(w http.ResponseWriter, r *http.Request) {
            response.Error(w, http.StatusForbidden, "Public registration is disabled. Contact Super Admin to create an account.", nil)
        })
        r.Post("/login", h.Login)

        r.Group(func(r chi.Router) {
            r.Use(middleware.Authenticate(jwtSecret))
            r.Get("/me", h.Me)
        })
    })

    // Manajemen User khusus Super Admin
    r.Route("/admin/users", func(r chi.Router) {
        r.Use(middleware.Authenticate(jwtSecret))
        r.Use(middleware.RequireRole("admin"))
        r.Get("/", h.ListUsers)
        r.Post("/", h.Register)
        r.Patch("/{id}/password", h.UpdateUserPassword)
        r.Patch("/{id}/status", h.UpdateUserStatus)
        r.Delete("/{id}", h.DeleteUser)
    })
}

func (h *AuthHandler) recordAudit(r *http.Request, action, entityID string, before, after any) {
    if h.auditService == nil {
        return
    }
    claims, ok := middleware.GetUserFromContext(r.Context())
    if !ok {
        return
    }
    var actorID *uuid.UUID
    if uid, err := uuid.Parse(claims.UserID); err == nil {
        actorID = &uid
    }
    actorName := claims.Email
    if actorID != nil {
        if actor, err := h.authService.GetProfile(r.Context(), *actorID); err == nil {
            actorName = actor.FullName
        }
    }
    h.auditService.Record(r.Context(), actorID, actorName, claims.Email, action, "USER", entityID, before, after)
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
    var req domain.RegisterRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid JSON request body", err.Error())
        return
    }

    if err := h.validate.Struct(req); err != nil {
        response.Error(w, http.StatusUnprocessableEntity, "Validation failed", response.FormatValidationErrors(err))
        return
    }

    user, err := h.authService.Register(r.Context(), req)
    if err != nil {
        if errors.Is(err, domain.ErrEmailAlreadyExists) {
            response.Error(w, http.StatusConflict, err.Error(), nil)
            return
        }
        response.Error(w, http.StatusInternalServerError, "Failed to create staff account", err.Error())
        return
    }

    h.recordAudit(r, "CREATE_USER", user.ID.String(), nil, map[string]any{
        "full_name": user.FullName,
        "email":     user.Email,
        "role":      user.Role,
        "is_active": user.IsActive,
    })

    response.Success(w, http.StatusCreated, "Staff account created successfully", user)
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
    var req domain.LoginRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid JSON request body", err.Error())
        return
    }

    if err := h.validate.Struct(req); err != nil {
        response.Error(w, http.StatusUnprocessableEntity, "Validation failed", response.FormatValidationErrors(err))
        return
    }

    authResp, err := h.authService.Login(r.Context(), req)
    if err != nil {
        if errors.Is(err, domain.ErrUserInactive) {
            response.Error(w, http.StatusForbidden, err.Error(), nil)
            return
        }
        if errors.Is(err, domain.ErrInvalidCredentials) {
            response.Error(w, http.StatusUnauthorized, err.Error(), nil)
            return
        }
        response.Error(w, http.StatusInternalServerError, "Failed to login", err.Error())
        return
    }

    response.Success(w, http.StatusOK, "Login successful", authResp)
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
    claims, ok := middleware.GetUserFromContext(r.Context())
    if !ok {
        response.Error(w, http.StatusUnauthorized, "Unauthorized", nil)
        return
    }

    userID, err := uuid.Parse(claims.UserID)
    if err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid user ID in token", nil)
        return
    }

    user, err := h.authService.GetProfile(r.Context(), userID)
    if err != nil {
        if errors.Is(err, domain.ErrUserNotFound) {
            response.Error(w, http.StatusNotFound, err.Error(), nil)
            return
        }
        response.Error(w, http.StatusInternalServerError, "Failed to fetch profile", err.Error())
        return
    }

    response.Success(w, http.StatusOK, "Profile retrieved successfully", user)
}

func (h *AuthHandler) ListUsers(w http.ResponseWriter, r *http.Request) {
    users, err := h.authService.ListUsers(r.Context())
    if err != nil {
        response.Error(w, http.StatusInternalServerError, "Failed to list users", err.Error())
        return
    }
    response.Success(w, http.StatusOK, "Users retrieved successfully", users)
}

func (h *AuthHandler) UpdateUserPassword(w http.ResponseWriter, r *http.Request) {
    id, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid user ID", nil)
        return
    }

    var req domain.AdminUpdatePasswordRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid JSON request body", err.Error())
        return
    }
    if err := h.validate.Struct(req); err != nil {
        response.Error(w, http.StatusUnprocessableEntity, "Validation failed", response.FormatValidationErrors(err))
        return
    }

    user, err := h.authService.UpdateUserPassword(r.Context(), id, req.Password)
    if err != nil {
        if errors.Is(err, domain.ErrUserNotFound) {
            response.Error(w, http.StatusNotFound, err.Error(), nil)
            return
        }
        response.Error(w, http.StatusInternalServerError, "Failed to update password", err.Error())
        return
    }

    h.recordAudit(r, "RESET_PASSWORD", id.String(), nil, map[string]any{
        "email": user.Email,
        "role":  user.Role,
    })

    response.Success(w, http.StatusOK, "Password updated successfully", nil)
}

func (h *AuthHandler) UpdateUserStatus(w http.ResponseWriter, r *http.Request) {
    id, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid user ID", nil)
        return
    }

    var req domain.AdminUpdateStatusRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid JSON request body", err.Error())
        return
    }

    before, _ := h.authService.GetProfile(r.Context(), id)
    user, err := h.authService.UpdateUserStatus(r.Context(), id, req.IsActive)
    if err != nil {
        if errors.Is(err, domain.ErrUserNotFound) {
            response.Error(w, http.StatusNotFound, err.Error(), nil)
            return
        }
        if errors.Is(err, domain.ErrCannotModifyAdmin) {
            response.Error(w, http.StatusForbidden, err.Error(), nil)
            return
        }
        response.Error(w, http.StatusInternalServerError, "Failed to update user status", err.Error())
        return
    }

    h.recordAudit(r, "TOGGLE_USER_STATUS", id.String(),
        map[string]any{"email": before.Email, "is_active": before.IsActive},
        map[string]any{"email": user.Email, "is_active": user.IsActive},
    )

    response.Success(w, http.StatusOK, "User status updated successfully", user)
}

func (h *AuthHandler) DeleteUser(w http.ResponseWriter, r *http.Request) {
    id, err := uuid.Parse(chi.URLParam(r, "id"))
    if err != nil {
        response.Error(w, http.StatusBadRequest, "Invalid user ID", nil)
        return
    }

    deleted, err := h.authService.DeleteUser(r.Context(), id)
    if err != nil {
        if errors.Is(err, domain.ErrUserNotFound) {
            response.Error(w, http.StatusNotFound, err.Error(), nil)
            return
        }
        if errors.Is(err, domain.ErrCannotModifyAdmin) {
            response.Error(w, http.StatusForbidden, err.Error(), nil)
            return
        }
        response.Error(w, http.StatusInternalServerError, "Failed to delete user", err.Error())
        return
    }

    h.recordAudit(r, "DELETE_USER", id.String(), map[string]any{
        "full_name": deleted.FullName,
        "email":     deleted.Email,
        "role":      deleted.Role,
    }, nil)

    response.Success(w, http.StatusOK, "User deleted successfully", nil)
}