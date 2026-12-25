"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/account", label: "Admin Account" },
];

interface AdminShellProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AdminShell({ title, description, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ProtectedRoute requiredRole="ADMIN">
      <div className="min-h-screen bg-gradient-to-b from-purple-50/70 via-white to-purple-50/40 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-purple-100 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-sm font-extrabold text-white shadow-md shadow-purple-200">
                SC
              </div>
              <div>
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  Smart<span className="text-purple-600">Cart</span> Admin
                </span>
                <p className="text-xs text-slate-500">Store Management Portal</p>
              </div>
            </Link>

            <nav
              aria-label="Admin navigation"
              className="flex flex-wrap items-center gap-2"
            >
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                      isActive
                        ? "bg-purple-600 text-white shadow-sm"
                        : "bg-purple-50 text-purple-700 hover:bg-purple-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 sm:px-4 sm:text-sm"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8">
          <div className="mb-6">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
