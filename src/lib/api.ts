const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    retryOnAuth &&
    !endpoint.startsWith('/auth/login') &&
    !endpoint.startsWith('/auth/register') &&
    !endpoint.startsWith('/auth/refresh')
  ) {
    const refreshed = await tryRefreshToken();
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
  apiKeyPrefix?: string | null;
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
  barcode?: string | null;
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
    pendingUnits?: number;
    deliveredCommission?: number;
    inDeliveryCommission?: number;
    earned?: number;
  };
  createdAt: string;
}

export interface OrderItem {
  product: string;
  supplier?:
    | string
    | { _id: string; username: string; supplierInfo?: { name?: string; phone?: string } }
    | null;
  supplierName?: string;
  productName: string;
  barcode?: string | null;
  category: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  profitPercentage?: number;
  commissionAmount?: number;
}

export type OrderStatus =
  | 'pending_admin'
  | 'awaiting_delivery'
  | 'in_delivery'
  | 'delivered'
  | 'cancelled';

export interface Sale {
  _id: string;
  batchId?: string | null;
  supplier?: {
    _id: string;
    username: string;
    supplierInfo?: {
      name?: string;
      phone?: string;
    };
  } | null;
  suppliers?: {
    _id: string;
    username: string;
    supplierInfo?: {
      name?: string;
      phone?: string;
    };
  }[];
  deliveryFee?: number;
  grandTotal?: number;
  source?: 'admin' | 'supplier' | 'api';
  items?: OrderItem[];
  product: string | { _id: string; images?: ProductImage[]; price?: number; profitPercentage?: number; barcode?: string };
  productName: string;
  category: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  profitPercentage?: number;
  commissionAmount?: number;
  status: OrderStatus;
  customerInfo?: {
    name?: string;
    phone?: string;
    wilayaId?: number | null;
    wilaya?: string;
    commune?: string;
    address?: string;
    stopDesk?: boolean;
  };
  ecotrackTrackingId?: string | null;
  ecotrackStatus?: string | null;
  ecotrackLastSyncAt?: string | null;
  deliveredAt?: string | null;
  soldBy?: { _id: string; username: string };
  createdAt: string;
}
