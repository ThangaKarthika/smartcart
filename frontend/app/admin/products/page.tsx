"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  fetchProducts,
  formatINR,
  type ApiCategory,
  type ApiProduct,
} from "@/lib/api";
import {
  createAdminProduct,
  deleteAdminProduct,
  fetchCategories,
  updateAdminProduct,
} from "@/lib/admin";
import { AdminShell } from "@/components/AdminShell";
import { ProductImage } from "@/components/ProductImage";

interface ProductFormState {
  name: string;
  description: string;
  price: string;
  stock: string;
  lowStockThreshold: string;
  categoryId: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  description: "",
  price: "",
  stock: "10",
  lowStockThreshold: "5",
  categoryId: "",
  imageUrl: "",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [productList, categoryList] = await Promise.all([
        fetchProducts(signal),
        fetchCategories(signal),
      ]);
      if (signal?.aborted) return;
      setProducts(productList);
      setCategories(categoryList);
      setForm((prev) =>
        prev.categoryId || categoryList.length === 0
          ? prev
          : { ...prev, categoryId: categoryList[0].id }
      );
    } catch (err) {
      if (signal?.aborted) return;
      setError(
        err instanceof Error ? err.message : "Failed to load products."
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
      void loadData(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? "",
    });
  };

  const startEdit = (product: ApiProduct) => {
    setFeedback(null);
    setError(null);
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
      lowStockThreshold: String(product.lowStockThreshold),
      categoryId: product.categoryId,
      imageUrl: product.imageUrl ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setError(null);
    setFeedback(null);

    const price = Number(form.price);
    const stock = Number(form.stock);
    const lowStockThreshold = Number(form.lowStockThreshold);

    if (form.name.trim().length < 2) {
      setError("Product name must be at least 2 characters.");
      return;
    }
    if (form.description.trim().length < 5) {
      setError("Product description must be at least 5 characters.");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError("Price must be a valid non-negative number.");
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number of 0 or greater.");
      return;
    }
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      setError("Low-stock threshold must be a whole number of 0 or greater.");
      return;
    }
    if (!form.categoryId) {
      setError("Please select a category.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price,
        stock,
        lowStockThreshold,
        categoryId: form.categoryId,
        imageUrl: form.imageUrl.trim() || null,
      };

      if (editingId) {
        const updated = await updateAdminProduct(editingId, payload);
        setProducts((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        setFeedback(`Updated "${updated.name}".`);
      } else {
        const created = await createAdminProduct(payload);
        setProducts((prev) => [created, ...prev]);
        setFeedback(`Created "${created.name}".`);
      }

      resetForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: ApiProduct) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Delete "${product.name}"? Products included in past orders cannot be deleted.`
    );
    if (!confirmed) return;

    setDeletingId(product.id);
    setError(null);
    setFeedback(null);

    try {
      await deleteAdminProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      if (editingId === product.id) {
        resetForm();
      }
      setFeedback(`Deleted "${product.name}".`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete product."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminShell
      title="Product Management"
      description="Create, edit, and remove products in the SmartCart catalog."
    >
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

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="h-fit rounded-3xl border border-purple-100 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit Product" : "Add New Product"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            <div>
              <label
                htmlFor="product-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Product Name
              </label>
              <input
                id="product-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Wireless Noise-Cancelling Headphones"
                className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3.5 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Category
              </label>
              <select
                id="product-category"
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3.5 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
              >
                {categories.length === 0 && (
                  <option value="">No categories available</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-description"
                className="block text-xs font-semibold text-slate-700"
              >
                Description
              </label>
              <textarea
                id="product-description"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Brief product highlights and details"
                className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3.5 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="product-price"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Price (₹)
                </label>
                <input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div>
                <label
                  htmlFor="product-stock"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Stock
                </label>
                <input
                  id="product-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>

              <div>
                <label
                  htmlFor="product-threshold"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Alert ≤
                </label>
                <input
                  id="product-threshold"
                  type="number"
                  min="0"
                  step="1"
                  value={form.lowStockThreshold}
                  onChange={(e) =>
                    setForm({ ...form, lowStockThreshold: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="product-image"
                className="block text-xs font-semibold text-slate-700"
              >
                Image URL (optional)
              </label>
              <input
                id="product-image"
                type="url"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://example.com/product.jpg"
                className="mt-1 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3.5 py-2 text-sm focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-purple-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Product"}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Catalog ({products.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadData()}
              className="text-xs font-semibold text-purple-600 hover:text-purple-700"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-purple-700">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              No products found. Create your first product using the form.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-100 p-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {product.category?.name ?? "Uncategorized"} ·{" "}
                        <span className="font-semibold text-purple-700">
                          {formatINR(product.price)}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Stock: {product.stock} (alert ≤{" "}
                        {product.lowStockThreshold})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === product.id}
                      onClick={() => void handleDelete(product)}
                      className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      {deletingId === product.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
