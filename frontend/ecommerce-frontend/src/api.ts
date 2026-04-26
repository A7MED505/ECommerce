import type { AuthResponse, Cart, Order, Product, Rating } from './types';

export const API_BASE = 'http://localhost:8080/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(options.headers as Record<string, string> | undefined),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    if (text) {
      let parsed: { error?: string; errors?: Record<string, string> } | null = null;
      try {
        parsed = JSON.parse(text) as { error?: string; errors?: Record<string, string> };
      } catch {
        // If parsing fails, fall back to plain text.
      }
      if (parsed?.error) {
        throw new Error(parsed.error);
      }
      if (parsed?.errors) {
        throw new Error(Object.values(parsed.errors).join(' '));
      }
    }
    throw new Error(text || `HTTP ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : ({} as T);
}

// Auth
export const authApi = {
  register: (data: { firstName: string; lastName: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
};

// Products
export const productsApi = {
  getAll: (params?: { category?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.category) q.set('category', params.category);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<Product[]>(`/products${qs ? '?' + qs : ''}`);
  },
  getById: (id: string) => request<Product>(`/products/${id}`),
  getCategories: () => request<string[]>('/products/categories'),
};

// Cart
export const cartApi = {
  get: () => request<Cart>('/cart'),
  add: (productId: string, quantity: number) =>
    request<Cart>('/cart/add', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  update: (productId: string, quantity: number) =>
    request<Cart>(`/cart/update/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  remove: (productId: string) => request<Cart>(`/cart/remove/${productId}`, { method: 'DELETE' }),
  clear: () => request<void>('/cart/clear', { method: 'DELETE' }),
};

// Orders
export const ordersApi = {
  getAll: () => request<Order[]>('/orders'),
  create: (shippingAddress: string) =>
    request<Order>('/orders', { method: 'POST', body: JSON.stringify({ shippingAddress }) }),
};

// Ratings
export const ratingsApi = {
  forProduct: (productId: string) => request<Rating[]>(`/ratings/${productId}`),
  submit: (productId: string, score: number, comment: string) =>
    request<Rating>(`/ratings/${productId}`, { method: 'POST', body: JSON.stringify({ score, comment }) }),
};

// Recommendations
export const recommendationsApi = {
  get: (limit = 6) => request<Product[]>(`/recommendations?limit=${limit}`),
  track: (productId: string, eventType = 'VIEW') =>
    request<void>(`/recommendations/track/${productId}?eventType=${eventType}`, { method: 'POST' }),
};

export const adminApi = {
  getOrders: () => request<Order[]>('/admin/orders'),
  createProduct: (data: Omit<Product, 'id' | 'averageRating' | 'ratingCount'>) =>
    request<Product>('/admin/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: string, data: Omit<Product, 'id' | 'averageRating' | 'ratingCount'>) =>
    request<Product>(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: string) => request<void>(`/admin/products/${id}`, { method: 'DELETE' }),
  updateOrderStatus: (id: string, status: string) =>
    request<Order>(`/admin/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
};
