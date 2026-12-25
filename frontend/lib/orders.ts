import { API_BASE_URL } from "@/lib/api";

export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderItemProduct {
  id: string;
  name: string;
  imageUrl: string | null;
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  product: OrderItemProduct | null;
}

export interface Order {
  id: string;
  userId: string;
  totalAmount: number;
  currency: string;
  status: OrderStatus;
  paymentMethod: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface CreateOrderInput {
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
}

interface OrderApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

async function parseOrderResponse<T>(response: Response): Promise<T> {
  let payload: OrderApiResponse<T>;
  try {
    payload = (await response.json()) as OrderApiResponse<T>;
  } catch {
    throw new Error("Unexpected response from order server.");
  }

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.message || "Order request failed.");
  }

  return payload.data;
}

/**
 * Places a Cash on Delivery (Demo) order.
 * Only shipping details are sent; prices, totals, payment method, and status
 * are strictly computed and enforced on the backend.
 */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      shippingName: input.shippingName,
      shippingPhone: input.shippingPhone,
      shippingAddress: input.shippingAddress,
    }),
  });

  return parseOrderResponse<Order>(response);
}

export async function fetchMyOrders(signal?: AbortSignal): Promise<Order[]> {
  const response = await fetch(`${API_BASE_URL}/api/orders/my-orders`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  return parseOrderResponse<Order[]>(response);
}

export async function fetchOrderById(
  orderId: string,
  signal?: AbortSignal
): Promise<Order> {
  const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  return parseOrderResponse<Order>(response);
}
