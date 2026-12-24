export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
}

export interface ApiProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  imageUrl: string | null;
  stock: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  specs: Record<string, string | number | boolean> | null;
  categoryId: string;
  category: ApiCategory | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductsApiResponse {
  success: boolean;
  count: number;
  data: ApiProduct[];
  message?: string;
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  const numeric = Number.isFinite(amount) ? amount : 0;
  return inrFormatter.format(numeric);
}

/**
 * Validates product image URLs safely.
 * Returns null for missing, malformed, or unsafe URLs so the UI renders a fallback graphic.
 */
export function getSafeImageUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchProducts(signal?: AbortSignal): Promise<ApiProduct[]> {
  const response = await fetch(`${API_BASE_URL}/api/products`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to load products (HTTP ${response.status}).`);
  }

  const payload = (await response.json()) as ProductsApiResponse;
  if (!payload || !payload.success || !Array.isArray(payload.data)) {
    throw new Error(payload?.message || "Unexpected response from products API.");
  }

  return payload.data;
}
