"use client";

import { useCallback, useEffect, useState } from "react";
import { formatINR } from "@/lib/api";
import {
  fetchAdminOrders,
  ORDER_STATUS_BADGE_CLASSES,
  ORDER_STATUS_OPTIONS,
  updateAdminOrderStatus,
  type AdminOrder,
} from "@/lib/admin";
import type { OrderStatus } from "@/lib/orders";
import { AdminShell } from "@/components/AdminShell";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatOrderDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOrders = useCallback(
    async (filter: OrderStatus | "", signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAdminOrders(filter, signal);
        if (signal?.aborted) return;
        setOrders(data);
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          err instanceof Error ? err.message : "Unable to load customer orders."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadOrders(statusFilter, controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [statusFilter, loadOrders]);

  const handleStatusChange = async (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    if (updatingId) return;

    setUpdatingId(orderId);
    setError(null);
    setFeedback(null);

    try {
      const updated = await updateAdminOrderStatus(orderId, nextStatus);
      setOrders((prev) => {
        if (statusFilter && updated.status !== statusFilter) {
          return prev.filter((o) => o.id !== updated.id);
        }
        return prev.map((o) => (o.id === updated.id ? updated : o));
      });
      setFeedback(`Updated order status to ${updated.status}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update order status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminShell
      title="Order Management"
      description="View all Cash on Delivery (Demo) orders and update fulfillment statuses."
    >
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadOrders(statusFilter)}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {feedback}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              statusFilter === ""
                ? "bg-purple-600 text-white"
                : "bg-white text-slate-700 ring-1 ring-purple-100 hover:bg-purple-50"
            }`}
          >
            All
          </button>
          {ORDER_STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                statusFilter === status
                  ? "bg-purple-600 text-white"
                  : "bg-white text-slate-700 ring-1 ring-purple-100 hover:bg-purple-50"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadOrders(statusFilter)}
          className="text-xs font-semibold text-purple-600 hover:text-purple-700"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-3xl border border-purple-100 bg-white p-10 text-center text-sm font-medium text-purple-700 shadow-sm">
          Loading customer orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-purple-100 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
          No orders found for the selected status.
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-purple-100 bg-purple-50/50 px-5 py-4">
                <div className="min-w-0 space-y-1">
                  <p className="break-all font-mono text-xs font-bold text-slate-900 sm:text-sm">
                    {order.id}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatOrderDate(order.createdAt)} · Cash on Delivery (Demo)
                  </p>
                  {order.customer && (
                    <p className="text-xs text-slate-600">
                      Customer: <strong>{order.customer.name}</strong> (
                      {order.customer.email})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${
                      ORDER_STATUS_BADGE_CLASSES[order.status]
                    }`}
                  >
                    {order.status}
                  </span>

                  <select
                    aria-label={`Update status for order ${order.id}`}
                    value={order.status}
                    disabled={updatingId === order.id}
                    onChange={(e) =>
                      void handleStatusChange(
                        order.id,
                        e.target.value as OrderStatus
                      )
                    }
                    className="rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-purple-500 focus:outline-none disabled:opacity-60"
                  >
                    {ORDER_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <p className="text-lg font-extrabold text-purple-700">
                    {formatINR(order.totalAmount)}
                  </p>
                </div>
              </div>

              <div className="grid gap-5 p-5 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Ordered Items ({order.items.length})
                  </h2>
                  <ul className="mt-2 divide-y divide-purple-50">
                    {order.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {item.product?.name ?? "Product"}
                          </p>
                          <p className="text-xs text-slate-500">
                            Qty {item.quantity} × {formatINR(item.unitPrice)}
                          </p>
                        </div>
                        <span className="font-bold text-slate-900">
                          {formatINR(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Shipping Address
                  </h2>
                  <p className="mt-2 font-semibold text-slate-900">
                    {order.shippingName}
                  </p>
                  <p className="text-slate-600">{order.shippingPhone}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-600">
                    {order.shippingAddress}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
