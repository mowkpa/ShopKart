# 🛒 ShopKart — Complete Full-Stack E-Commerce Platform (Labs 01 – 06)

ShopKart is a modular full-stack e-commerce web application featuring a **Node.js/Express/MongoDB** backend and a **React (Vite)** single-page frontend.

---

## 📑 Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Project Directory Structure](#project-directory-structure)
3. [Lab-by-Lab Feature Breakdown](#lab-by-lab-feature-breakdown)
   - [Lab 01 — Authentication Backend](#lab-01--authentication-backend)
   - [Lab 02 — Client-Server Authentication Frontend](#lab-02--client-server-authentication-frontend)
   - [Lab 03 — Product Catalog & Discovery](#lab-03--product-catalog--discovery)
   - [Lab 04 — Wishlist System (MongoDB Relationships)](#lab-04--wishlist-system-mongodb-relationships)
   - [Lab 05 — Shopping Cart (State & Server Sync)](#lab-05--shopping-cart-state--server-sync)
   - [Lab 06 — Checkout, Razorpay Payment & Orders](#lab-06--checkout-razorpay-payment--orders)
4. [How to Run the Project](#how-to-run-the-project)
5. [Automated Verification Tests](#automated-verification-tests)
6. [Comprehensive Viva Questions & Answers](#comprehensive-viva-questions--answers)

---

## 1. Architecture Overview

```
                               SHOPKART FULL-STACK ARCHITECTURE
                                              │
    ┌─────────────────────────────────────────┴─────────────────────────────────────────┐
    ▼                                                                                   ▼
FRONTEND (React + Vite)                                                     BACKEND (Node.js + Express)
  • Register & Login Form Validation                                          • Auth Controller (bcrypt + JWT HttpOnly cookie)
  • Protected Route Guards & Session Hydration (`/customers/me`)              • Auth Middleware (`protectCustomer`)
  • Dynamic Product Catalog (`.map()`, Search, Filter, Sort)                  • Product Controller (Search/Filter/Details)
  • Wishlist Management (`/wishlist`, ♡/♥ toggle)                            • Wishlist Controller (Duplicate prevention)
  • Global Shopping Cart (`CartContext`, live Navbar badge)                   • Cart Controller (Stock limits, qty sync)
  • Checkout Flow & Razorpay Test Payment Modal                               • Order Controller (Snapshot & HMAC SHA256)
  • Order History & Status Tracking (`/orders`)                               • Mongoose Models: Customer, Product, Order
    │                                                                                   │
    └──────────────────────────────── HTTP / REST API ──────────────────────────────────┘
                                              │
                                              ▼
                                       MongoDB Database
```

---

## 2. Project Directory Structure

```
SHOPKART/
├── backend/
│   ├── controllers/
│   │   ├── customer.controller.js  # Lab 01: Register, Login, Me, Logout
│   │   ├── product.controller.js   # Lab 03: Catalog, Search, Filter, Sort, Details
│   │   ├── wishlist.controller.js  # Lab 04: Add, Get populated, Remove from wishlist
│   │   ├── cart.controller.js      # Lab 05: Add, Get, Update quantity, Remove from cart
│   │   └── order.controller.js     # Lab 06: Initiate payment order, verify signature, history
│   ├── middlewares/
│   │   └── auth.middleware.js      # JWT cookie verification middleware (protectCustomer)
│   ├── models/
│   │   ├── customer.model.js       # Customer schema (name, email, password, phone, wishlist, cart)
│   │   ├── product.model.js        # Product schema (name, price, category, stock, image, desc)
│   │   └── order.model.js          # Order schema (item snapshots, shippingAddress, paymentStatus)
│   ├── routes/
│   │   ├── customer.routes.js      # /customers endpoints
│   │   ├── product.routes.js       # /products endpoints
│   │   ├── wishlist.routes.js      # /wishlist endpoints
│   │   ├── cart.routes.js          # /cart endpoints
│   │   └── order.routes.js         # /orders endpoints
│   ├── utils/
│   │   ├── generateToken.js        # JWT generation with HttpOnly cookie
│   │   └── razorpay.js             # Razorpay order creation & HMAC SHA256 verification
│   ├── seed/
│   │   └── seedProducts.js         # Auto-populates 10 sample products across multiple categories
│   ├── test-all-labs.js            # Automated test suite covering Labs 01 – 06
│   ├── index.js                    # Express app setup, CORS, MongoDB connection & route mounting
│   ├── package.json
│   └── .env                        # Configuration (PORT, MONGODB_URI, JWT_SECRET, RAZORPAY keys)
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── axiosInstance.js    # Axios with baseURL & withCredentials: true
    │   ├── context/
    │   │   ├── AuthContext.jsx     # Global auth state (session, login, register, logout)
    │   │   └── CartContext.jsx     # Global cart state (items, badge counter, subtotal, actions)
    │   ├── components/
    │   │   ├── Navbar.jsx          # Top navigation with Wishlist, Cart counter badge & Orders
    │   │   ├── ProtectedRoute.jsx  # Route guard redirecting unauthenticated users to /login
    │   │   ├── ProductCard.jsx     # Card with Wishlist toggle (♡/♥) & interactive Add to Cart
    │   │   └── WishlistCard.jsx    # Wishlist card with View Details & Remove buttons
    │   ├── pages/
    │   │   ├── RegisterPage.jsx    # Registration form with live validation
    │   │   ├── LoginPage.jsx       # Login form with error alerts
    │   │   ├── HomePage.jsx        # Protected dashboard with user profile & navigation links
    │   │   ├── ProductsPage.jsx    # Dynamic catalog with search, filters & 3 UI states
    │   │   ├── ProductDetailsPage.jsx # Product detail view (/products/:id)
    │   │   ├── WishlistPage.jsx    # User's saved items (/wishlist) with loading/empty/error states
    │   │   ├── CartPage.jsx        # Shopping cart (/cart) with quantity controls & order summary
    │   │   ├── CheckoutPage.jsx    # Checkout (/checkout) with shipping validation & Razorpay modal
    │   │   └── OrdersPage.jsx      # Order history (/orders) with snapshots & status badges
    │   ├── App.jsx                 # Route definitions & Context providers
    │   ├── index.css               # Clean modern styling
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 3. Lab-by-Lab Feature Breakdown

### Lab 01 — Authentication Backend
- **Customer Schema**: `fullName`, `email` (unique, lowercase), `password` (bcrypt hash), `phone`.
- **Password Hashing**: Passwords hashed with `bcrypt.genSalt(10)` before insertion. Plaintext passwords are never stored.
- **JWT & HttpOnly Cookies**: On login, signed JWT token with `{ id: customer._id }` is issued inside an `HttpOnly`, `SameSite: 'lax'` cookie.
- **Authentication Middleware (`protectCustomer`)**: Verifies token signature with `jwt.verify()`, loads customer (excluding password), and blocks unauthorized requests with `401 Unauthorized`.
- **Endpoints**:
  - `POST /customers/register`
  - `POST /customers/login`
  - `GET /customers/me` (Protected)
  - `POST /customers/logout`

### Lab 02 — Client-Server Authentication Frontend
- **Axios Configuration**: `withCredentials: true` ensures the browser sends the authentication cookie with every cross-origin request.
- **Session Hydration**: On app mount, `AuthContext` calls `GET /customers/me` to automatically verify session validity.
- **Protected Routes**: `<ProtectedRoute>` wrapper guards private routes (`/home`, `/products`, `/wishlist`, `/cart`, `/checkout`, `/orders`).

### Lab 03 — Product Catalog & Discovery
- **Product Schema**: `name`, `price`, `category`, `image`, `stock`, `description`.
- **Dynamic Card Rendering**: Fetched catalog items rendered dynamically using `.map()`.
- **Query Parameters**:
  - `search`: Case-insensitive regex search on product name or description (`/products?search=phone`).
  - `category`: Category filtering (`/products?category=Electronics`).
- **URL Parameters**: Unique product details fetched via `/products/:id` using `useParams()`.
- **Three UI States**:
  1. *Loading*: Animated spinner while fetching.
  2. *Error*: User-friendly failure message with retry button.
  3. *Empty*: "No products found" when query matches 0 items.

### Lab 04 — Wishlist System (MongoDB Relationships)
- **Database Relationship**: Stores product `ObjectId` references inside `customer.wishlist` with `ref: 'Product'`. The Product collection remains the source of truth.
- **Duplicate Prevention**: Adding an already wishlisted product returns `409 Conflict`.
- **Populated Retrieval**: `Customer.findById().populate('wishlist')` resolves complete product details.
- **Frontend Experience**:
  - Interactive Wishlist toggle button on product cards (`♡ Add to Wishlist` / `♥ In Wishlist`).
  - `/wishlist` page with loading, empty ("Your wishlist is empty ❤️"), and error states.

### Lab 05 — Shopping Cart (State & Server Sync)
- **Nested Model**: `cart: [{ product: ObjectId, quantity: Number }]`.
- **Stock Validation**: Quantity increases are checked against `product.stock`. If requested quantity exceeds stock, server rejects with `400 Bad Request`.
- **Global State (`CartContext`)**: Keeps Navbar item count badge and `/cart` page in sync without full-page reloads.
- **Endpoints**:
  - `POST /cart/:productId`: Adds item or increments quantity by 1.
  - `GET /cart`: Returns populated cart with subtotal calculation.
  - `PATCH /cart/:productId`: Updates quantity (validates min 1 and `<= stock`).
  - `DELETE /cart/:productId`: Removes item row.

### Lab 06 — Checkout, Razorpay Payment & Orders
- **Order Model & Snapshots**: Captures immutable snapshots of item details (`name`, `price`, `quantity`, `image`) so future product changes don't distort past receipts.
- **Server-Side Price Calculation**: Server recalculates `totalAmount` directly from the database; frontend total is never trusted.
- **Shipping Address Validation**: Strict validation for required fields, 10-digit phone number, and 6-digit Indian pincode.
- **Razorpay Test Mode Integration**:
  - `POST /orders/create-payment-order`: Creates pending ShopKart order and Razorpay order in paise (`amount * 100`).
  - Frontend opens Razorpay Checkout modal dynamically.
  - `POST /orders/verify-payment`: Verifies cryptographic HMAC SHA256 signature using `crypto.createHmac`.
  - Upon valid signature: marks order as `PAID` and `PLACED`, decrements product inventory, and empties user cart.
- **Order History (`/orders`)**: Displays past purchases, status badges, shipping addresses, and price breakdowns.

---

## 4. How to Run the Project

### Prerequisites
- Node.js (v18+)

### Step 1: Start Backend
```powershell
cd backend
npm run start
```
Backend runs on `http://localhost:5000`.

### Step 2: Start Frontend
```powershell
cd frontend
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 5. Automated Verification Tests

Run the full end-to-end integration test suite covering all 6 labs:

```powershell
cd backend
node test-all-labs.js
```

Sample output:
```
===============================================================
🧪 RUNNING COMPREHENSIVE SHOPKART VERIFICATION (LABS 01 - 06)
===============================================================

▶ [LAB 01 & 02] Testing Authentication & Security...
  ✓ Health check: status=200
  ✓ Unauthenticated /customers/me blocked: status=401 (expected 401)
  ✓ Register Customer: status=201
  ✓ Duplicate email rejection: status=400 (expected 400)
  ✓ Login & HttpOnly cookie: status=200, cookiePresent=true
  ✓ Authenticated /customers/me: status=200, user="Rahul Sharma"

▶ [LAB 03] Testing Product Catalog...
  ✓ Fetch catalog: status=200, count=10
  ✓ Product search query: status=200, results=1
  ✓ Category filter query: status=200, allElectronics=true
  ✓ Single product by ID URL param: status=200, name="iPhone 15"

▶ [LAB 04] Testing Wishlist System (MongoDB Relationships)...
  ✓ Add to wishlist: status=200
  ✓ Duplicate wishlist item check: status=409 (expected 409 Conflict)
  ✓ Get populated wishlist: count=1, firstItem="iPhone 15"
  ✓ Remove from wishlist: status=200

▶ [LAB 05] Testing Shopping Cart (State & Server Sync)...
  ✓ Add to cart: status=200, totalItems=1
  ✓ Increment cart quantity: totalItems=2
  ✓ Update quantity (PATCH): totalItems=3
  ✓ Stock limit validation check: status=400 (expected 400)
  ✓ Get cart: itemsInCart=1, subtotal=₹209997

▶ [LAB 06] Testing Checkout & Orders (Razorpay Test Mode)...
  ✓ Address validation check (bad pincode): status=400 (expected 400)
  ✓ Create payment order: status=201, amountPaise=20999700
  ✓ Verify payment & mark order PLACED: status=200, orderStatus="PLACED"
  ✓ Cart cleared after paid order: itemsRemaining=0 (expected 0)
  ✓ Order history (My Orders): count=1
  ✓ Customer logout: status=200

===============================================================
🎉 ALL TESTS PASSED! LABS 01, 02, 03, 04, 05 & 06 VERIFIED!
===============================================================
```

---

## 6. Comprehensive Viva Questions & Answers

#### Q1: Why do we hash passwords with bcrypt instead of encrypting them?
> **Answer:** Hashing is a **one-way irreversible function**. Even if attackers gain read access to the database, they cannot reverse the hash to reveal plaintext passwords. `bcrypt` adds a computational cost factor (salt rounds) that prevents precomputed dictionary or rainbow-table attacks. Encryption is two-way and requires managing a decryption key, which introduces single-point key compromise risks.

#### Q2: What is an HttpOnly cookie and why is it preferred over localStorage for JWTs?
> **Answer:** `localStorage` is accessible by any JavaScript running in the browser, making tokens vulnerable to Cross-Site Scripting (XSS) attacks. An `HttpOnly` cookie cannot be read or modified by client JavaScript. The browser automatically attaches it to matching HTTP requests, shielding the token from script injection attacks.

#### Q3: What is the purpose of `withCredentials: true` in Axios?
> **Answer:** By default, browsers block cookies and authorization credentials on cross-origin requests (e.g., frontend on `localhost:5173` calling backend on `localhost:5000`). Setting `withCredentials: true` tells Axios to send and accept cookies across origins.

#### Q4: Why do we store only Product references (`ObjectId`) in the Wishlist instead of full product objects?
> **Answer:** To maintain **normalization and a single source of truth**. If product price, stock, or images change, the product collection is updated once. If we duplicated product data inside each user's wishlist, information would become stale or require costly bulk updates across every user document.

#### Q5: What is the difference between URL Parameters and Query Parameters?
> **Answer:**
> - **URL Parameters** (`/products/:id`) identify a single specific resource.
> - **Query Parameters** (`/products?category=Electronics&search=phone`) filter, sort, or paginate collections of resources.

#### Q6: Why must the server recalculate the cart total during checkout instead of trusting the client's `totalAmount`?
> **Answer:** Client-side data can be intercepted and tampered with using developer tools or proxies. A malicious user could send `{ totalAmount: 1 }`. The backend must independently query current prices from the database and recalculate the subtotal to guarantee data integrity.

#### Q7: Why do we snapshot product name and price inside the Order model?
> **Answer:** Orders represent historical financial transactions. If a merchant updates a product's price from ₹2,999 to ₹3,499 next month, past order receipts and invoices must continue displaying the original ₹2,999 price that was actually charged.

#### Q8: How does Razorpay payment signature verification work?
> **Answer:** When payment succeeds in the Razorpay Checkout modal, Razorpay returns `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`. The backend computes:
> `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)`
> If the computed hash matches `razorpay_signature`, the payment is verified as genuine and the order can be marked `PAID`.
