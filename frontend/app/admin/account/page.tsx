"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import { AdminShell } from "@/components/AdminShell";

export default function AdminAccountPage() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <AdminShell
      title="Admin Account"
      description="Manage your administrator session and quick access to store operations."
    >
      {user && (
        <div className="max-w-2xl rounded-3xl border border-purple-100 bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-xl font-bold text-white shadow-md shadow-purple-200">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {user.name}
                </h2>
                <p className="text-sm text-slate-500">{user.email}</p>
              </div>
            </div>

            <span className="rounded-full bg-indigo-100 px-3.5 py-1 text-xs font-bold text-indigo-700">
              {user.role}
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Role Permissions
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Full access to dashboard metrics, product catalog CRUD,
                inventory stock controls, and customer order status updates.
              </p>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Session Security
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Protected by bcrypt password hashing, HttpOnly JWT cookies, and
                backend requireAuth + requireAdmin middleware.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-purple-100 pt-6">
            <Link
              href="/admin"
              className="rounded-full bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700"
            >
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
