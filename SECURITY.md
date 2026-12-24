# Security Guide — SmartCart AI

Even though **SmartCart AI** is a beginner project with a demo checkout, we build it with real-world security habits from the start. Here is how we keep user data and the store safe—explained simply.

---

## 1. Password Security (`bcrypt`)
- **Rule:** Never store plain-text passwords in the database.
- **How we do it:**
  - When a user registers, `bcrypt` scrambles (hashes) their password with a salt (recommended cost factor: `10` or `12`).
  - Only the `passwordHash` is saved in Neon PostgreSQL.
  - When a user logs in, `bcrypt.compare()` checks the typed password against the stored hash.
  - Never send `passwordHash` back in any API response.

---

## 2. Authentication (`JWT`)
- **What it is:** A JSON Web Token (JWT) is like a signed wristband that proves a user is logged in.
- **Rules:**
  - Store the `JWT_SECRET` in `backend/.env` (a long, random secret string—never hardcode it in code).
  - Give tokens a reasonable expiration time (for example, `7d` for a demo or `1d` / `15m` for tighter security).
  - Put only minimal info inside the token payload (e.g., `userId` and `role`). Never put passwords or sensitive data inside a JWT.
  - Verify the token on every protected backend route using `requireAuth` middleware.
- **Beginner tip on storing JWT in the browser:**
  - Best practice is an **`HttpOnly`, `SameSite=Lax` cookie** (plus `Secure` in production HTTPS) so JavaScript in the browser cannot steal it via XSS.
  - Always check CSRF/CORS settings when using cookies.

---

## 3. Role-Based Access Control (Customer vs Admin)
- **Rule:** Hiding an "Admin" button on the frontend is **not** security.
- **How we do it:**
  - Every admin API route (add/edit/delete product, update inventory, view/update all orders, dashboard stats) must check **both**:
    1. `requireAuth` — Is the user logged in?
    2. `requireAdmin` — Does `req.user.role === 'ADMIN'`?
  - Regular customers can only view their **own** cart and their **own** orders (always filter database queries by `req.user.id`).
  - Never allow a user registering through the public `/api/auth/register` endpoint to set their own role to `ADMIN`. Always default new signups to `CUSTOMER` on the backend.

---

## 4. Environment Variables & Secrets
- **Never commit `.env` files to GitHub.**
- Keep secrets in `.env` (ignored by `.gitignore`):
  - `DATABASE_URL` (Neon PostgreSQL connection string)
  - `JWT_SECRET` (long random string)
  - `FRONTEND_URL` (for CORS)
  - `PORT`
- Commit a safe `.env.example` file with placeholder values so you remember which variables are needed:
  ```text
  DATABASE_URL="your-neon-postgresql-url-here"
  JWT_SECRET="replace-with-a-long-random-secret"
  FRONTEND_URL="http://localhost:3000"
  PORT=5000
  ```
- If you ever accidentally push a real secret or database password to GitHub, **rotate (change) it immediately**.

---

## 5. Protecting Against Common Attacks

| Threat | What It Means (Simply) | How SmartCart AI Protects Against It |
| :--- | :--- | :--- |
| **SQL Injection** | Attackers type database code into forms to steal or delete data | **Prisma ORM** uses safe parameterized queries automatically |
| **Price Tampering** | Someone edits the price in browser tools before checking out | Backend **always** looks up real product prices from PostgreSQL and recalculates the total |
| **Stock Race / Overselling** | Two people buy the last item at the same time | Backend checks stock and reduces it inside a **database transaction** |
| **Bad / Malformed Input** | Users send negative prices, huge quantities, or missing fields | Validate all inputs on the backend (e.g., `zod` or explicit checks) before touching the DB |
| **Cross-Origin Abuse (CORS)** | Unknown websites try to call your backend API | Configure `cors` to allow **only** your frontend URL (`FRONTEND_URL`) |
| **Brute-Force Logins** | Bots guess passwords thousands of times per minute | Add basic rate limiting (e.g., `express-rate-limit`) on `/api/auth/*` routes |
| **Missing Security Headers** | Browser lacks helpful built-in protections | Add `helmet` middleware in Express |
| **XSS (Cross-Site Scripting)** | Malicious scripts injected into product text or forms | React/Next.js escapes text by default; avoid `dangerouslySetInnerHTML` |

---

## 6. Safe Error Handling
- Show **friendly messages** to users (e.g., `"Invalid email or password"` instead of `"Email exists, password wrong"`).
- Never send database error details, SQL queries, or stack traces to the frontend in production. Log the full error on the server console only.

---

## 7. Security Checklist Before Going Live
- [ ] `.env` is in `.gitignore` and never committed.
- [ ] All passwords are hashed with `bcrypt`.
- [ ] `JWT_SECRET` is strong and random (not `"secret123"`).
- [ ] Every admin endpoint uses `requireAuth` + `requireAdmin`.
- [ ] Public registration always assigns `role: "CUSTOMER"`.
- [ ] Checkout recalculates totals and verifies stock on the backend.
- [ ] CORS only allows the real frontend URL.
- [ ] `helmet` and login rate limiting are enabled.
- [ ] Production site uses HTTPS (both Next.js frontend and Express backend).
- [ ] Demo admin password is changed from any simple placeholder.
