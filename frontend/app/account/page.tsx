"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/components/AuthContext";

function AccountContent() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50/70 via-white to-purple-50/40 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm font-medium text-purple-600 hover:text-purple-700"
        >
          ← Back to Store
        </Link>

        <div className="mt-6 rounded-3xl border border-purple-100 bg-white p-8 shadow-xl shadow-purple-100/60">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-xl font-bold text-white shadow-md shadow-purple-200">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  {user.name}
                </h1>
                <p className="text-sm text-slate-500">{user.email}</p>
              </div>
            </div>

            <span
              className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                user.role === "ADMIN"
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-purple-100 text-purple-700"
              }`}
            >
              {user.role}
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <Link
              href="/orders"
              className="group rounded-2xl border border-purple-100 bg-purple-50/40 p-5 transition hover:border-purple-300 hover:bg-purple-50"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 group-hover:text-purple-700">
                  Order History
                </h2>
                <span className="text-xs font-semibold text-purple-600">
                  View →
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                View your Cash on Delivery (Demo) orders, statuses, and delivery
                details.
              </p>
            </Link>
            <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-5">
              <h2 className="text-sm font-bold text-slate-900">
                Account Security
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Protected with bcrypt password hashing and HttpOnly JWT session
                cookies.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-purple-100 pt-6">
            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Admin Dashboard
              </Link>
            )}
            <Link
              href="/"
              className="rounded-full bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700"
            >
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}
