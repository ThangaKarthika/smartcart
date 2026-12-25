# SmartCart AI — Step-by-Step Build Plan

We will build **SmartCart AI** in **10 small, beginner-friendly phases**. Instead of building everything at once, each phase ends with something small you can actually run and test.

---

## Quick Roadmap

```mermaid
flowchart TD
    P0["Phase 0: Docs & Planning ✅"] --> P1["Phase 1: Project Setup"]
    P1 --> P2["Phase 2: Database & Sample Data"]
    P2 --> P3["Phase 3: Auth (Register / Login)"]
    P3 --> P4["Phase 4: Browse, Search, Filter & Details"]
    P4 --> P5["Phase 5: Cart & COD Demo Checkout"]
    P5 --> P6["Phase 6: Customer Order History"]
    P6 --> P7["Phase 7: Admin Panel"]
    P7 --> P8["Phase 8: Unique Features"]
    P8 --> P9["Phase 9: Polish, Test & Deploy"]
```

---

## Phase 0: Planning & Documentation (Current — Done!)
- **Goal:** Understand what we are building, the rules, and how to stay safe before writing any code.
- **What we created:**
  - `PRD.md`
  - `RULES.md`
  - `SECURITY.md`
  - `README.md`
  - `docs/PLAN.md`
- **Done when:** You have read the plan and feel ready to start Phase 1.

---

## Phase 1: Project Setup
- **Goal:** Create the starter frontend and backend projects and make sure they talk to each other.
- **What we'll build:**
  - Initialize **Express.js** backend inside `backend/` with a simple `GET /api/health` route.
  - Initialize **Next.js + Tailwind CSS** frontend inside `frontend/`.
  - Create `.gitignore` and `.env.example` files.
  - Connect **Neon PostgreSQL** and initialize **Prisma** in `backend/`.
- **Done when:**
  - Visiting `http://localhost:5000/api/health` returns `{ "success": true, "message": "API is running" }`.
  - Visiting `http://localhost:3000` shows the starter SmartCart AI homepage.
- **Beginner tip:** Don't worry about design yet—just verify both servers run cleanly.

---

## Phase 2: Database Schema & Sample Data
- **Goal:** Create the database tables and fill the store with sample products so we have real data to work with.
- **What we'll build:**
  - Prisma schema models: `User`, `Category`, `Product`, `CartItem`, `Order`, `OrderItem`.
  - First Prisma migration to create tables in Neon PostgreSQL.
  - `seed.js` script to add sample categories, 15–20 realistic products (with specs & stock counts), 1 demo customer, and 1 demo admin.
- **Done when:**
  - You can open Prisma Studio and see your tables and sample products.

---

## Phase 3: Authentication & User Roles
- **Goal:** Let users register, log in, and log out securely—and separate Customers from Admins.
- **What we'll build:**
  - Backend routes:
    - `POST /api/auth/register` (hashes password with `bcrypt`, assigns `CUSTOMER` role)
    - `POST /api/auth/login` (verifies password, issues `JWT`)
    - `POST /api/auth/logout`
    - `GET /api/auth/me` (returns current logged-in user)
  - Middleware: `requireAuth` and `requireAdmin`.
  - Frontend pages: `/register` and `/login`, plus Navbar showing Login/Register or User Name/Logout.
- **Done when:**
  - A new user can register, log in, refresh the page and stay logged in, and log out.
  - Non-admin users get `403 Forbidden` when trying an admin-only route.

---

## Phase 4: Product Browsing, Search, Filters & Details
- **Goal:** Make the storefront feel like a real shopping site.
- **What we'll build:**
  - Backend routes:
    - `GET /api/categories`
    - `GET /api/products` (supports `?search=`, `?category=`, `?minPrice=`, `?maxPrice=`, `?inStock=`, `?sort=`)
    - `GET /api/products/:id`
  - Frontend pages:
    - Home page (`/`) with hero banner, categories, and featured products.
    - Products page (`/products`) with search bar, filter sidebar, and sorting.
    - Product details page (`/products/[id]`) with image, description, specs, stock badge, and Add to Cart button.
- **Done when:**
  - You can search products, filter by category/price, sort results, and open any product's detail page.

---

