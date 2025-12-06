import { AuthResponse, Product, Order, User } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string }> => {
  const token = getAuthToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }

    return { success: true, data };
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, error: (error as Error).message };
  }
};

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
};

// Products API
export const productsApi = {
  getAll: () => apiRequest<Product[]>('/products'),
  
  getById: (id: string) => apiRequest<Product>(`/products/${id}`),
  
  create: (product: Partial<Product>) =>
    apiRequest<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }),
  
  update: (id: string, product: Partial<Product>) =>
    apiRequest<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),
  
  delete: (id: string) =>
    apiRequest<{ message: string }>(`/products/${id}`, {
      method: 'DELETE',
    }),
};

// Orders API
export const ordersApi = {
  getAll: () => apiRequest<Order[]>('/orders'),
  
  getMyOrders: () => apiRequest<Order[]>('/orders/my-orders'),
  
  getById: (id: string) => apiRequest<Order>(`/orders/${id}`),
  
  create: (orderData: {
    items: { product: string; name: string; price: number; quantity: number }[];
    total: number;
    deliveryName: string;
    deliveryPhone: string;
    deliveryAddress: string;
    deliveryCity: string;
    deliveryZip: string;
    deliveryNotes?: string;
    deliveryLat?: number | null;
    deliveryLng?: number | null;
    paymentMethod: string;
    paymentResult?: object | null;
  }) =>
    apiRequest<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    }),
  
  updateStatus: (id: string, status: string) =>
    apiRequest<Order>(`/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
  
  assignDelivery: (id: string, deliveryBoyId: string | null) =>
    apiRequest<Order>(`/orders/${id}/assign`, {
      method: 'PUT',
      body: JSON.stringify({ deliveryBoyId }),
    }),

  getDeliveryOrders: () => apiRequest<Order[]>('/orders/delivery/assigned'),

  updateDeliveryStatus: (id: string, status: string) =>
    apiRequest<Order>(`/orders/delivery/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // OTP endpoints for delivery
  generateOtp: (id: string) =>
    apiRequest<{ message: string; expiresAt: string; otpSent: boolean; otp?: string }>(`/orders/delivery/${id}/generate-otp`, {
      method: 'POST',
    }),

  verifyOtp: (id: string, otp: string) =>
    apiRequest<{ message: string; order: Order }>(`/orders/delivery/${id}/verify-otp`, {
      method: 'POST',
      body: JSON.stringify({ otp }),
    }),

  // Location tracking for delivery
  updateDeliveryLocation: (id: string, lat: number, lng: number) =>
    apiRequest<{ message: string; lat: number; lng: number }>(`/orders/delivery/${id}/location`, {
      method: 'PUT',
      body: JSON.stringify({ lat, lng }),
    }),
};

// Users API
export const usersApi = {
  getAll: () => apiRequest<User[]>('/users'),
  
  getDeliveryUsers: () => apiRequest<User[]>('/users/delivery'),
  
  getProfile: () => apiRequest<User>('/users/profile'),
  
  updateRole: (id: string, role: string) =>
    apiRequest<User>(`/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
};
