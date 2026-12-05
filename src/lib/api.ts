const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }
  isRefreshing = true;
  refreshPromise = fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      isRefreshing = false;
      refreshPromise = null;
    });

  return refreshPromise;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers: HeadersInit = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include', // Always send & receive HttpOnly cookies automatically
  });

  if (response.status === 401 && retryOnAuth && !endpoint.startsWith('/auth/')) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiFetch<T>(endpoint, options, false);
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || `Request failed (${response.status})`,
      response.status,
      data.code
    );
  }

  return data as T;
}

export interface User {
  id: string;
  username: string;
  isAdmin: boolean;
  isModerator: boolean;
  isSupplier?: boolean;
  supplierInfo?: {
    name?: string;
    phone?: string;
    address?: string;
    notes?: string;
  };
  lastLoginAt?: string;
  createdAt?: string;
}

export interface ProductImage {
  _id?: string;
  url: string;
  publicId: string;
  isMain: boolean;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  supplier?: {
    _id: string;
    username: string;
    supplierInfo?: {
      name?: string;
      phone?: string;
      address?: string;
      notes?: string;
    };
  } | null;
  supplierName?: string;
  price: number;
  profitPercentage: number;
  images: ProductImage[];
  sizes: string[];
  colors: ProductColor[];
  stock: number;
  adSpend: number;
  adSpendLogs?: { _id?: string; amount: number; note: string; date: string }[];
  stats?: {
    deliveredUnits: number;
    inDeliveryUnits: number;
    deliveredCommission?: number;
    inDeliveryCommission?: number;
    earned?: number;
  };
  createdAt: string;
}

export interface Sale {
  _id: string;
  product: string | { _id: string; images?: ProductImage[]; price?: number; profitPercentage?: number };
  productName: string;
  category: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  profitPercentage: number;
  commissionAmount: number;
  status: 'in_delivery' | 'delivered' | 'cancelled';
  customerInfo?: {
    name?: string;
    phone?: string;
    wilaya?: string;
    address?: string;
  };
  ecotrackTrackingId?: string | null;
  deliveredAt?: string | null;
  soldBy?: { _id: string; username: string };
  createdAt: string;
}
