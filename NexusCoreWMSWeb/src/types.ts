export interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'staff' | 'user';
  is_active?: boolean;
  created_at?: string;
}

export interface AuthResponse {
  access_token: string;
  token?: string;
  token_type?: string;
  expires_in_seconds?: number;
  user: User;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: number | null;
  category_name?: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  min_stock: number;
  location: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type MovementType = 'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN';
export type ItemCondition = 'GOOD' | 'REJECT';

export interface StockMovement {
  id: string;
  product_id: string;
  product_sku?: string;
  product_name?: string;
  movement_type: MovementType;
  quantity: number;
  stock_after: number;
  reference_no: string;
  condition: ItemCondition;
  notes: string;
  created_by?: string;
  created_by_name?: string;
  created_at: string;
}

export interface CreateStockMovementPayload {
  product_id: string;
  movement_type: MovementType;
  quantity: number;
  reference_no?: string;
  condition?: ItemCondition;
  notes?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: unknown;
}
export interface AuditLog {
  id: string;
  user_id?: string | null;
  user_name: string;
  user_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before_data?: Record<string, unknown> | null;
  after_data?: Record<string, unknown> | null;
  created_at: string;
}