# Bechedaw.com — Backend API Server (Express + MongoDB)

Modular TypeScript Express 5 REST API powering **Bechedaw.com** — a verified community buy & sell marketplace for pre-owned goods.

- **Live API URL:** `https://bechedaw-api.onrender.com` *(update with your deployed server URL)*

---

## Architecture & Modules (`src/modules/`)

- **`users`**: Profile management, multiple saved delivery addresses, wishlist toggling, and admin user inspection/ban/promotion.
- **`sellerApplications`**: Buyer-to-seller upgrade applications and admin approval/rejection workflow.
- **`categories`**: Category CRUD with deletion protection when listings are attached.
- **`listings`**: Listing creation (pending admin approval), MongoDB search/filter/sort/pagination, view counting, and soft-archiving when orders exist.
- **`orders`**: Order creation using server-side database pricing, status lifecycle (`pending` -> `confirmed` -> `shipped` -> `delivered` / `cancelled` / `refunded`), and enriched order details.
- **`payments`**: Stripe Checkout Session initialization and server-side payment verification with duplicate-payment protection.
- **`reviews`**: Delivered-order-only reviews (1 review per order) and seller trust ratings.
- **`analytics`**: MongoDB aggregation pipelines (`$match`, `$group`, `$lookup`, `$project`, `$sort`) for User, Seller, and Admin dashboards.
- **`ai`**: Bechedaw Assistant powered by `@google/genai` (`gemini-2.5-flash`) grounded in live approved MongoDB listings.

---

## Authentication & Security

- Verifies **BetterAuth JWT** tokens issued by the Next.js frontend using `jose` (`createRemoteJWKSet` + `jwtVerify` against `AUTH_URL/api/auth/jwks`).
- Strict **RBAC** middlewares (`verifyAuth`, `requireRole`, `requireApprovedSeller`) blocking pending/rejected sellers and banned users.

---

## Environment Variables (`server/.env`)

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
AUTH_URL=http://localhost:3000

DATABASE_URL=mongodb+srv://<user>:<password>@cluster.mongodb.net/bechedaw
DB_NAME=bechedaw

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
GEMINI_API_KEY=your-gemini-api-key
```

---

## NPM Packages Used

- `express` (`^5.3.0`), `cors`, `dotenv`
- `mongodb` (`^7.9.1`)
- `jose` (JWKS JWT verification)
- `zod` (Request validation)
- `stripe` (Online payment processing & verification)
- `@google/genai` (Google Gemini AI integration)
- `typescript`, `tsx`

---

## Scripts

```bash
npm install
npm run dev        # Development server with tsx watch
npm run typecheck  # TypeScript check
npm run build      # Compile to dist/
npm start          # Run production build
```
