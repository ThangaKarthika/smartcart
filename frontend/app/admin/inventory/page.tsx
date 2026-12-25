"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchProducts, formatINR, type ApiProduct } from "@/lib/api";
import { updateAdminProductStock } from "@/lib/admin";
import { AdminShell } from "@/components/AdminShell";

type FilterMode = "all" | "low" | "out";

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});
  const [draftThreshold, setDraftThreshold] = useState<Record<string, string>>(
    {}
  );
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadProducts = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProducts(signal);
      if (signal?.aborted) return;
      setProducts(data);

      const stocks: Record<string, string> = {};
      const thresholds: Record<string, string> = {};
      for (const product of data) {
        stocks[product.id] = String(product.stock);
        thresholds[product.id] = String(product.lowStockThreshold);
      }
      setDraftStock(stocks);
      setDraftThreshold(thresholds);
    } catch (err) {
      if (signal?.aborted) return;
      setError(
        err instanceof Error ? err.message : "Unable to load inventory."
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
      void loadProducts(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    if (filterMode === "low") {
      return products.filter(
        (p) => p.stock > 0 && p.stock <= p.lowStockThreshold
      );
    }
    if (filterMode === "out") {
      return products.filter((p) => p.stock === 0);
    }
    return products;
  }, [products, filterMode]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.lowStockThreshold).length,
    [products]
  );

  const handleSave = async (product: ApiProduct) => {
    if (savingId) return;

    const nextStock = Number(draftStock[product.id]);
    const nextThreshold = Number(draftThreshold[product.id]);

    if (!Number.isInteger(nextStock) || nextStock < 0) {
      setError(`Stock for "${product.name}" must be a whole number >= 0.`);
      return;
    }

    if (!Number.isInteger(nextThreshold) || nextThreshold < 0) {
      setError(
        `Low-stock threshold for "${product.name}" must be a whole number >= 0.`
      );
      return;
    }

    setSavingId(product.id);
    setError(null);
    setFeedback(null);

    try {
      const updated = await updateAdminProductStock(
        product.id,
        nextStock,
        nextThreshold
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      setDraftStock((prev) => ({
        ...prev,
        [updated.id]: String(updated.stock),
      }));
      setDraftThreshold((prev) => ({
        ...prev,
        [updated.id]: String(updated.lowStockThreshold),
      }));
      setFeedback(`Updated inventory for "${updated.name}".`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update stock."
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminShell
      title="Inventory Management"
      description="Monitor stock levels, spot low-stock warnings, and restock quickly."
    >
      {lowStockCount > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong className="font-bold">Low Stock Alert:</strong>{" "}
          {lowStockCount} product(s) are at or below their low-stock threshold.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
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

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All (${products.length})` },
            {
              key: "low",
              label: `Low Stock (${products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length})`,
            },
            {
              key: "out",
              label: `Out of Stock (${products.filter((p) => p.stock === 0).length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterMode(tab.key)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              filterMode === tab.key
                ? "bg-purple-600 text-white"
                : "bg-white text-slate-700 ring-1 ring-purple-100 hover:bg-purple-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm font-medium text-purple-700">
            Loading inventory...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No products match this inventory filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-purple-100 bg-purple-50/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Stock Qty</th>
                  <th className="px-4 py-3">Alert Threshold</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {filteredProducts.map((product) => {
                  const isOut = product.stock === 0;
                  const isLow =
                    product.stock > 0 &&
                    product.stock <= product.lowStockThreshold;

                  return (
                    <tr key={product.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {product.category?.name ?? "Uncategorized"}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-medium text-slate-700">
                        {formatINR(product.price)}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isOut
                              ? "bg-red-100 text-red-700"
                              : isLow
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isOut
                            ? "Out of stock"
                            : isLow
                              ? "Low stock"
                              : "In stock"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`Stock for ${product.name}`}
                          value={draftStock[product.id] ?? String(product.stock)}
                          onChange={(e) =>
                            setDraftStock((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded-lg border border-purple-200 bg-purple-50/40 px-3 py-1.5 text-sm focus:border-purple-500 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          aria-label={`Low stock threshold for ${product.name}`}
                          value={
                            draftThreshold[product.id] ??
                            String(product.lowStockThreshold)
                          }
                          onChange={(e) =>
                            setDraftThreshold((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded-lg border border-purple-200 bg-purple-50/40 px-3 py-1.5 text-sm focus:border-purple-500 focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={savingId === product.id}
                          onClick={() => void handleSave(product)}
                          className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-700 disabled:opacity-50"
                        >
                          {savingId === product.id ? "Saving..." : "Save"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminShell>
  );
}
