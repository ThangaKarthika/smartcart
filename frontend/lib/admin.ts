import { API_BASE_URL, type ApiCategory, type ApiProduct } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/orders";

export const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export const ORDER_STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
  PROCESSING: "bg-blue-100 text-blue-800 ring-blue-200",
  SHIPPED: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  DELIVERED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  CANCELLED: "bg-red-100 text-red-800 ring-red-200",
};

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
}

export interface AdminOrder extends Order {
  customer: AdminCustomer | null;
}

export interface LowStockProductSummary {
  id: string;
  name: string;
  stock: number;
  lowStockThreshold: number;
  isOutOfStock: boolean;
  price: number;
  category: ApiCategory | null;
}

export interface AdminStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  lowStockCount: number;
  lowStockProducts: LowStockProductSummary[];
  recentOrders: AdminOrder[];
  currency: string;
}

export interface ProductPayload {
  name: string;
  description: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  categoryId: string;
  imageUrl?: string | null;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

async function parseResponse<T>(response: Response): Promise<T> {
  let payload: ApiEnvelope<T>;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error("Unexpected response from server.");
  }

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.message || "Request failed.");
  }

  return payload.data;
}

export async function fetchCategories(
  signal?: AbortSignal
): Promise<ApiCategory[]> {
  const response = await fetch(`${API_BASE_URL}/api/categories`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  return parseResponse<ApiCategory[]>(response);
}

export async function fetchAdminStats(
  signal?: AbortSignal
): Promise<AdminStats> {
  const response = await fetch(`${API_BASE_URL}/api/admin/stats`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  return parseResponse<AdminStats>(response);
}

export async function fetchAdminOrders(
  status?: OrderStatus | "",
  signal?: AbortSignal
): Promise<AdminOrder[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await fetch(`${API_BASE_URL}/api/admin/orders${query}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  return parseResponse<AdminOrder[]>(response);
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<AdminOrder> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/orders/${orderId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ status }),
    }
  );

  return parseResponse<AdminOrder>(response);
}

export async function createAdminProduct(
  payload: ProductPayload
): Promise<ApiProduct> {
  const response = await fetch(`${API_BASE_URL}/api/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  return parseResponse<ApiProduct>(response);
}

export async function updateAdminProduct(
  productId: string,
  payload: Partial<ProductPayload>
): Promise<ApiProduct> {
  const response = await fetch(`${API_BASE_URL}/api/products/${productId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  return parseResponse<ApiProduct>(response);
}

export async function updateAdminProductStock(
  productId: string,
  stock: number,
  lowStockThreshold?: number
): Promise<ApiProduct> {
  const body: { stock: number; lowStockThreshold?: number } = { stock };
  if (lowStockThreshold !== undefined) {
    body.lowStockThreshold = lowStockThreshold;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/products/${productId}/stock`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify(body),
    }
  );

  return parseResponse<ApiProduct>(response);
}

export async function deleteAdminProduct(productId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/products/${productId}`, {
    method: "DELETE",
    headers: { Accept: "application/json" },
    credentials: "include",
  });

  let payload: ApiEnvelope<null>;
  try {
    payload = (await response.json()) as ApiEnvelope<null>;
  } catch {
    throw new Error("Unexpected response from server.");
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || "Failed to delete product.");
  }
}
