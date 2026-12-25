# SmartCart

**Shop Smarter. Save Better.**

**SmartCart** is a full-stack e-commerce web application built with Next.js 16, Express.js, Prisma 8, and Neon PostgreSQL. Shoppers can browse, search, compare products, get Smart Budget Shopping suggestions, manage a database-backed cart, place **Cash on Delivery (Demo)** orders, and track order history — while admins manage products, inventory, low-stock alerts, and customer orders.

> **Project Status:** Core customer and admin features implemented. Ready for live end-to-end verification against Neon PostgreSQL, production build with font network access, and security audit before deployment.

---

## Features

### Customer Features
- Registration and Login (`bcrypt` password hashing + `HttpOnly` `SameSite=Lax` JWT cookie)
- Auth rate limiting on `/api/auth/login` and `/api/auth/register`
- Product browsing with search and category filters
- Database-connected shopping cart (`/cart` and storefront cart drawer) with quantity updates and stock checks
- **Cash on Delivery (Demo)** checkout (`/checkout`) with server-side price recalculation, atomic Prisma 8 transaction, stock decrement, cart clearing, and order confirmation
- Customer Order History (`/orders`) with colored status badges, itemized summary, and shipping details
- Account page (`/account`) linked to Order History (and Admin Dashboard for `ADMIN` users)

### Admin Features (Protected by `requireAuth` + `requireAdmin`)
- Admin Dashboard (`/admin`) with summary stats (total products, total orders, demo revenue excluding cancelled orders, low-stock count), recent orders, and low-stock watchlist
- Product Management (`/admin/products`) — create, edit, and safely delete products (products in existing orders return `409 Conflict`)
- Inventory Management (`/admin/inventory`) — filter by All / Low Stock / Out of Stock and update stock quantities and thresholds
- Order Management (`/admin/orders`) — view all customer orders, filter by status, and update status (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`)

### Unique Features
- **Smart Budget Shopping** — Suggests in-stock products fitting within a customer's budget
- **Product Comparison** — Compare up to 3 products side by side
- **Low Stock Alerts** — Customer "Only X left!" badges and admin dashboard/inventory warnings

---

## Tech Stack

- **Frontend:** Next.js 16, TypeScript, Tailwind CSS 4
- **Backend:** Node.js, Express.js 5
- **Database:** Neon PostgreSQL
- **ORM:** Prisma 8 (`@prisma/orm-postgres`)
- **Authentication:** JWT & bcrypt

---

## Project Structure

```text
smartcart-ai/
├── frontend/
│   ├── app/
│   │   ├── page.tsx                 # Storefront homepage
│   │   ├── login/page.tsx           # Customer/admin login
│   │   ├── register/page.tsx        # Customer registration (always CUSTOMER role)
│   │   ├── account/page.tsx         # Protected account overview
│   │   ├── cart/page.tsx            # Protected shopping cart page
│   │   ├── checkout/page.tsx        # Protected COD (Demo) checkout
│   │   ├── orders/page.tsx          # Protected customer order history
│   │   └── admin/
│   │       ├── page.tsx             # Admin dashboard
│   │       ├── products/page.tsx    # Product CRUD
│   │       ├── inventory/page.tsx   # Inventory & low-stock alerts
│   │       └── orders/page.tsx      # Order status management
│   ├── components/                  # AuthContext, ProtectedRoute, AdminShell, StorefrontHome, ProductImage
│   └── lib/                         # api.ts, auth.ts, cart.ts, orders.ts, admin.ts
├── backend/
│   └── src/
│       ├── app.js                   # Express app & route mounting
│       ├── server.js                # Entry point
│       ├── lib/prisma.js            # Shared Prisma 8 runtime client
│       ├── middleware/              # authMiddleware.js, errorHandler.js, rateLimit.js
│       ├── controllers/             # health, auth, product, category, cart, order, admin
│       └── routes/                  # health, auth, product, category, cart, order, admin
├── docs/
│   └── PLAN.md                      # Build plan and progress tracker
├── PRD.md                           # Product requirements
├── RULES.md                         # Coding conventions
└── SECURITY.md                      # Security checklist
```

---

## API Overview

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Public / Auth |
| Catalog | `GET /api/products`, `GET /api/products/:id`, `GET /api/categories` | Public |
| Cart | `GET /api/cart`, `POST /api/cart`, `PATCH /api/cart/:itemId`, `DELETE /api/cart/:itemId` | Auth |
| Orders | `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders/:id` | Auth (owner or Admin) |
| Admin | `GET /api/admin/stats`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` | Admin only |
| Admin Catalog | `POST /api/products`, `PATCH /api/products/:id`, `PATCH /api/products/:id/stock`, `DELETE /api/products/:id` | Admin only |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Configure environment variables:**
   - Copy `backend/.env.example` → `backend/.env` and set `DATABASE_URL`, `JWT_SECRET` (long random string), `FRONTEND_URL=http://localhost:3000`, and `PORT=5000`.
   - Copy `frontend/.env.example` → `frontend/.env.local` if you need a custom `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:5000`).
3. **Run backend and frontend:**
   ```bash
   # Terminal 1
   cd backend && npm run dev

   # Terminal 2
   cd frontend && npm run dev
   ```
4. **Open the app:**
   - Storefront: `http://localhost:3000`
   - Backend health check: `http://localhost:5000/api/health`

---

## Verification & Remaining Tasks

- Run `npm run lint` and `npx tsc --noEmit` in `frontend/`
- Run `npm run build` in `frontend/` (requires access to Google Fonts for `Geist` / `Geist Mono`)
- Run `npm audit --omit=dev` in both `backend/` and `frontend/`
- Manually test full customer and admin journeys against your live Neon PostgreSQL database
