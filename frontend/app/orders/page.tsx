"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/api";
import { fetchMyOrders, type Order, type OrderStatus } from "@/lib/orders";
import { ProductImage } from "@/components/ProductImage";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
  PROCESSING: "bg-blue-100 text-blue-800 ring-blue-200",
  SHIPPED: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  DELIVERED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  CANCELLED: "bg-red-100 text-red-800 ring-red-200",
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return dateFormatter.format(date);
}

function OrdersContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyOrders(signal);
      if (signal?.aborted) return;
      setOrders(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError(
        err instanceof Error ? err.message : "Unable to load your orders."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadOrders(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadOrders]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-purple-50/70 via-white to-purple-50/40 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm font-medium text-purple-600 transition hover:text-purple-700"
            >
              ← Back to Store
            </Link>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Order History
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track your past Cash on Delivery (Demo) orders and delivery
              details.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/account"
              className="rounded-full border border-purple-200 bg-white px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
            >
              My Account
            </Link>
            <Link
              href="/cart"
              className="rounded-full bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
            >
              View Cart
            </Link>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 rounded-3xl border border-purple-100 bg-white p-8 text-center text-sm font-medium text-purple-700 shadow-sm">
            Loading your orders...
          </div>
        ) : orders.length === 0 && !error ? (
          <div className="mt-8 rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-bold text-slate-900">
              No orders placed yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              When you place a Cash on Delivery (Demo) order, it will appear
              here.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {orders.map((order) => {
              const badgeClass =
                STATUS_BADGE_CLASSES[order.status] ??
                "bg-slate-100 text-slate-700 ring-slate-200";

              return (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-md shadow-purple-100/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-purple-100 bg-purple-50/50 px-5 py-4 sm:px-6">
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Order ID
                      </p>
                      <p className="break-all font-mono text-xs font-semibold text-slate-900 sm:text-sm">
                        {order.id}
                      </p>
                      <p className="text-xs text-slate-500">
                        Placed on {formatOrderDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${badgeClass}`}
                      >
                        {order.status}
                      </span>
                      <div className="text-right">
                        <p className="text-lg font-extrabold text-purple-700">
                          {formatINR(order.totalAmount)}
                        </p>
                        <p className="text-xs font-medium text-slate-600">
                          Cash on Delivery (Demo)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-3">
                    <div className="lg:col-span-2">
                      <h2 className="text-sm font-bold text-slate-900">
                        Items Ordered ({order.items.length})
                      </h2>
                      <ul className="mt-3 divide-y divide-purple-100 rounded-2xl border border-purple-100">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 p-3 sm:p-4"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <ProductImage
                                src={item.product?.imageUrl ?? null}
                                alt={item.product?.name ?? "Ordered product"}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {item.product?.name ?? "Product"}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Qty {item.quantity} ×{" "}
                                  {formatINR(item.unitPrice)}
                                </p>
                              </div>
                            </div>
                            <p className="shrink-0 text-sm font-bold text-slate-900">
                              {formatINR(item.lineTotal)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
                      <h2 className="font-bold text-slate-900">
                        Shipping Details
                      </h2>
                      <p className="mt-2 font-semibold text-slate-800">
                        {order.shippingName}
                      </p>
                      <p className="mt-0.5 text-slate-600">
                        {order.shippingPhone}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-slate-600">
                        {order.shippingAddress}
                      </p>
                      <div className="mt-4 border-t border-slate-200 pt-3">
                        <p className="text-xs text-slate-500">
                          Payment Method
                        </p>
                        <p className="text-xs font-semibold text-purple-700">
                          Cash on Delivery (Demo)
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default function OrdersPage() {
  return (
    <ProtectedRoute>
      <OrdersContent />
    </ProtectedRoute>
  );
}
