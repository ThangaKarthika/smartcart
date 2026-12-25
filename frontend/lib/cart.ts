import { API_BASE_URL, type ApiCategory } from "@/lib/api";

export interface CartProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  imageUrl: string | null;
  stock: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  category: ApiCategory | null;
}

export interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  lineTotal: number;
  product: CartProduct;
}

export interface CartData {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  currency: string;
}

interface CartApiResponse {
  success: boolean;
  message?: string;
  data?: CartData;
}

async function parseCartResponse(response: Response): Promise<CartData> {
  let payload: CartApiResponse;
  try {
    payload = (await response.json()) as CartApiResponse;
  } catch {
    throw new Error("Unexpected response from cart server.");
  }

  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.message || "Cart request failed.");
  }

  return payload.data;
}

export async function fetchCart(signal?: AbortSignal): Promise<CartData> {
  const response = await fetch(`${API_BASE_URL}/api/cart`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  return parseCartResponse(response);
}

export async function updateCartItemQuantity(
  itemId: string,
  quantity: number
): Promise<CartData> {
  const response = await fetch(`${API_BASE_URL}/api/cart/${itemId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ quantity }),
  });

  return parseCartResponse(response);
}

export async function removeCartItem(itemId: string): Promise<CartData> {
  const response = await fetch(`${API_BASE_URL}/api/cart/${itemId}`, {
    method: "DELETE",
    headers: { Accept: "application/json" },
    credentials: "include",
  });

  return parseCartResponse(response);
}
