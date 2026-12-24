# Development Rules — SmartCart AI

These rules keep **SmartCart AI** clean, consistent, and easy for a beginner to understand and maintain.

---

## 1. Golden Rules
1. **Simple beats clever.** Write code that you can still understand two weeks later.
2. **One step at a time.** Finish and test one phase before starting the next.
3. **Never skip security.** Follow `SECURITY.md` from day one—even for demo projects.
4. **Never trust the frontend.** Always re-check prices, stock, and user roles on the backend.
5. **No giant files.** If a file starts doing too many things, split it into smaller, named files.

---

## 2. Folder Structure Rules
Keep the frontend and backend clearly separated:

```text
smartcart-ai/
├── frontend/          # Next.js + Tailwind CSS (what the user sees)
├── backend/           # Node.js + Express.js + Prisma (API & database logic)
├── docs/              # Plans and extra guides
├── PRD.md             # What we are building
├── RULES.md           # How we write code
├── SECURITY.md        # How we keep it safe
└── README.md          # Project overview
```

- **Frontend (`frontend/`)** only handles UI, user clicks, and calling the backend API. It never connects directly to PostgreSQL.
- **Backend (`backend/`)** handles all database access, password hashing, JWT checks, prices, stock updates, and business logic.

---

## 3. Naming Conventions

| Thing | Convention | Example |
| :--- | :--- | :--- |
| Folders | `kebab-case` | `product-card/`, `smart-budget/` |
| React Components | `PascalCase` | `ProductCard.jsx`, `Navbar.jsx` |
| Helper / Logic Files | `camelCase` or `kebab-case` | `authMiddleware.js`, `api.js` |
| Variables & Functions | `camelCase` | `getProducts`, `totalPrice` |
| Constants | `UPPER_SNAKE_CASE` | `LOW_STOCK_THRESHOLD` |
| API Endpoints | Plural nouns, `kebab-case` | `/api/products`, `/api/orders`, `/api/budget-suggestions` |
| Prisma Models | `PascalCase`, singular | `User`, `Product`, `Order` |
| Database Columns | `camelCase` (consistent in Prisma) | `lowStockThreshold`, `createdAt` |

---

## 4. Backend Rules (Node.js + Express + Prisma)
Organize every backend feature in clear layers:

1. **Routes (`routes/`)**: Maps URLs (like `GET /api/products`) to controllers. No database logic here.
2. **Middleware (`middleware/`)**: Checks JWT login (`requireAuth`) and admin role (`requireAdmin`), plus error handling.
3. **Controllers (`controllers/`)**: Reads `req.body` / `req.params`, calls services or Prisma, and sends back JSON responses.
4. **Services (`services/`)**: Reusable business logic (like Smart Budget Shopping algorithm or order total calculation).

**Consistent API Response Format:**
- Success:
  ```json
  { "success": true, "data": { ... } }
  ```
- Error:
  ```json
  { "success": false, "message": "Friendly error message here" }
  ```

**HTTP Status Codes to Use:**
- `200 OK` — Request succeeded
- `201 Created` — Something new was created (user, product, order)
- `400 Bad Request` — Invalid input from user (e.g., missing email, negative price)
- `401 Unauthorized` — Not logged in or invalid/expired token
- `403 Forbidden` — Logged in, but not allowed (e.g., customer trying to access admin route)
- `404 Not Found` — Product/order/resource does not exist
- `409 Conflict` — Duplicate entry (e.g., email already registered)
- `500 Internal Server Error` — Unexpected server error (log details on server, send friendly message to user)

---

## 5. Frontend Rules (Next.js + Tailwind CSS)
- Use **Tailwind CSS** utility classes for styling—avoid random separate CSS files unless truly needed.
- Design **mobile-first**: make sure pages look good on a phone screen first, then on tablet/desktop.
- Build **reusable components** (e.g., `Button`, `ProductCard`, `StockBadge`, `LoadingSpinner`, `EmptyState`).
- Always handle 3 UI states whenever fetching data:
  1. **Loading** (show a spinner or skeleton)
  2. **Error** (show a friendly message, not a blank screen)
  3. **Empty** (e.g., "Your cart is empty" or "No products match your search")
- Keep API calls in one helper folder (`frontend/src/lib/api.js`) instead of scattering raw `fetch` URLs everywhere.

---

## 6. Database & Prisma Rules
- Always change the database through **Prisma schema + migrations**, never by manually editing tables in a dashboard.
- Whenever a model changes, run Prisma migrations so everyone stays in sync.
- Keep a `seed.js` script to populate sample categories, products, and a demo admin/customer account for easy testing.
- Use Prisma transactions when placing an order (creating the order, creating order items, reducing product stock, and clearing the cart should all succeed together or fail together).

---

## 7. Git & Commit Rules
- **Never commit** `.env`, `node_modules/`, build folders, or secret keys.
- Make small commits after each working feature.
- Write clear, short commit messages:
  - Good: `Add product search and category filters`
  - Good: `Implement customer login with JWT`
  - Avoid: `changes`, `fix stuff`, `asdf`

---

## 8. Before Moving to the Next Phase
- [ ] Feature works in the browser without console errors.
- [ ] Invalid inputs show helpful error messages instead of crashing.
- [ ] Protected routes reject unauthenticated or non-admin users.
- [ ] Code is pushed/committed cleanly.
