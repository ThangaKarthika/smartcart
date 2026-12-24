# SmartCart AI

**SmartCart AI** is a modern, full-stack e-commerce website built as a beginner-friendly project. Shoppers can browse, search, compare products, get smart budget recommendations, and place **Cash on Delivery (Demo)** orders—while admins manage products, inventory, low-stock alerts, and orders.

> **Project Status:** Planning & Documentation Phase (no application code written yet)

---

## Features

### Customer Features
- Registration and Login (secure `JWT` + `bcrypt`)
- Product Browsing
- Search, Filters, and Sorting
- Product Details Page
- Shopping Cart
- Cash on Delivery (Demo) Checkout
- Order History

### Admin Features
- Admin Dashboard (summary stats & recent orders)
- Add, Edit, and Delete Products
- Inventory Management
- Order Management (view & update statuses)

### Unique Features
- **Smart Budget Shopping** — Suggests the best in-stock products that fit within a customer's budget
- **Product Comparison** — Compare 2–3 products side by side
- **Low Stock Alerts** — Warns admins when stock is running low and notifies shoppers ("Only X left!")

---

## Tech Stack

- **Frontend:** Next.js, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** Neon PostgreSQL
- **ORM:** Prisma ORM
- **Authentication:** JWT & bcrypt

---

## Architecture (Simple View)

```mermaid
flowchart LR
    U[User Browser] --> FE["Frontend\n(Next.js + Tailwind CSS)"]
    FE -- "HTTP API Requests (JSON)" --> BE["Backend API\n(Node.js + Express.js)"]
    BE --> AUTH["Auth & Security\n(JWT + bcrypt)"]
    BE --> ORM["Prisma ORM"]
    ORM --> DB[("Neon PostgreSQL\nCloud Database")]
```

1. **Frontend (`frontend/`)** displays the UI and sends requests to the backend.
2. **Backend (`backend/`)** validates requests, checks login/admin roles, runs business logic (like Smart Budget Shopping), and talks to the database.
3. **Neon PostgreSQL** safely stores all users, products, carts, and orders.

---

## Project Structure

```text
smartcart-ai/
├── frontend/          # Next.js + Tailwind CSS app (to be built in Phase 1)
├── backend/           # Express.js + Prisma API server (to be built in Phase 1)
├── docs/
│   └── PLAN.md        # Step-by-step build plan broken into small phases
├── PRD.md             # Product requirements & feature details
├── RULES.md           # Coding conventions & development rules
├── SECURITY.md        # Security best practices & checklist
└── README.md          # You are here!
```

---

## Project Documentation

Read these in order before writing code:
1. [PRD.md](./PRD.md) — **What** we are building and why
2. [RULES.md](./RULES.md) — **How** we organize and write our code
3. [SECURITY.md](./SECURITY.md) — **How** we keep accounts, APIs, and data safe
4. [docs/PLAN.md](./docs/PLAN.md) — **Step-by-step phases** to build the whole app

---

## Getting Started (Coming in Phase 1)

Once we begin Phase 1, you will:
1. Install dependencies in `backend/` and `frontend/`
2. Set up your free Neon PostgreSQL database and copy `.env.example` → `.env`
3. Run Prisma migrations and seed sample products
4. Start the backend server (`http://localhost:5000`) and frontend app (`http://localhost:3000`)

Detailed commands will be added here as we set up each part.
