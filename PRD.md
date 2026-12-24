# Product Requirements Document (PRD) — SmartCart AI

## 1. Overview
**SmartCart AI** is a modern, beginner-friendly e-commerce web application. It lets customers browse, search, compare, and buy products within their budget using a **Cash on Delivery (COD) demo checkout**, while giving store admins an easy dashboard to manage products, inventory, and orders.

> **Goal for Version 1 (V1):** Build a clean, secure, working full-stack store with smart shopping helpers—without overwhelming complexity.

---

## 2. Who Uses SmartCart AI?

| User Role | Description | What They Can Do |
| :--- | :--- | :--- |
| **Guest** | Someone visiting without logging in | Browse products, search, filter, view details, compare products, register, or log in |
| **Customer** | A logged-in shopper | Everything a Guest can do, plus manage cart, use Smart Budget Shopping, place COD demo orders, and view order history |
| **Admin** | The store owner/manager | Manage products (add, edit, delete), manage inventory & low stock alerts, view & update customer orders, and view the dashboard |

---

## 3. Customer Features

1. **Registration and Login**
   - Customers can create a new account with name, email, and password.
   - Customers can log in with email and password and log out anytime.
   - Passwords are securely hashed with `bcrypt` and sessions use `JWT`.

2. **Product Browsing**
   - Home page with featured products and categories.
   - Clean product grid showing image, name, category, price, and stock status (e.g., "In Stock", "Only 3 left", "Out of Stock").

3. **Search and Filters**
   - Search bar to find products by name or keyword.
   - Filters by category, price range (min/max), and availability (in stock).
   - Sorting options (e.g., Price: Low to High, Price: High to Low, Newest).

4. **Product Details**
   - Dedicated page for each product showing larger image, full description, price, category, key specs (for comparison), current stock count, and an "Add to Cart" button.

5. **Shopping Cart**
   - Add products to cart, change quantity, or remove items.
   - Automatically calculates item subtotals and total order price.
   - Prevents adding more items than are currently in stock.

6. **Cash on Delivery (COD) Demo Checkout**
   - Simple checkout form asking for shipping name, address, phone number, and city.
   - Payment method is clearly labeled as **Cash on Delivery (Demo)** — no real card payments.
   - Order summary reviewed before placing the order.
   - Backend double-checks prices and stock before creating the order and reducing stock.

7. **Order History**
   - Customers can see a list of all their past orders with order ID, date, total amount, and status (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
   - Clicking an order shows the items purchased and shipping details.

---

## 4. Admin Features

1. **Admin Dashboard**
   - Quick summary cards: Total Products, Total Orders, Total Revenue (demo), Low Stock Items count, and Recent Orders list.

2. **Add, Edit, and Delete Products**
   - Form to add new products (name, description, price, category, stock quantity, low-stock threshold, image URL, specs).
   - Edit existing product details.
   - Delete (or deactivate) products safely.

3. **Inventory Management**
   - View all products with their current stock levels in a table.
   - Quickly update stock quantities.
   - Easily filter to see out-of-stock or low-stock items.

4. **Order Management**
   - View all customer orders.
   - Filter orders by status.
   - Update an order's status (e.g., from `PENDING` → `PROCESSING` → `SHIPPED` → `DELIVERED` or `CANCELLED`).

---

## 5. Unique Features

1. **Smart Budget Shopping**
   - Customer enters a total budget (for example, `₹5,000` or `$100`) and optionally picks categories they need.
   - SmartCart AI suggests the best combination of in-stock products that fit **within that budget** (maximizing value / staying under the limit).
   - One-click option to add suggested items to the cart.
   - *V1 approach:* Uses a smart, predictable algorithm on the backend (no paid external AI API required to start!).

2. **Product Comparison**
   - Customers can select 2 to 3 products to compare side by side.
   - Clean comparison table showing image, price, category, stock status, rating (if added), and key specifications.
   - Highlights the best price or best value to help customers decide quickly.

3. **Low Stock Alerts**
   - Every product has a `lowStockThreshold` (default: `5`).
   - When `stock <= lowStockThreshold` (and > 0), the system flags it as **Low Stock**.
   - **For Admins:** Highlighted alert banner and badge on the Admin Dashboard and Inventory page so they remember to restock.
   - **For Customers:** Helpful "Only X left!" badge on product cards and detail pages.

---

## 6. Tech Stack

| Layer | Technology | What It Does (Simply) |
| :--- | :--- | :--- |
| **Frontend** | Next.js | Builds the pages customers and admins see in the browser |
| **Styling** | Tailwind CSS | Makes the website look modern, clean, and mobile-friendly |
| **Backend** | Node.js + Express.js | Runs the server API that handles logic, orders, and security |
| **Database** | Neon PostgreSQL | Cloud database that stores users, products, carts, and orders |
| **ORM** | Prisma ORM | Connects Express.js to PostgreSQL using clean, safe code |
| **Auth** | JWT + bcrypt | Keeps logins secure (`bcrypt` hides passwords, `JWT` proves who is logged in) |

---

## 7. High-Level Data Model

```mermaid
erDiagram
    USER ||--o{ CART_ITEM : has
    USER ||--o{ ORDER : places
    CATEGORY ||--o{ PRODUCT : contains
    PRODUCT ||--o{ CART_ITEM : "added to"
    ORDER ||--o{ ORDER_ITEM : includes
    PRODUCT ||--o{ ORDER_ITEM : "ordered as"

    USER {
        string id PK
        string name
        string email
        string passwordHash
        enum role "CUSTOMER | ADMIN"
    }
    CATEGORY {
        string id PK
        string name
        string slug
    }
    PRODUCT {
        string id PK
        string name
        string description
        decimal price
        int stock
        int lowStockThreshold
        string imageUrl
        json specs
        string categoryId FK
    }
    CART_ITEM {
        string id PK
        string userId FK
        string productId FK
        int quantity
    }
    ORDER {
        string id PK
        string userId FK
        decimal totalAmount
        enum status
        string paymentMethod "COD_DEMO"
        string shippingAddress
    }
    ORDER_ITEM {
        string id PK
        string orderId FK
        string productId FK
        int quantity
        decimal unitPrice
    }
```

---

## 8. Out of Scope for Version 1 (Future Ideas)
To keep this project beginner-friendly and finishable, we are **not** building these in V1:
- Real online payments (Stripe, Razorpay, PayPal)
- Live courier/delivery tracking integrations
- Email/SMS notifications (password reset emails, order SMS)
- Product reviews & star ratings
- Multi-vendor marketplace (multiple sellers)
- Paid LLM/AI chat assistant (can be added later once V1 works!)

---

## 9. Success Criteria
SmartCart AI V1 is complete when:
- A new user can register, log in, search/filter products, compare 2–3 items, try Smart Budget Shopping, add items to cart, place a COD demo order, and see it in Order History.
- An admin can log in, view the dashboard, see Low Stock Alerts, add/edit/delete products, adjust stock, and update order statuses.
- Protected admin pages and APIs cannot be accessed by regular customers or guests.
