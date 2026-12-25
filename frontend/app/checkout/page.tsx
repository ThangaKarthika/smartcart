"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/api";
import { fetchCart, type CartData } from "@/lib/cart";
import { createOrder, type Order } from "@/lib/orders";
import { useAuth } from "@/components/AuthContext";
import { ProductImage } from "@/components/ProductImage";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const PHONE_REGEX = /^[0-9+\-\s]{7,20}$/;

function CheckoutContent() {
  const { user } = useAuth();

  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [shippingName, setShippingName] = useState(user?.name ?? "");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const submittingRef = useRef(false);

  const loadCart = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchCart(signal);
      if (signal?.aborted) return;
      setCart(data);
    } catch (err) {
      if (signal?.aborted) return;
      setLoadError(
        err instanceof Error ? err.message : "Unable to load your cart."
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
      void loadCart(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadCart]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || confirmedOrder) return;

    setSubmitError(null);

    const cleanName = shippingName.trim();
    const cleanPhone = shippingPhone.trim();
    const cleanAddress = shippingAddress.trim();

    if (cleanName.length < 2) {
      setSubmitError("Please enter the recipient's full name (at least 2 characters).");
      return;
    }

    if (!PHONE_REGEX.test(cleanPhone)) {
      setSubmitError(
        "Please enter a valid phone number (7–20 digits, spaces, +, or -)."
      );
      return;
    }

    if (cleanAddress.length < 10) {
      setSubmitError(
        "Please enter a complete delivery address (at least 10 characters)."
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const order = await createOrder({
        shippingName: cleanName,
        shippingPhone: cleanPhone,
        shippingAddress: cleanAddress,
      });

      setConfirmedOrder(order);
      setCart({ items: [], totalItems: 0, subtotal: 0, currency: "INR" });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not place your order. Please try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-purple-50/70 via-white to-purple-50/40 px-4 py-12">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-xl shadow-purple-100/50">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-2xl font-bold text-emerald-700">
              ✓
            </div>

            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
              Order Placed Successfully!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Thank you for shopping with SmartCart AI. Your order was placed
              using{" "}
              <span className="font-semibold text-purple-700">
                Cash on Delivery (Demo)
              </span>
              . No real payment was charged.
            </p>

            <div className="mt-6 grid gap-3 rounded-2xl border border-purple-100 bg-purple-50/40 p-5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Order ID
                </p>
                <p className="mt-0.5 break-all font-mono text-xs font-semibold text-slate-900">
                  {confirmedOrder.id}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </p>
                <span className="mt-1 inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">
                  {confirmedOrder.status}
                </span>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Payment Method
                </p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  Cash on Delivery (Demo)
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Total Amount
                </p>
                <p className="mt-0.5 text-base font-extrabold text-purple-700">
                  {formatINR(confirmedOrder.totalAmount)}
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50/70 p-5 text-sm">
              <h2 className="font-bold text-slate-900">Delivery Details</h2>
              <p className="mt-2 font-medium text-slate-800">
                {confirmedOrder.shippingName}
              </p>
              <p className="text-slate-600">{confirmedOrder.shippingPhone}</p>
              <p className="mt-1 whitespace-pre-line text-slate-600">
                {confirmedOrder.shippingAddress}
              </p>
            </div>

            <div className="mt-6">
              <h2 className="text-sm font-bold text-slate-900">
                Items Ordered ({confirmedOrder.items.length})
              </h2>
              <ul className="mt-3 divide-y divide-purple-100 rounded-2xl border border-purple-100 bg-white">
                {confirmedOrder.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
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

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/orders"
                className="rounded-full bg-purple-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700"
              >
                View Order History
              </Link>
              <Link
                href="/"
                className="rounded-full border border-purple-200 bg-white px-6 py-3 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-purple-50/70 via-white to-purple-50/40 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/cart"
              className="text-sm font-medium text-purple-600 transition hover:text-purple-700"
            >
              ← Back to Cart
            </Link>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              Checkout
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Complete your shipping details to place a demo order.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-4 py-1.5 text-xs font-bold text-purple-700">
            Cash on Delivery (Demo)
          </span>
        </div>

        <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900">
          <strong className="font-bold">Cash on Delivery Demo:</strong> This is
          a simulated checkout for SmartCart AI. No card, UPI, or real payment
          information is collected.
        </div>

        {loadError && (
          <div
            role="alert"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadCart()}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 rounded-3xl border border-purple-100 bg-white p-8 text-center text-sm font-medium text-purple-700 shadow-sm">
            Loading your order summary...
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-purple-100 bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-bold text-slate-900">
              Your cart is empty
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add at least one product to your cart before checking out.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-5">
            <section className="rounded-3xl border border-purple-100 bg-white p-6 shadow-md shadow-purple-100/50 lg:col-span-3">
              <h2 className="text-xl font-bold text-slate-900">
                Shipping Details
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Where should we deliver your demo order?
              </p>

              {submitError && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {submitError}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="mt-6 space-y-4"
                noValidate
              >
                <div>
                  <label
                    htmlFor="shipping-name"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Full Name
                  </label>
                  <input
                    id="shipping-name"
                    type="text"
                    autoComplete="name"
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Enter recipient's full name"
                    disabled={isSubmitting}
                    required
                    className="mt-1.5 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="shipping-phone"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Phone Number
                  </label>
                  <input
                    id="shipping-phone"
                    type="tel"
                    autoComplete="tel"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    disabled={isSubmitting}
                    required
                    className="mt-1.5 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="shipping-address"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Delivery Address
                  </label>
                  <textarea
                    id="shipping-address"
                    rows={4}
                    autoComplete="street-address"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="House/Flat no., Street, Area, City, State, PIN Code"
                    disabled={isSubmitting}
                    required
                    className="mt-1.5 w-full rounded-xl border border-purple-200 bg-purple-50/40 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 disabled:opacity-60"
                  />
                </div>

                <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Payment Method
                      </p>
                      <p className="text-xs text-slate-600">
                        Cash on Delivery (Demo) — pay upon delivery in this
                        simulation.
                      </p>
                    </div>
                    <span className="rounded-full bg-purple-600 px-3 py-1 text-xs font-bold text-white">
                      Selected
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-purple-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-purple-200 transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Placing Order..."
                    : `Place Demo Order (${formatINR(cart.subtotal)})`}
                </button>
              </form>
            </section>

            <aside className="h-fit rounded-3xl border border-purple-100 bg-white p-6 shadow-md shadow-purple-100/50 lg:col-span-2">
              <h2 className="text-lg font-bold text-slate-900">
                Order Summary
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {cart.totalItems} item(s) in your cart
              </p>

              <ul className="mt-4 space-y-3 border-b border-purple-100 pb-4">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <ProductImage
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Qty {item.quantity} × {formatINR(item.product.price)}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {formatINR(item.lineTotal)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-2 border-b border-purple-100 pb-4 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span className="font-semibold text-emerald-600">Free</span>
                </div>
              </div>

              <div className="mt-4 flex justify-between text-lg font-extrabold text-slate-900">
                <span>Total</span>
                <span className="text-purple-700">
                  {formatINR(cart.subtotal)}
                </span>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                Final total and stock availability are verified directly on the
                server before creating your order.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute>
      <CheckoutContent />
    </ProtectedRoute>
  );
}
