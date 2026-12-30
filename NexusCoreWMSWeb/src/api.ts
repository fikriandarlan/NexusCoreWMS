import type {
  ApiResponse,
  AuditLog,
  AuthResponse,
  Category,
  CreateStockMovementPayload,
  Product,
  StockMovement,
  User,
} from './types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085/api/v1';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<{ data: T; cacheStatus?: string | null }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const cacheStatus = res.headers.get('X-Cache');
  const json = (await res.json()) as ApiResponse<T>;

  if (!res.ok || !json.success) {
    throw new ApiError(json.message || `Request failed (${res.status})`, res.status);
  }
  return { data: json.data, cacheStatus };
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (full_name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password }),
    }),
  me: (token: string) => request<User>('/auth/me', {}, token),

  // Categories
  listCategories: () => request<Category[]>('/categories'),
  createCategory: (token: string, payload: { name: string; description: string }) =>
    request<Category>(
      '/categories',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  // Products
  listProducts: (params?: { search?: string; category_id?: number; only_active?: boolean; low_stock?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.category_id) query.set('category_id', String(params.category_id));
    if (params?.only_active) query.set('only_active', 'true');
    if (params?.low_stock) query.set('low_stock', 'true');
    const qs = query.toString();
    return request<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },
  createProduct: (
    token: string,
    payload: {
      category_id: number | null;
      sku: string;
      name: string;
      description: string;
      price: number;
      stock: number;
      min_stock: number;
      location: string;
    }
  ) =>
    request<Product>(
      '/products',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateProduct: (
    token: string,
    id: string,
    payload: {
      category_id: number | null;
      name: string;
      description: string;
      price: number;
      stock: number;
      min_stock: number;
      location: string;
      is_active: boolean;
    }
  ) =>
    request<Product>(
      `/products/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),
  deleteProduct: (token: string, id: string) =>
    request<null>(`/products/${id}`, { method: 'DELETE' }, token),

  // Stock Movements (WMS Ledger)
  listStockMovements: (
    token: string,
    params?: { product_id?: string; movement_type?: string; limit?: number }
  ) => {
    const query = new URLSearchParams();
    if (params?.product_id) query.set('product_id', params.product_id);
    if (params?.movement_type) query.set('movement_type', params.movement_type);
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<StockMovement[]>(`/stock-movements${qs ? `?${qs}` : ''}`, {}, token);
  },
  recordStockMovement: (token: string, payload: CreateStockMovementPayload) =>
    request<StockMovement>(
      '/stock-movements',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  // Admin: User Management
  listUsers: (token: string) => request<User[]>('/admin/users', {}, token),
  createStaffUser: (token: string, payload: { full_name: string; email: string; password: string }) =>
    request<User>(
      '/admin/users',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  updateUserPassword: (token: string, id: string, password: string) =>
    request<null>(
      `/admin/users/${id}/password`,
      { method: 'PATCH', body: JSON.stringify({ password }) },
      token
    ),
  updateUserStatus: (token: string, id: string, is_active: boolean) =>
    request<User>(
      `/admin/users/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ is_active }) },
      token
    ),
  deleteUser: (token: string, id: string) =>
    request<null>(`/admin/users/${id}`, { method: 'DELETE' }, token),

  // Admin: Audit Logs
  listAuditLogs: (
    token: string,
    params?: { action?: string; entity_type?: string; user_id?: string; limit?: number }
  ) => {
    const query = new URLSearchParams();
    if (params?.action) query.set('action', params.action);
    if (params?.entity_type) query.set('entity_type', params.entity_type);
    if (params?.user_id) query.set('user_id', params.user_id);
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return request<AuditLog[]>(`/admin/audit-logs${qs ? `?${qs}` : ''}`, {}, token);
  },
};