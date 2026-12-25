"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/api";
import {
  fetchAdminStats,
  ORDER_STATUS_BADGE_CLASSES,
  type AdminStats,
} from "@/lib/admin";
import { AdminShell } from "@/components/AdminShell";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminStats(signal);
      if (signal?.aborted) return;
      setStats(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load admin dashboard stats."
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
      void loadStats(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadStats]);

  return (
    <AdminShell
      title="Admin Dashboard"
      description="Overview of store catalog, inventory alerts, and recent customer orders."
    >
      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-purple-100 bg-white p-10 text-center text-sm font-medium text-purple-700 shadow-sm">
          Loading dashboard metrics...
        </div>
      ) : !stats ? (
        <div className="rounded-3xl border border-purple-100 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
          No dashboard data available.
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Products
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.totalProducts}
              </p>
              <Link
                href="/admin/products"
                className="mt-3 inline-block text-xs font-semibold text-purple-600 hover:text-purple-700"
              >
                Manage products →
              </Link>
            </div>

            <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Orders
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {stats.totalOrders}
              </p>
              <Link
                href="/admin/orders"
                className="mt-3 inline-block text-xs font-semibold text-purple-600 hover:text-purple-700"
              >
                View all orders →
              </Link>
            </div>

            <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Demo Revenue
              </p>
              <p className="mt-2 text-3xl font-extrabold text-purple-700">
                {formatINR(stats.totalRevenue)}
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Excludes cancelled orders
              </p>
            </div>

            <div
              className={`rounded-3xl border p-6 shadow-sm ${
                stats.lowStockCount > 0
                  ? "border-amber-200 bg-amber-50/70"
                  : "border-purple-100 bg-white"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Low Stock Alerts
              </p>
              <p
                className={`mt-2 text-3xl font-extrabold ${
                  stats.lowStockCount > 0 ? "text-amber-700" : "text-slate-900"
                }`}
              >
                {stats.lowStockCount}
              </p>
              <Link
                href="/admin/inventory"
                className="mt-3 inline-block text-xs font-semibold text-amber-700 hover:text-amber-800"
              >
                Review inventory →
              </Link>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm lg:col-span-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  Recent Orders
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-xs font-semibold text-purple-600 hover:text-purple-700"
                >
                  View all
                </Link>
              </div>

              {stats.recentOrders.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  No customer orders yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead className="border-b border-purple-100 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-50">
                      {stats.recentOrders.map((order) => (
                        <tr key={order.id}>
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-slate-900">
                              {order.customer?.name ?? order.shippingName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {order.customer?.email ?? order.shippingPhone}
                            </p>
                          </td>
                          <td className="py-3 pr-3 text-xs text-slate-600">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                                ORDER_STATUS_BADGE_CLASSES[order.status]
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="py-3 text-right font-bold text-purple-700">
                            {formatINR(order.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-amber-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  Low Stock Watchlist
                </h2>
                <Link
                  href="/admin/inventory"
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                >
                  Restock
                </Link>
              </div>

              {stats.lowStockProducts.length === 0 ? (
                <p className="mt-6 text-sm text-emerald-700">
                  All products are well stocked!
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {stats.lowStockProducts.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-amber-50/50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Threshold: {item.lowStockThreshold}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.isOutOfStock
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {item.isOutOfStock
                          ? "Out of stock"
                          : `${item.stock} left`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
