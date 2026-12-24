"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  fetchProducts,
  formatINR,
  type ApiCategory,
  type ApiProduct,
} from "@/lib/api";
import { ProductImage } from "@/components/ProductImage";
import { useAuth } from "@/components/AuthContext";

interface CartItem {
  product: ApiProduct;
  quantity: number;
}

function getSmartBudgetBundle(products: ApiProduct[], budget: number): ApiProduct[] {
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
  const { user, logout } = useAuth();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [budget, setBudget] = useState(5000);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadProducts = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await fetchProducts(signal);
      setProducts(data);
      setCompareIds((prev) => {
        const valid = prev.filter((id) => data.some((p) => p.id === id));
        if (valid.length > 0) return valid;
        return data.slice(0, 3).map((p) => p.id);
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to connect to the SmartCart AI backend."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal)
      .then((data) => {
        setProducts(data);
        setCompareIds((prev) => {
          const valid = prev.filter((id) => data.some((p) => p.id === id));
          if (valid.length > 0) return valid;
          return data.slice(0, 3).map((p) => p.id);
        });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to connect to the SmartCart AI backend."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2400);
  };

  const categories = useMemo<ApiCategory[]>(() => {
    const map = new Map<string, ApiCategory>();
    for (const product of products) {
      if (product.category && !map.has(product.category.slug)) {
        map.set(product.category.slug, product.category);
      }
    }
    return [
      { id: "cat-all", name: "All Products", slug: "all" },
      ...Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "all" || product.category?.slug === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        (product.category?.name.toLowerCase().includes(q) ?? false);
      return matchesCategory && matchesSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const budgetBundle = useMemo(
    () => getSmartBudgetBundle(products, budget),
    [products, budget]
  );

  const bundleTotal = budgetBundle.reduce((sum, item) => sum + item.price, 0);
  const budgetRemaining = Math.max(0, budget - bundleTotal);
  const budgetUsedPercent =
    budget > 0 ? Math.min(100, (bundleTotal / budget) * 100) : 0;

  const comparedProducts = useMemo(
    () => products.filter((p) => compareIds.includes(p.id)),
    [products, compareIds]
  );

  const comparisonSpecKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const product of comparedProducts) {
      if (product.specs && typeof product.specs === "object") {
        for (const key of Object.keys(product.specs)) {
          keys.add(key);
        }
      }
    }
    return Array.from(keys).slice(0, 5);
  }, [comparedProducts]);

  const lowestComparedPrice =
    comparedProducts.length > 0
      ? Math.min(...comparedProducts.map((p) => p.price))
      : 0;

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => p.isLowStock).length,
    [products]
  );

  const addToCart = (product: ApiProduct) => {
    if (product.stock <= 0) {
      showToast(`"${product.name}" is out of stock.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + 1, product.stock);
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`Added "${product.name}" to cart`);
  };

  const addBundleToCart = () => {
    if (budgetBundle.length === 0) return;
    setCart((prev) => {
      const updated = [...prev];
      for (const product of budgetBundle) {
        const existingIndex = updated.findIndex(
          (item) => item.product.id === product.id
        );
        if (existingIndex >= 0) {
          const current = updated[existingIndex];
          updated[existingIndex] = {
            ...current,
            quantity: Math.min(current.quantity + 1, product.stock),
          };
        } else {
          updated.push({ product, quantity: 1 });
        }
      }
      return updated;
    });
    showToast(`Added ${budgetBundle.length} budget picks to cart!`);
    setIsCartOpen(true);
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = Math.min(item.quantity + delta, item.product.stock);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        showToast("You can compare up to 3 products at a time.");
        return prev;
      }
      showToast("Added to product comparison");
      return [...prev, productId];
    });
  };

  const heroProducts = products.slice(0, 2);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50/60 via-white to-purple-50/40 text-slate-900">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-purple-100/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-200">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
              </svg>
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                SmartCart <span className="text-purple-600">AI</span>
              </span>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Shop Smarter. Save Better.
              </p>
            </div>
          </a>

          {/* Search Bar */}
          <div className="order-3 w-full md:order-2 md:max-w-md md:flex-1">
            <label htmlFor="product-search" className="sr-only">
              Search products
            </label>
            <div className="relative">
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                id="product-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search electronics, fashion, accessories..."
                className="w-full rounded-full border border-purple-200 bg-purple-50/60 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          {/* Nav Links & Cart */}
          <nav
            aria-label="Primary"
            className="order-2 flex items-center gap-2 sm:gap-4 md:order-3"
          >
            <a
              href="#products"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-purple-700 lg:inline"
            >
              Products
            </a>
            <a
              href="#budget-shopping"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-purple-700 lg:inline"
            >
              Budget Shop
            </a>
            <a
              href="#compare"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-purple-700 lg:inline"
            >
              Compare
            </a>
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/account"
                  className="hidden items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 transition hover:bg-purple-100 sm:inline-flex"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span>{user.name.split(" ")[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    showToast("Logged out successfully");
                  }}
                  className="hidden text-xs font-semibold text-slate-600 transition hover:text-red-600 sm:inline"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="rounded-full border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold text-purple-700 transition hover:bg-purple-50"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-purple-100 px-3.5 py-2 text-xs font-semibold text-purple-800 transition hover:bg-purple-200"
                >
                  Register
                </Link>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700 active:scale-95"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span>Cart</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-purple-700">
                {cartCount}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 -z-10 h-[420px] bg-gradient-to-br from-purple-100/90 via-white to-indigo-100/70" />
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20 lg:px-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white px-3.5 py-1 text-xs font-semibold text-purple-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live from Neon PostgreSQL
              </span>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
                Shop Smarter With{" "}
                <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  SmartCart AI
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Browse real products in INR, compare specs side by side, and
                discover the best bundle for your budget—with live stock alerts
                and simple Cash on Delivery demo checkout.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#products"
                  className="inline-flex items-center justify-center rounded-full bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition hover:-translate-y-0.5 hover:bg-purple-700"
                >
                  Explore Products
                </a>
                <a
                  href="#budget-shopping"
                  className="inline-flex items-center justify-center rounded-full border border-purple-200 bg-white px-6 py-3 text-sm font-semibold text-purple-700 shadow-sm transition hover:-translate-y-0.5 hover:border-purple-300 hover:bg-purple-50"
                >
                  Try Smart Budget Shop
                </a>
              </div>

              <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-purple-100 pt-6">
                <div>
                  <p className="text-xl font-bold text-purple-700">
                    {isLoading ? "—" : products.length}
                  </p>
                  <p className="text-xs text-slate-500">Live Products</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-purple-700">
                    {isLoading ? "—" : Math.max(0, categories.length - 1)}
                  </p>
                  <p className="text-xs text-slate-500">Categories</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-amber-600">
                    {isLoading ? "—" : lowStockCount}
                  </p>
                  <p className="text-xs text-slate-500">Low Stock Alerts</p>
                </div>
              </div>
            </div>

            {/* Hero Showcase Cards */}
            <div className="grid grid-cols-2 gap-4">
              {isLoading ? (
                <>
                  <div className="h-72 animate-pulse rounded-3xl border border-purple-100 bg-white/80 p-4" />
                  <div className="mt-8 h-72 animate-pulse rounded-3xl border border-purple-100 bg-white/80 p-4" />
                </>
              ) : heroProducts.length > 0 ? (
                heroProducts.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`group rounded-3xl border border-purple-100 bg-white p-4 shadow-xl shadow-purple-100/70 transition duration-300 hover:-translate-y-1 ${
                      idx === 1 ? "mt-8" : ""
                    }`}
                  >
                    <ProductImage src={item.imageUrl} alt={item.name} />
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-purple-600">
                          {item.category?.name ?? "General"}
                        </p>
                        <h2 className="truncate text-sm font-semibold text-slate-900">
                          {item.name}
                        </h2>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-slate-900">
                        {formatINR(item.price)}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-lg shadow-purple-100/60">
                  <p className="text-sm font-semibold text-slate-700">
                    Start your backend API to preview featured products.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Product Categories */}
        <section
          id="categories"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
                Browse by Category
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Find What Fits Your Day
              </h2>
            </div>
            <p className="text-sm text-slate-500">
              Click a category to filter the products below
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => {
              const isSelected = activeCategory === category.slug;
              const count =
                category.slug === "all"
                  ? products.length
                  : products.filter((p) => p.category?.slug === category.slug)
                      .length;

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(category.slug)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 ${
                    isSelected
                      ? "border-purple-600 bg-purple-600 text-white shadow-lg shadow-purple-200"
                      : "border-purple-100 bg-white text-slate-900 hover:border-purple-300 hover:shadow-md"
                  }`}
                >
                  <span
                    className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    {category.name.slice(0, 1)}
                  </span>
                  <span className="text-sm font-semibold">{category.name}</span>
                  <span
                    className={`mt-0.5 text-xs ${
                      isSelected ? "text-purple-100" : "text-slate-500"
                    }`}
                  >
                    {count} {count === 1 ? "item" : "items"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Featured Products */}
        <section
          id="products"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
                Database Catalog
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Featured Products
              </h2>
            </div>
            {!isLoading && !errorMessage && (
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-purple-700">
                  {filteredProducts.length}
                </span>{" "}
                of {products.length} products
              </p>
            )}
          </div>

          {/* Loading State */}
          {isLoading && (
            <div
              className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
              aria-label="Loading products"
            >
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={`skeleton-${index}`}
                  className="animate-pulse rounded-3xl border border-purple-100 bg-white p-4"
                >
                  <div className="h-52 w-full rounded-2xl bg-purple-100/70" />
                  <div className="mt-4 h-3 w-20 rounded bg-purple-100" />
                  <div className="mt-2 h-5 w-3/4 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-full rounded bg-slate-100" />
                  <div className="mt-1 h-3 w-2/3 rounded bg-slate-100" />
                  <div className="mt-5 h-7 w-24 rounded bg-purple-100" />
                  <div className="mt-3 flex gap-2">
                    <div className="h-10 flex-1 rounded-xl bg-purple-200/70" />
                    <div className="h-10 w-20 rounded-xl bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {!isLoading && errorMessage && (
            <div className="mt-8 rounded-3xl border border-red-200 bg-red-50/70 p-10 text-center">
              <p className="text-lg font-bold text-red-800">
                Could not load products from the backend
              </p>
              <p className="mt-1 text-sm text-red-600">{errorMessage}</p>
              <p className="mt-2 text-xs text-slate-600">
                Make sure your Express backend is running at{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-purple-700">
                  http://localhost:5000
                </code>
                .
              </p>
              <button
                type="button"
                onClick={() => loadProducts()}
                className="mt-5 rounded-full bg-purple-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty Filter State */}
          {!isLoading && !errorMessage && filteredProducts.length === 0 && (
            <div className="mt-8 rounded-3xl border border-dashed border-purple-200 bg-white p-12 text-center">
              <p className="text-lg font-semibold text-slate-800">
                No matching products found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your search or choosing another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("all");
                }}
                className="mt-4 rounded-full bg-purple-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-purple-700"
              >
                Show All Products
              </button>
            </div>
          )}

          {/* Products Grid */}
          {!isLoading && !errorMessage && filteredProducts.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((product) => {
                const isOutOfStock = product.stock <= 0;
                const isLowStock = product.isLowStock;
                const isCompared = compareIds.includes(product.id);

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col rounded-3xl border border-purple-100 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-purple-200 hover:shadow-xl hover:shadow-purple-100/80"
                  >
                    <div className="relative">
                      <ProductImage src={product.imageUrl} alt={product.name} />
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-purple-700 shadow-sm">
                        {product.category?.name ?? "General"}
                      </span>
                      {isOutOfStock ? (
                        <span className="absolute bottom-3 left-3 rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="absolute bottom-3 left-3 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                          Low Stock • Only {product.stock} left
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-4 flex flex-1 flex-col">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-purple-600">
                          {product.category?.name ?? "General"}
                        </span>
                        <span
                          className={`font-semibold ${
                            isOutOfStock
                              ? "text-slate-500"
                              : isLowStock
                                ? "text-amber-600"
                                : "text-emerald-600"
                          }`}
                        >
                          {isOutOfStock
                            ? "Out of stock"
                            : `${product.stock} in stock`}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {product.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {product.description}
                      </p>

                      <div className="mt-auto pt-4">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-extrabold text-slate-900">
                            {formatINR(product.price)}
                          </span>
                        </div>

                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => addToCart(product)}
                            className="flex-1 rounded-xl bg-purple-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-purple-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300"
                          >
                            {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(product.id)}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                              isCompared
                                ? "border-purple-600 bg-purple-50 text-purple-700"
                                : "border-slate-200 bg-white text-slate-600 hover:border-purple-300 hover:text-purple-700"
                            }`}
                          >
                            {isCompared ? "Added" : "Compare"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Smart Budget Shopping Section */}
        <section
          id="budget-shopping"
          className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <div className="overflow-hidden rounded-[2rem] border border-purple-200 bg-gradient-to-br from-purple-700 via-purple-600 to-indigo-700 p-6 text-white shadow-xl shadow-purple-200/70 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-purple-100">
                  Unique Feature #1
                </span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight">
                  Smart Budget Shopping
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-purple-100">
                  Slide to set your budget in INR. SmartCart AI selects the best
                  combination of in-stock products that fit within your limit.
                </p>

                <div className="mt-6 rounded-2xl bg-white/10 p-5 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="budget-slider"
                      className="text-sm font-medium text-purple-100"
                    >
                      Your Budget Limit
                    </label>
                    <span className="text-2xl font-extrabold">
                      {formatINR(budget)}
                    </span>
                  </div>
                  <input
                    id="budget-slider"
                    type="range"
                    min={1000}
                    max={15000}
                    step={500}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/30 accent-white"
                  />
                  <div className="mt-2 flex justify-between text-[11px] text-purple-200">
                    <span>₹1,000</span>
                    <span>₹8,000</span>
                    <span>₹15,000</span>
                  </div>

                  <div className="mt-5">
                    <div className="flex justify-between text-xs text-purple-100">
                      <span>Bundle total: {formatINR(bundleTotal)}</span>
                      <span>Left: {formatINR(budgetRemaining)}</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full bg-white transition-all duration-300"
                        style={{ width: `${budgetUsedPercent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={addBundleToCart}
                    disabled={budgetBundle.length === 0}
                    className="mt-5 w-full rounded-xl bg-white px-4 py-3 text-sm font-bold text-purple-700 shadow-md transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Add Recommended Bundle ({budgetBundle.length} items)
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {budgetBundle.length === 0 ? (
                    <div className="col-span-full rounded-2xl bg-white/10 p-8 text-center text-sm text-purple-100">
                      {isLoading
                        ? "Loading live products for your budget..."
                        : "Increase your budget slider to see matching products."}
                    </div>
                  ) : (
                    budgetBundle.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-2xl bg-white p-3.5 text-slate-900 shadow-sm"
                      >
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.name}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-purple-600">
                            {item.category?.name ?? "General"}
                          </p>
                          <p className="truncate text-sm font-bold">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatINR(item.price)} • {item.stock} in stock
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Product Comparison Section */}
        <section
          id="compare"
          className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-600">
                Unique Feature #2
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Product Comparison
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select up to 3 products using the Compare button on any card.
              </p>
            </div>
            <span className="inline-flex w-fit rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
              {comparedProducts.length} / 3 Selected
            </span>
          </div>

          {comparedProducts.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-purple-200 bg-white p-10 text-center">
              <p className="text-base font-semibold text-slate-800">
                No products selected for comparison yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Click &ldquo;Compare&rdquo; on any product card above to see
                them side by side.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-3xl border border-purple-100 bg-white shadow-sm">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-purple-100 bg-purple-50/70">
                    <th className="p-4 font-semibold text-slate-600">
                      Feature
                    </th>
                    {comparedProducts.map((product) => (
                      <th key={product.id} className="p-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <ProductImage
                              src={product.imageUrl}
                              alt={product.name}
                              size="sm"
                            />
                            <div>
                              <p className="font-bold text-slate-900">
                                {product.name}
                              </p>
                              <p className="text-xs font-normal text-purple-600">
                                {product.category?.name ?? "General"}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCompare(product.id)}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-purple-100 hover:text-purple-700"
                            aria-label={`Remove ${product.name} from comparison`}
                          >
                            ✕
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-50">
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Price</td>
                    {comparedProducts.map((product) => (
                      <td key={product.id} className="p-4">
                        <span className="text-lg font-extrabold text-slate-900">
                          {formatINR(product.price)}
                        </span>
                        {product.price === lowestComparedPrice && (
                          <span className="ml-2 rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
                            Best Price
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">
                      Stock Status
                    </td>
                    {comparedProducts.map((product) => (
                      <td key={product.id} className="p-4">
                        {product.stock <= 0 ? (
                          <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            Out of Stock
                          </span>
                        ) : product.isLowStock ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            Low Stock ({product.stock} left)
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            In Stock ({product.stock})
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  {comparisonSpecKeys.map((specKey) => (
                    <tr key={specKey}>
                      <td className="p-4 font-medium text-slate-600">
                        {formatSpecLabel(specKey)}
                      </td>
                      {comparedProducts.map((product) => {
                        const value = product.specs?.[specKey];
                        return (
                          <td key={product.id} className="p-4 text-slate-700">
                            {value !== undefined ? String(value) : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Action</td>
                    {comparedProducts.map((product) => (
                      <td key={product.id} className="p-4">
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => addToCart(product)}
                          className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          {product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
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

      {/* Footer */}
      <footer className="mt-10 border-t border-purple-100 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <p className="text-lg font-bold text-slate-900">
              SmartCart <span className="text-purple-600">AI</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Full-stack e-commerce app powered by Next.js, Express.js, Prisma
              8, and Neon PostgreSQL.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Shop</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <a href="#categories" className="hover:text-purple-600">
                  Categories
                </a>
              </li>
              <li>
                <a href="#products" className="hover:text-purple-600">
                  Featured Products
                </a>
              </li>
              <li>
                <a href="#budget-shopping" className="hover:text-purple-600">
                  Smart Budget Shop
                </a>
              </li>
              <li>
                <a href="#compare" className="hover:text-purple-600">
                  Compare Products
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Coming Next
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>Customer Login & Register</li>
              <li>Cash on Delivery Checkout</li>
              <li>Order History Tracking</li>
              <li>Admin Dashboard</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">API Status</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              {errorMessage
                ? "Backend unreachable — start Express on port 5000."
                : isLoading
                  ? "Connecting to Neon PostgreSQL..."
                  : `Connected! Showing ${products.length} live products in INR.`}
            </p>
          </div>
        </div>
        <div className="border-t border-purple-100 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} SmartCart AI. Built with Next.js &
          Prisma 8.
        </div>
      </footer>

      {/* Cart Slide-Over Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            onClick={() => setIsCartOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Your Cart ({cartCount})
                </h2>
                <p className="text-xs text-slate-500">
                  Cash on Delivery Demo Checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-purple-50 hover:text-purple-700"
                aria-label="Close cart"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-base font-semibold text-slate-800">
                    Your cart is empty
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Add products or try the Smart Budget bundle!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 rounded-2xl border border-purple-100 p-3"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-purple-600">
                          {formatINR(product.price)} each
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, -1)}
                            className="h-6 w-6 rounded-md border border-purple-200 text-xs font-bold text-purple-700 hover:bg-purple-50"
                          >
                            -
                          </button>
                          <span className="min-w-5 text-center text-xs font-semibold">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, 1)}
                            className="h-6 w-6 rounded-md border border-purple-200 text-xs font-bold text-purple-700 hover:bg-purple-50"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        {formatINR(product.price * quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-purple-100 bg-purple-50/60 p-6">
              <div className="flex items-center justify-between text-base font-bold text-slate-900">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Checkout & database order saving will be connected in Phase 5.
              </p>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setIsCartOpen(false);
                  showToast("Demo checkout page coming in Phase 5!");
                }}
                className="mt-4 w-full rounded-xl bg-purple-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Proceed to COD Demo Checkout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
