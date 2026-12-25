"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  fetchProducts,
  formatINR,
  type ApiCategory,
  type ApiProduct,
} from "@/lib/api";

import { ProductImage } from "@/components/ProductImage";
import { useAuth } from "@/components/AuthContext";

interface CartItem {
  id: string;
  productId: string;
  product: ApiProduct;
  quantity: number;
  lineTotal: number;
}

interface CartResponse {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  currency: string;
}

interface CartApiResponse {
  success: boolean;
  message?: string;
  data?: CartResponse;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function getSmartBudgetBundle(
  products: ApiProduct[],
  budget: number
): ApiProduct[] {
  const inStock = products
    .filter((p) => p.stock > 0 && p.price <= budget)
    .sort((a, b) => b.price - a.price);

  const selected: ApiProduct[] = [];
  let remaining = budget;

  for (const product of inStock) {
    if (product.price <= remaining) {
      selected.push(product);
      remaining -= product.price;
    }
  }

  return selected;
}

function formatSpecLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
}

export function StorefrontHome() {
  const router = useRouter();
  const { user, logout } = useAuth();

  useEffect(() => {
    if (user?.role === "ADMIN") {
      router.replace("/admin");
    }
  }, [user, router]);

  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [budget, setBudget] = useState(5000);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const busyRef = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);

    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    toastTimer.current = setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const loadProducts = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await fetchProducts(signal);

      if (signal?.aborted) return;

      setProducts(data);

      setCompareIds((prev) => {
        const valid = prev.filter((id) =>
          data.some((p) => p.id === id)
        );

        return valid.length > 0
          ? valid
          : data.slice(0, 3).map((p) => p.id);
      });
    } catch (error) {
      if (signal?.aborted) return;

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to connect to the SmartCart backend."
      );
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      void loadProducts(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProducts]);

  const requestCart = useCallback(
    async (
      endpoint: string,
      options: RequestInit = {}
    ): Promise<CartResponse> => {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      let result: CartApiResponse;

      try {
        result = await response.json();
      } catch {
        throw new Error("Invalid response from cart server.");
      }

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Cart operation failed."
        );
      }

      return result.data;
    },
    []
  );

  const loadCart = useCallback(async () => {
    if (!user) {
      setCart([]);
      setCartError(null);
      return;
    }

    setCartLoading(true);
    setCartError(null);

    try {
      const data = await requestCart("/api/cart");
      setCart(data.items);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load cart.";

      setCartError(message);
    } finally {
      setCartLoading(false);
    }
  }, [user, requestCart]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCart();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadCart]);

  const runCartOperation = async (
    operation: () => Promise<CartResponse>,
    successMessage?: string
  ) => {
    if (busyRef.current) return false;

    busyRef.current = true;
    setCartBusy(true);
    setCartError(null);

    try {
      const data = await operation();

      setCart(data.items);

      if (successMessage) {
        showToast(successMessage);
      }

      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Cart operation failed.";

      setCartError(message);
      showToast(message);

      return false;
    } finally {
      busyRef.current = false;
      setCartBusy(false);
    }
  };

  const addToCart = async (product: ApiProduct) => {
    if (!user) {
      showToast("Please login to add products to your cart.");
      router.push("/login");
      return;
    }

    if (product.stock <= 0) {
      showToast(`"${product.name}" is out of stock.`);
      return;
    }

    await runCartOperation(
      () =>
        requestCart("/api/cart", {
          method: "POST",
          body: JSON.stringify({
            productId: product.id,
            quantity: 1,
          }),
        }),
      `Added "${product.name}" to cart!`
    );
  };

  const updateCartQuantity = async (
    productId: string,
    delta: number
  ) => {
    const item = cart.find(
      (cartItem) => cartItem.productId === productId
    );

    if (!item || busyRef.current) return;

    const nextQuantity = item.quantity + delta;

    if (
      nextQuantity > item.product.stock &&
      nextQuantity > item.quantity
    ) {
      showToast(
        `Only ${item.product.stock} unit(s) available.`
      );
      return;
    }

    await runCartOperation(() => {
      if (nextQuantity <= 0) {
        return requestCart(`/api/cart/${item.id}`, {
          method: "DELETE",
        });
      }

      return requestCart(`/api/cart/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          quantity: nextQuantity,
        }),
      });
    });
  };

  const addBundleToCart = async () => {
    if (!user) {
      showToast("Please login to add budget bundles.");
      router.push("/login");
      return;
    }

    if (
      busyRef.current ||
      budgetBundle.length === 0
    ) {
      return;
    }

    busyRef.current = true;
    setCartBusy(true);
    setCartError(null);

    let added = 0;

    try {
      for (const product of budgetBundle) {
        const data = await requestCart("/api/cart", {
          method: "POST",
          body: JSON.stringify({
            productId: product.id,
            quantity: 1,
          }),
        });

        setCart(data.items);
        added++;
      }

      showToast(`Added ${added} budget products to cart!`);
      setIsCartOpen(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to add bundle.";

      setCartError(message);

      showToast(
        added > 0
          ? `${added} items added. ${message}`
          : message
      );
    } finally {
      busyRef.current = false;
      setCartBusy(false);
    }
  };

  const categories = useMemo<ApiCategory[]>(() => {
    const map = new Map<string, ApiCategory>();

    for (const product of products) {
      if (
        product.category &&
        !map.has(product.category.slug)
      ) {
        map.set(product.category.slug, product.category);
      }
    }

    return [
      {
        id: "cat-all",
        name: "All Products",
        slug: "all",
      },
      ...Array.from(map.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "all" ||
        product.category?.slug === activeCategory;

      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        (product.category?.name
          .toLowerCase()
          .includes(query) ?? false);

      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const budgetBundle = getSmartBudgetBundle(products, budget);

  const bundleTotal = budgetBundle.reduce(
    (sum, item) => sum + item.price,
    0
  );

  const budgetRemaining = Math.max(
    0,
    budget - bundleTotal
  );

  const budgetUsedPercent =
    budget > 0
      ? Math.min(100, (bundleTotal / budget) * 100)
      : 0;

  const comparedProducts = useMemo(
    () => products.filter((p) => compareIds.includes(p.id)),
    [products, compareIds]
  );

  const comparisonSpecKeys = useMemo(() => {
    const keys = new Set<string>();

    for (const product of comparedProducts) {
      if (
        product.specs &&
        typeof product.specs === "object"
      ) {
        Object.keys(product.specs).forEach((key) =>
          keys.add(key)
        );
      }
    }

    return Array.from(keys).slice(0, 5);
  }, [comparedProducts]);

  const lowestComparedPrice =
    comparedProducts.length > 0
      ? Math.min(...comparedProducts.map((p) => p.price))
      : 0;

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }

      if (prev.length >= 3) {
        showToast("You can compare up to 3 products.");
        return prev;
      }

      return [...prev, productId];
    });
  };

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => p.isLowStock).length,
    [products]
  );

  const heroProducts = products.slice(0, 2);

  if (user?.role === "ADMIN") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-purple-50 via-white to-purple-50/40 px-4">
        <div className="rounded-3xl border border-purple-100 bg-white px-8 py-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-purple-700">
            Redirecting to Admin Dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 via-white to-purple-50/40 text-slate-900">

      {/* NAVIGATION */}

      <header className="sticky top-0 z-40 border-b border-purple-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">

          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-600 text-2xl text-white shadow-md">
              🛒
            </div>

            <div>
              <span className="text-xl font-bold">
                Smart<span className="text-purple-600">Cart</span>
              </span>

              <p className="text-xs text-slate-500">
                Shop Smarter. Save Better.
              </p>
            </div>
          </Link>

          <div className="order-3 w-full md:order-2 md:max-w-md md:flex-1">
            <label
              htmlFor="product-search"
              className="sr-only"
            >
              Search products
            </label>

            <input
              id="product-search"
              type="search"
              value={searchQuery}
              onChange={(e) =>
                setSearchQuery(e.target.value)
              }
              placeholder="Search electronics, fashion, accessories..."
              className="w-full rounded-full border border-purple-200 bg-purple-50 px-5 py-3 text-sm outline-none focus:border-purple-500"
            />
          </div>

          <nav className="order-2 flex items-center gap-3 md:order-3">
            <a
              href="#products"
              className="hidden text-sm font-medium hover:text-purple-600 lg:block"
            >
              Products
            </a>

            <a
              href="#budget-shopping"
              className="hidden text-sm font-medium hover:text-purple-600 lg:block"
            >
              Budget Shop
            </a>

            <a
              href="#compare"
              className="hidden text-sm font-medium hover:text-purple-600 lg:block"
            >
              Compare
            </a>

            {user ? (
              <>
                <Link
                  href="/orders"
                  className="hidden text-sm font-medium hover:text-purple-600 sm:block"
                >
                  Orders
                </Link>

                <Link
                  href="/account"
                  className="rounded-full bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-700"
                >
                  {user.name.split(" ")[0]}
                </Link>

                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setCart([]);
                    setIsCartOpen(false);
                    showToast("Logged out successfully");
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs font-semibold text-purple-700"
                >
                  Login
                </Link>

                <Link
                  href="/register"
                  className="rounded-full bg-purple-100 px-3 py-2 text-xs font-semibold text-purple-700"
                >
                  Register
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="rounded-full bg-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-purple-700"
            >
              🛍️ Cart ({cartCount})
            </button>
          </nav>
        </div>
      </header>

      <main>

        {/* HERO */}

        <section className="bg-gradient-to-br from-purple-50 via-white to-indigo-50">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-2">

            <div>
              <span className="rounded-full border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-purple-700">
                Live from Neon PostgreSQL
              </span>

              <h1 className="mt-8 text-4xl font-extrabold tracking-tight sm:text-5xl">
                Shop Smarter With{" "}
                <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  SmartCart
                </span>
              </h1>

              <p className="mt-6 text-lg leading-relaxed text-slate-600">
                Discover amazing products, compare features,
                and find the best shopping combinations
                within your budget.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#products"
                  className="rounded-full bg-purple-600 px-6 py-3 text-sm font-bold text-white hover:bg-purple-700"
                >
                  Explore Products
                </a>

                <a
                  href="#budget-shopping"
                  className="rounded-full border border-purple-200 bg-white px-6 py-3 text-sm font-bold text-purple-700 hover:bg-purple-50"
                >
                  Try Smart Budget Shop
                </a>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-purple-100 pt-6">
                <div>
                  <p className="text-2xl font-bold text-purple-700">
                    {isLoading ? "..." : products.length}
                  </p>
                  <p className="text-xs text-slate-500">
                    Live Products
                  </p>
                </div>

                <div>
                  <p className="text-2xl font-bold text-purple-700">
                    {isLoading ? "..." : categories.length - 1}
                  </p>
                  <p className="text-xs text-slate-500">
                    Categories
                  </p>
                </div>

                <div>
                  <p className="text-2xl font-bold text-amber-600">
                    {isLoading ? "..." : lowStockCount}
                  </p>
                  <p className="text-xs text-slate-500">
                    Low Stock Alerts
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {heroProducts.map((product, index) => (
                <div
                  key={product.id}
                  className={`rounded-3xl border border-purple-100 bg-white p-4 shadow-lg ${index === 1 ? "mt-8" : ""
                    }`}
                >
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                  />

                  <p className="mt-3 text-xs font-semibold text-purple-600">
                    {product.category?.name ?? "General"}
                  </p>

                  <h3 className="mt-1 truncate text-sm font-bold">
                    {product.name}
                  </h3>

                  <p className="mt-2 font-bold">
                    {formatINR(product.price)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CATEGORIES */}

        <section
          id="categories"
          className="mx-auto max-w-7xl px-4 py-12"
        >
          <h2 className="text-2xl font-bold">
            Shop by Category
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() =>
                  setActiveCategory(category.slug)
                }
                className={`rounded-2xl border p-5 text-left transition ${activeCategory === category.slug
                  ? "border-purple-600 bg-purple-600 text-white"
                  : "border-purple-100 bg-white hover:border-purple-400"
                  }`}
              >
                <span className="text-sm font-bold">
                  {category.name}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCTS */}

        <section
          id="products"
          className="mx-auto max-w-7xl px-4 py-12"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl font-bold">
              Featured Products
            </h2>

            <p className="text-sm text-slate-500">
              Showing {filteredProducts.length} of{" "}
              {products.length} products
            </p>
          </div>

          {isLoading && (
            <p className="mt-8 text-slate-600">
              Loading products...
            </p>
          )}

          {errorMessage && (
            <div className="mt-8 rounded-xl bg-red-50 p-5">
              <p className="text-red-700">
                {errorMessage}
              </p>

              <button
                type="button"
                onClick={() => void loadProducts()}
                className="mt-3 rounded-lg bg-purple-600 px-4 py-2 text-white"
              >
                Try Again
              </button>
            </div>
          )}

          {!isLoading &&
            !errorMessage &&
            filteredProducts.length === 0 && (
              <p className="mt-8 rounded-xl bg-purple-50 p-6">
                No matching products found.
              </p>
            )}

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const compared = compareIds.includes(product.id);

              return (
                <article
                  key={product.id}
                  className="flex flex-col rounded-3xl border border-purple-100 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                    />

                    {outOfStock ? (
                      <span className="absolute bottom-3 left-3 rounded-full bg-slate-800 px-3 py-1 text-xs text-white">
                        Out of Stock
                      </span>
                    ) : product.isLowStock ? (
                      <span className="absolute bottom-3 left-3 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white">
                        Only {product.stock} left
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-1 flex-col">
                    <p className="text-xs font-semibold text-purple-600">
                      {product.category?.name ?? "General"}
                    </p>

                    <h3 className="mt-2 text-base font-bold">
                      {product.name}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                      {product.description}
                    </p>

                    <div className="mt-auto pt-5">
                      <p className="text-xl font-extrabold">
                        {formatINR(product.price)}
                      </p>

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          disabled={outOfStock || cartBusy}
                          onClick={() => void addToCart(product)}
                          className="flex-1 rounded-xl bg-purple-600 px-3 py-3 text-xs font-bold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          {outOfStock
                            ? "Out of Stock"
                            : cartBusy
                              ? "Updating..."
                              : "Add to Cart"}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCompare(product.id)}
                          className={`rounded-xl border px-3 py-3 text-xs font-semibold ${compared
                            ? "border-purple-600 bg-purple-50 text-purple-700"
                            : "border-slate-200 hover:border-purple-400"
                            }`}
                        >
                          {compared ? "Added" : "Compare"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* SMART BUDGET SHOPPING */}

        <section
          id="budget-shopping"
          className="mx-auto max-w-7xl px-4 py-14"
        >
          <div className="rounded-3xl bg-gradient-to-br from-purple-700 to-indigo-700 p-6 text-white sm:p-10">
            <div className="grid gap-8 lg:grid-cols-2">

              <div>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  Unique Feature #1
                </span>

                <h2 className="mt-5 text-3xl font-bold">
                  Smart Budget Shopping
                </h2>

                <p className="mt-3 text-sm text-purple-100">
                  Set your budget and discover combinations
                  of available products within your limit.
                </p>

                <div className="mt-6 rounded-2xl bg-white/10 p-5">
                  <div className="flex justify-between gap-3">
                    <label htmlFor="budget-slider">
                      Your Budget
                    </label>

                    <strong>{formatINR(budget)}</strong>
                  </div>

                  <input
                    id="budget-slider"
                    type="range"
                    min={1000}
                    max={15000}
                    step={500}
                    value={budget}
                    onChange={(e) =>
                      setBudget(Number(e.target.value))
                    }
                    className="mt-5 w-full accent-white"
                  />

                  <div className="mt-4 flex justify-between text-xs">
                    <span>
                      Bundle: {formatINR(bundleTotal)}
                    </span>

                    <span>
                      Remaining: {formatINR(budgetRemaining)}
                    </span>
                  </div>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-white"
                      style={{
                        width: `${budgetUsedPercent}%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={
                      budgetBundle.length === 0 || cartBusy
                    }
                    onClick={() => void addBundleToCart()}
                    className="mt-6 w-full rounded-xl bg-white px-4 py-3 font-bold text-purple-700 disabled:opacity-50"
                  >
                    Add Recommended Bundle (
                    {budgetBundle.length} items)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {budgetBundle.length === 0 ? (
                  <p className="rounded-xl bg-white/10 p-6">
                    No products match this budget.
                  </p>
                ) : (
                  budgetBundle.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 rounded-xl bg-white p-3 text-slate-900"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        size="sm"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">
                          {product.name}
                        </p>

                        <p className="text-xs text-purple-600">
                          {formatINR(product.price)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* PRODUCT COMPARISON */}

        <section
          id="compare"
          className="mx-auto max-w-7xl px-4 py-14"
        >
          <h2 className="text-3xl font-bold">
            Product Comparison
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Compare up to three products side by side.
          </p>

          {comparedProducts.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-purple-200 p-8">
              Select products using the Compare button.
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-purple-100 bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="bg-purple-50">
                    <th className="p-4">Feature</th>

                    {comparedProducts.map((product) => (
                      <th key={product.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <span>{product.name}</span>

                          <button
                            type="button"
                            onClick={() =>
                              toggleCompare(product.id)
                            }
                            aria-label={`Remove ${product.name}`}
                            className="text-purple-700"
                          >
                            ✕
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-purple-100">
                  <tr>
                    <td className="p-4 font-semibold">
                      Price
                    </td>

                    {comparedProducts.map((product) => (
                      <td key={product.id} className="p-4">
                        {formatINR(product.price)}

                        {product.price ===
                          lowestComparedPrice && (
                            <span className="ml-2 rounded-full bg-purple-100 px-2 py-1 text-xs text-purple-700">
                              Best Price
                            </span>
                          )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="p-4 font-semibold">
                      Stock
                    </td>

                    {comparedProducts.map((product) => (
                      <td key={product.id} className="p-4">
                        {product.stock <= 0
                          ? "Out of Stock"
                          : `${product.stock} available`}
                      </td>
                    ))}
                  </tr>

                  {comparisonSpecKeys.map((key) => (
                    <tr key={key}>
                      <td className="p-4 font-semibold">
                        {formatSpecLabel(key)}
                      </td>

                      {comparedProducts.map((product) => (
                        <td
                          key={product.id}
                          className="p-4"
                        >
                          {product.specs?.[key] !== undefined
                            ? String(product.specs[key])
                            : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}

                  <tr>
                    <td className="p-4 font-semibold">
                      Action
                    </td>

                    {comparedProducts.map((product) => (
                      <td key={product.id} className="p-4">
                        <button
                          type="button"
                          disabled={
                            product.stock <= 0 || cartBusy
                          }
                          onClick={() =>
                            void addToCart(product)
                          }
                          className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white disabled:bg-slate-300"
                        >
                          Add to Cart
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}

      <footer className="mt-10 border-t border-purple-100 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">

          <div>
            <h3 className="text-xl font-bold text-purple-700">
              SmartCart
            </h3>

            <p className="mt-3 text-sm text-slate-500">
              Shop Smarter. Save Better.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Shop</h3>

            <div className="mt-3 flex flex-col gap-2 text-sm text-slate-500">
              <a href="#products">Products</a>
              <a href="#categories">Categories</a>
              <a href="#budget-shopping">Budget Shop</a>
              <a href="#compare">Compare</a>
            </div>
          </div>

          <div>
            <h3 className="font-bold">My Account</h3>

            <div className="mt-3 flex flex-col gap-2 text-sm text-slate-500">
              <Link href="/account">Account</Link>
              <Link href="/cart">My Cart</Link>
              <Link href="/orders">Order History</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Technology</h3>

            <p className="mt-3 text-sm text-slate-500">
              Built with Next.js, Express.js,
              Prisma 8 and Neon PostgreSQL.
            </p>
          </div>
        </div>

        <div className="border-t border-purple-100 py-5 text-center text-xs text-slate-400">
          © 2026 SmartCart. All rights reserved.
        </div>
      </footer>

      {/* CART DRAWER */}

      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setIsCartOpen(false)}
            className="absolute inset-0 bg-slate-900/40"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-purple-100 p-5">
              <div>
                <h2 className="text-lg font-bold">
                  Your Cart ({cartCount})
                </h2>

                <p className="text-xs text-slate-500">
                  SmartCart Shopping Bag
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
                className="rounded-lg p-2 hover:bg-purple-50"
              >
                ✕
              </button>
            </div>

            {cartError && (
              <p
                role="alert"
                className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {cartError}
              </p>
            )}

            <div className="flex-1 overflow-y-auto p-5">
              {cartLoading ? (
                <p>Loading cart...</p>
              ) : !user ? (
                <div className="text-center">
                  <p>Please login to view your cart.</p>

                  <Link
                    href="/login"
                    className="mt-4 inline-block rounded-lg bg-purple-600 px-5 py-3 text-white"
                  >
                    Login
                  </Link>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-center text-slate-500">
                  Your cart is empty.
                </p>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-3 rounded-xl border border-purple-100 p-3"
                    >
                      <ProductImage
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        size="sm"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">
                          {item.product.name}
                        </p>

                        <p className="text-xs text-purple-600">
                          {formatINR(item.product.price)}
                        </p>

                        <div className="mt-3 flex items-center gap-3">
                          <button
                            type="button"
                            disabled={cartBusy}
                            onClick={() =>
                              void updateCartQuantity(
                                item.productId,
                                -1
                              )
                            }
                            className="rounded border px-2 py-1 disabled:opacity-50"
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            disabled={
                              cartBusy ||
                              item.quantity >= item.product.stock
                            }
                            onClick={() =>
                              void updateCartQuantity(
                                item.productId,
                                1
                              )
                            }
                            className="rounded border px-2 py-1 disabled:opacity-50"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <p className="text-sm font-bold">
                        {formatINR(item.lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-purple-100 bg-purple-50 p-5">
              <div className="flex justify-between font-bold">
                <span>Subtotal</span>

                <span>{formatINR(cartSubtotal)}</span>
              </div>

              <button
                type="button"
                disabled={
                  !user ||
                  cart.length === 0 ||
                  cartBusy ||
                  cartLoading
                }
                onClick={() => {
                  setIsCartOpen(false);
                  router.push("/cart");
                }}
                className="mt-5 w-full rounded-xl bg-purple-600 px-4 py-3 font-bold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                View Cart & Checkout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* TOAST */}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}