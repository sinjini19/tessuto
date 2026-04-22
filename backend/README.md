# Tessuto Backend API

This backend is structured for a clothing ecommerce platform and includes:

- user auth, roles, profile, and addresses
- product and category management
- search, filters, sorting, pagination
- persistent cart with size/color variants
- order creation with stock validation and stock deduction
- payment order + verification flow (mock scaffold for Razorpay/Stripe)
- coupons, wishlist, reviews, contact/support
- admin APIs for users, orders, inventory, categories, dashboard stats
- security middleware (helmet, CORS, rate limit, validation, JWT)

## Run

1. Copy `.env.example` to `.env`
2. Install dependencies:
   - `npm install`
3. Start API:
   - `npm run dev`

Base URL: `http://localhost:5000/api`