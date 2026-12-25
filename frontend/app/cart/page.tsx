"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/api";
import {
  fetchCart,
  removeCartItem,
  updateCartItemQuantity,
  type CartData,
} from "@/lib/cart";
import { ProductImage } from "@/components/ProductImage";
import { ProtectedRoute } from "@/components/ProtectedRoute";

function CartContent() {
  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  const loadCart = useCallback(async (signal?: AbortSignal) => {
    try {
      setError("");
      const data = await fetchCart(signal);
      if (signal?.aborted) return;
      setCart(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadCart(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadCart]);

  async function handleUpdateQuantity(id: string, quantity: number) {
    if (quantity < 1 || busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {
      const updated = await updateCartItemQuantity(id, quantity);
      setCart(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function handleRemoveItem(id: string) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {
      const updated = await removeCartItem(id);
      setCart(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Remove failed");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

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
              My Shopping Cart
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review your items before proceeding to Cash on Delivery (Demo)
              checkout.
            </p>
          </div>
          <Link
            href="/account"
            className="rounded-full border border-purple-200 bg-white px-4 py-2 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
          >
            My Account
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 rounded-3xl border border-purple-100 bg-white p-8 text-center text-sm font-medium text-purple-700 shadow-sm">
            Loading your cart...
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-bold text-slate-900">
              Your cart is empty
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Explore our catalog or try Smart Budget Shopping to add items.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <ProductImage
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <h2 className="truncate font-bold text-slate-900">
                        {item.product.name}
                      </h2>
                      <p className="text-sm font-medium text-purple-600">
                        {formatINR(item.product.price)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Available stock: {item.product.stock}
                      </p>
                      {item.product.isLowStock && (
                        <p className="mt-1 text-xs font-semibold text-amber-600">
                          Only {item.product.stock} left!
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.product.name}`}
                      disabled={busy || item.quantity <= 1}
                      onClick={() =>
                        void handleUpdateQuantity(item.id, item.quantity - 1)
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      −
                    </button>

                    <span className="min-w-[1.5rem] text-center text-sm font-semibold text-slate-900">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.product.name}`}
                      disabled={busy || item.quantity >= item.product.stock}
                      onClick={() =>
                        void handleUpdateQuantity(item.id, item.quantity + 1)
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      +
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveItem(item.id)}
                      className="ml-2 text-sm font-medium text-red-600 transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>

                  <p className="min-w-[5rem] text-right font-bold text-slate-900">
                    {formatINR(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <aside className="h-fit rounded-3xl border border-purple-100 bg-white p-6 shadow-md shadow-purple-100/50">
              <h2 className="text-lg font-bold text-slate-900">
                Order Summary
              </h2>
              <div className="mt-4 space-y-2 border-b border-purple-100 pb-4 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Items ({cart.totalItems})</span>
                  <span>{formatINR(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span className="font-semibold text-emerald-600">Free</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Method</span>
                  <span className="font-medium text-slate-800">
                    COD (Demo)
                  </span>
                </div>
              </div>

              <div className="mt-4 flex justify-between text-lg font-extrabold text-slate-900">
                <span>Total</span>
                <span className="text-purple-700">
                  {formatINR(cart.subtotal)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="mt-6 block w-full rounded-xl bg-purple-600 px-5 py-3 text-center text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700"
              >
                Proceed to Checkout
              </Link>

              <p className="mt-3 text-center text-xs text-slate-500">
                Prices and stock are re-verified on the server when placing your
                order.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CartPage() {
  return (
    <ProtectedRoute>
      <CartContent />
    </ProtectedRoute>
  );
}
