export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'delivery';
}

export interface Product {
  _id: string;
  name: string;
  category: 'fruits' | 'vegetables' | 'dairy' | 'bakery' | 'meat' | 'beverages';
  emoji: string;
  price: number;
  comparePrice: number | null;
  unit: string;
  stock: number;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  _id: string;
  user: User | string | null;
  orderNumber: string;
  items: OrderItem[];
  total: number;
  deliveryName: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryZip: string;
  deliveryNotes: string;
  deliveryLat: number | null;
  deliveryLng: number | null;
  paymentMethod: 'cod' | 'paypal' | 'razorpay';
  isPaid: boolean;
  paidAt: string | null;
  paymentResult: object | null;
  status: 'pending' | 'processing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  deliveryBoy: User | string | null;
  estimatedDelivery: string;
  otpCode?: string | null;
  otpExpires?: string | null;
  otpVerified: boolean;
  currentDeliveryLat: number | null;
  currentDeliveryLng: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  _id: string;
  name: string;
  email: string;
  role: string;
  token: string;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
