package service

import (
    "context"
    "strings"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/config"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/pkg/security"
    "github.com/google/uuid"
)

type authService struct {
    userRepo domain.UserRepository
    cfg      *config.Config
}

func NewAuthService(userRepo domain.UserRepository, cfg *config.Config) domain.AuthService {
    return &authService{
        userRepo: userRepo,
        cfg:      cfg,
    }
}

func (s *authService) Register(ctx context.Context, req domain.RegisterRequest) (*domain.User, error) {
    email := strings.ToLower(strings.TrimSpace(req.Email))

    hashedPassword, err := security.HashPassword(req.Password)
    if err != nil {
        return nil, err
    }

    user := &domain.User{
        FullName:     strings.TrimSpace(req.FullName),
        Email:        email,
        PasswordHash: hashedPassword,
        Role:         "staff",
        IsActive:     true,
    }

    if err := s.userRepo.Create(ctx, user); err != nil {
        return nil, err
    }

    return user, nil
}

func (s *authService) Login(ctx context.Context, req domain.LoginRequest) (*domain.AuthResponse, error) {
    email := strings.ToLower(strings.TrimSpace(req.Email))

    user, err := s.userRepo.GetByEmail(ctx, email)
    if err != nil {
        return nil, domain.ErrInvalidCredentials
    }

    if !user.IsActive {
        return nil, domain.ErrUserInactive
    }

    if !security.CheckPasswordHash(req.Password, user.PasswordHash) {
        return nil, domain.ErrInvalidCredentials
    }

    token, err := security.GenerateToken(
        user.ID.String(),
        user.Email,
        user.Role,
        s.cfg.JWTSecret,
        s.cfg.JWTExpiryHours,
    )
    if err != nil {
        return nil, err
    }

    return &domain.AuthResponse{
        AccessToken: token,
        TokenType:   "Bearer",
        ExpiresIn:   s.cfg.JWTExpiryHours * 3600,
        User:        *user,
    }, nil
}

func (s *authService) GetProfile(ctx context.Context, userID uuid.UUID) (*domain.User, error) {
    return s.userRepo.GetByID(ctx, userID)
}

func (s *authService) SeedDefaultAdmin(ctx context.Context, fullName, email, plainPassword string) error {
    normalizedEmail := strings.ToLower(strings.TrimSpace(email))
    _, err := s.userRepo.GetByEmail(ctx, normalizedEmail)
    if err == nil {
        return nil
    }

    hashedPassword, err := security.HashPassword(plainPassword)
    if err != nil {
        return err
    }

    user := &domain.User{
        FullName:     strings.TrimSpace(fullName),
        Email:        normalizedEmail,
        PasswordHash: hashedPassword,
        Role:         "admin",
        IsActive:     true,
    }

    return s.userRepo.Create(ctx, user)
}

func (s *authService) SeedDefaultStaff(ctx context.Context, fullName, email, plainPassword string) error {
    normalizedEmail := strings.ToLower(strings.TrimSpace(email))
    _, err := s.userRepo.GetByEmail(ctx, normalizedEmail)
    if err == nil {
        return nil
    }

    hashedPassword, err := security.HashPassword(plainPassword)
    if err != nil {
        return err
    }

    user := &domain.User{
        ID:           uuid.New(),
        FullName:     strings.TrimSpace(fullName),
        Email:        normalizedEmail,
        PasswordHash: hashedPassword,
        Role:         "staff",
        IsActive:     true,
    }

    return s.userRepo.Create(ctx, user)
}

func (s *authService) ListUsers(ctx context.Context) ([]domain.User, error) {
    return s.userRepo.ListAll(ctx)
}

func (s *authService) UpdateUserPassword(ctx context.Context, id uuid.UUID, plainPassword string) (*domain.User, error) {
    user, err := s.userRepo.GetByID(ctx, id)
    if err != nil {
        return nil, err
    }

    hashedPassword, err := security.HashPassword(plainPassword)
    if err != nil {
        return nil, err
    }

    if err := s.userRepo.UpdatePassword(ctx, id, hashedPassword); err != nil {
        return nil, err
    }

    return user, nil
}

func (s *authService) UpdateUserStatus(ctx context.Context, id uuid.UUID, isActive bool) (*domain.User, error) {
    user, err := s.userRepo.GetByID(ctx, id)
    if err != nil {
        return nil, err
    }
    if user.Role == "admin" && !isActive {
        return nil, domain.ErrCannotModifyAdmin
    }
    return s.userRepo.UpdateStatus(ctx, id, isActive)
}

func (s *authService) DeleteUser(ctx context.Context, id uuid.UUID) (*domain.User, error) {
    user, err := s.userRepo.GetByID(ctx, id)
    if err != nil {
        return nil, err
    }
    if user.Role == "admin" {
        return nil, domain.ErrCannotModifyAdmin
    }
    if err := s.userRepo.Delete(ctx, id); err != nil {
        return nil, err
    }
    return user, nil
}