## Phase 5: Shopping Cart & Cash on Delivery Demo Checkout
- **Goal:** Let logged-in customers add products to their cart and place a demo order.
- **What we'll build:**
  - Backend routes:
    - `GET /api/cart`, `POST /api/cart`, `PATCH /api/cart/:itemId`, `DELETE /api/cart/:itemId`
    - `POST /api/orders` (uses a Prisma transaction to recalculate totals on the backend, check stock, create `Order` + `OrderItem`s, reduce product stock, and clear cart)
  - Frontend pages:
    - Cart page (`/cart`) with quantity `+`/`-`, remove button, and live subtotal/total.
    - Checkout page (`/checkout`) with shipping form, clear **Cash on Delivery (Demo)** label, and order confirmation page.
- **Done when:**
  - Placing an order creates it in the database, clears the cart, and lowers product stock by the ordered quantity.

---

## Phase 6: Customer Order History
- **Goal:** Let customers view what they ordered and track its status.
- **What we'll build:**
  - Backend routes:
    - `GET /api/orders/my-orders`
    - `GET /api/orders/:id` (only allows the owner or an admin to view)
  - Frontend page:
    - Orders page (`/orders`) showing past orders with status badges and expandable/detail item list.
- **Done when:**
  - Logged-in customers can see only their own orders and their current status.

---

## Phase 7: Admin Panel
- **Goal:** Give store admins everything they need to run SmartCart AI.
- **What we'll build:**
  - Backend admin routes (all protected by `requireAuth` + `requireAdmin`):
    - `GET /api/admin/stats` (total products, orders, demo revenue, low-stock count, recent orders)
    - `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id`
    - `PATCH /api/products/:id/stock` (quick inventory updates)
    - `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`
  - Frontend admin pages (under `/admin`):
    - `/admin` — Admin Dashboard
    - `/admin/products` — Add, Edit, Delete Products
    - `/admin/inventory` — Quick stock table & updates
    - `/admin/orders` — View orders & update status
- **Done when:**
  - An admin can add/edit/delete products, update stock levels, and move an order from `PENDING` to `DELIVERED`.

---

## Phase 8: Unique Features
- **Goal:** Add the three standout features that make SmartCart AI special.
- **What we'll build:**
  1. **Low Stock Alerts**
     - Backend query/flag for products where `stock <= lowStockThreshold`.
     - Admin alert banner & badge on `/admin` and `/admin/inventory`.
     - Customer `"Only X left!"` badge on product cards and details.
  2. **Product Comparison**
     - Frontend comparison bar ("Compare (2/3)") and `/compare` page showing 2–3 products side by side (price, stock, specs, best value highlight).
  3. **Smart Budget Shopping**
     - Backend endpoint `POST /api/budget-suggestions` (takes `budget` and optional `categories`, returns the best in-stock bundle under the budget).
     - Frontend page `/budget-shop` with budget input, suggested product bundle, total vs remaining budget meter, and "Add Bundle to Cart" button.
- **Done when:**
  - All three unique features work smoothly with real data from PostgreSQL.

---

## Phase 9: Polish, Security Check, Testing & Deployment
- **Goal:** Make sure everything looks great, is secure, and can be shared online.
- **What we'll do:**
  - Double-check mobile responsiveness and empty/loading/error states.
  - Run through the checklist in `SECURITY.md`.
  - Test all customer & admin flows end-to-end.
  - Add final setup instructions to `README.md`.
  - Optional: Deploy frontend (Vercel), backend (Render/Railway), and connect to Neon PostgreSQL.
- **Done when:**
  - SmartCart AI runs cleanly with zero major bugs and passes the security checklist.

---

## Progress Tracker
- [x] Phase 0: Planning & Documentation
- [x] Phase 1: Project Setup
- [x] Phase 2: Database Schema & Sample Data
- [x] Phase 3: Authentication & User Roles
- [x] Phase 4: Product Browsing, Search & Category Filters
- [x] Phase 5: Shopping Cart & COD Demo Checkout
- [x] Phase 6: Customer Order History
- [x] Phase 7: Admin Panel (Dashboard, Products, Inventory, Orders)
- [x] Phase 8: Unique Features (Smart Budget Shopping, Product Comparison, Low Stock Alerts on storefront & admin)
- [ ] Phase 9: Live Neon E2E Testing, `npm audit`, Production Build & Deployment
