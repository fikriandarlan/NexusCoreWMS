package postgres

import (
    "context"
    "errors"
    "fmt"

    "github.com/fikriandarlan/NexusCoreInventoryOrderAPI/internal/domain"
    "github.com/google/uuid"
    "github.com/jackc/pgx/v5"
    "github.com/jackc/pgx/v5/pgconn"
    "github.com/jackc/pgx/v5/pgxpool"
)

type userRepository struct {
    db *pgxpool.Pool
}

func NewUserRepository(db *pgxpool.Pool) domain.UserRepository {
    return &userRepository{db: db}
}

func (r *userRepository) Create(ctx context.Context, user *domain.User) error {
    query := `
        INSERT INTO users (full_name, email, password_hash, role, is_active)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, is_active, created_at, updated_at
    `
    err := r.db.QueryRow(ctx, query,
        user.FullName,
        user.Email,
        user.PasswordHash,
        user.Role,
        true,
    ).Scan(&user.ID, &user.IsActive, &user.CreatedAt, &user.UpdatedAt)

    if err != nil {
        var pgErr *pgconn.PgError
        if errors.As(err, &pgErr) && pgErr.Code == "23505" {
            return domain.ErrEmailAlreadyExists
        }
        return fmt.Errorf("failed to create user: %w", err)
    }
    return nil
}

func (r *userRepository) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
    query := `
        SELECT id, full_name, email, password_hash, role, is_active, created_at, updated_at
        FROM users
        WHERE email = $1
    `
    var u domain.User
    err := r.db.QueryRow(ctx, query, email).Scan(
        &u.ID, &u.FullName, &u.Email, &u.PasswordHash, &u.Role, &u.IsActive, &u.CreatedAt, &u.UpdatedAt,
    )
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return nil, domain.ErrUserNotFound
        }
        return nil, fmt.Errorf("failed to get user by email: %w", err)
    }
    return &u, nil
}

func (r *userRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
    query := `
        SELECT id, full_name, email, password_hash, role, is_active, created_at, updated_at
        FROM users
        WHERE id = $1
    `
    var u domain.User
    err := r.db.QueryRow(ctx, query, id).Scan(
        &u.ID, &u.FullName, &u.Email, &u.PasswordHash, &u.Role, &u.IsActive, &u.CreatedAt, &u.UpdatedAt,
    )
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return nil, domain.ErrUserNotFound
        }
        return nil, fmt.Errorf("failed to get user by id: %w", err)
    }
    return &u, nil
}

func (r *userRepository) ListAll(ctx context.Context) ([]domain.User, error) {
    query := `
        SELECT id, full_name, email, password_hash, role, is_active, created_at, updated_at
        FROM users
        ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at ASC
    `
    rows, err := r.db.Query(ctx, query)
    if err != nil {
        return nil, fmt.Errorf("failed to list users: %w", err)
    }
    defer rows.Close()

    var users []domain.User
    for rows.Next() {
        var u domain.User
        if err := rows.Scan(&u.ID, &u.FullName, &u.Email, &u.PasswordHash, &u.Role, &u.IsActive, &u.CreatedAt, &u.UpdatedAt); err != nil {
            return nil, fmt.Errorf("failed to scan user: %w", err)
        }
        users = append(users, u)
    }
    if users == nil {
        users = []domain.User{}
    }
    return users, rows.Err()
}

func (r *userRepository) UpdatePassword(ctx context.Context, id uuid.UUID, passwordHash string) error {
    query := `
        UPDATE users
        SET password_hash = $1, updated_at = NOW()
        WHERE id = $2
    `
    tag, err := r.db.Exec(ctx, query, passwordHash, id)
    if err != nil {
        return fmt.Errorf("failed to update user password: %w", err)
    }
    if tag.RowsAffected() == 0 {
        return domain.ErrUserNotFound
    }
    return nil
}

func (r *userRepository) UpdateStatus(ctx context.Context, id uuid.UUID, isActive bool) (*domain.User, error) {
    query := `
        UPDATE users
        SET is_active = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING id, full_name, email, password_hash, role, is_active, created_at, updated_at
    `
    var u domain.User
    err := r.db.QueryRow(ctx, query, isActive, id).Scan(
        &u.ID, &u.FullName, &u.Email, &u.PasswordHash, &u.Role, &u.IsActive, &u.CreatedAt, &u.UpdatedAt,
    )
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return nil, domain.ErrUserNotFound
        }
        return nil, fmt.Errorf("failed to update user status: %w", err)
    }
    return &u, nil
}

func (r *userRepository) Delete(ctx context.Context, id uuid.UUID) error {
    query := `DELETE FROM users WHERE id = $1`
    tag, err := r.db.Exec(ctx, query, id)
    if err != nil {
        return fmt.Errorf("failed to delete user: %w", err)
    }
    if tag.RowsAffected() == 0 {
        return domain.ErrUserNotFound
    }
    return nil
}