# ShopKart

Browse products, save favorites, update cart quantities and try checkout with Razorpay test credentials. Each order keeps a snapshot of the items purchased. The screenshot shows the home page of a local demo account.

[Live guest demo · simulated checkout](https://shopkart-mowkpa.vercel.app/) · [Local setup](#local-setup) · [Tests](#tests)

React · Express · MongoDB · Razorpay

![ShopKart account home with catalog, wishlist, cart and order shortcuts](docs/shopkart.png)

## Public guest demo

Vercel builds the frontend with `VITE_GUEST_DEMO=true` using the [guest adapter](frontend/src/api/guest.js). It keeps sample carts, favorites and simulated orders in the current tab. No credentials, addresses or card details are collected. Select Reset demo to start over. The architecture and payment checks below describe the full local application.

## Architecture

```mermaid
flowchart LR
  A[React storefront] --> B[Express API]
  B --> C[Cart and wishlist]
  B --> D[Order controller]
  C --> E[(MongoDB)]
  D --> E
  D --> F[Payment utility]
  F --> G[Razorpay Orders API]
```

## Key decisions

- **Order totals.** The [order controller](backend/controllers/order.controller.js) reads current product records and snapshots names, prices and quantities. A cart price can change before checkout.
- **Stock.** Availability is checked when creating an order. Stock is deducted after verification. These separate operations leave a concurrency risk if two customers buy the last item.
- **Payment signatures.** The [payment utility](backend/utils/razorpay.js) computes an HMAC-SHA256 signature for Razorpay orders. The server checks the signature against the stored order ID and uses a conditional update so repeated callbacks cannot apply the same order twice. A signed checkout response is distinct from settlement confirmation.

## Local setup

Use Node.js 20 and a disposable MongoDB instance. In `backend/.env` set `MONGODB_URI=mongodb://127.0.0.1:27017/shopkart_demo`, `CLIENT_URL=http://localhost:5173`, `PORT=5000` and a unique random `JWT_SECRET`. Use at least 32 random characters for the JWT secret. For checkout, set server-only `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from your Razorpay test account. Missing credentials disable checkout.

~~~sh
npm --prefix backend install
npm --prefix frontend install
~~~

**The seed command deletes the product collection.** Confirm the database is disposable before running these commands.

~~~sh
npm --prefix backend run seed
npm --prefix backend start
~~~

In another terminal run `npm --prefix frontend run dev` and open [the storefront](http://localhost:5173). The [Axios client](frontend/src/api/axiosInstance.js) expects the API on localhost port 5000. Register a test account to browse the catalog.

## Tests

For isolated integration tests, start the backend with `NODE_ENV=test`, a disposable MongoDB database, a random JWT secret, a dummy `RAZORPAY_KEY_ID` and a freshly generated local `RAZORPAY_KEY_SECRET`. Use the same test environment for the API and test runner. Run `node backend/test-all-labs.js` from the repository root.

Only test mode simulates creation of a gateway order. The tests compute a real HMAC locally and check rejection of the old mock signature, a mismatched order and a repeated callback. They also exercise authentication, carts, wishlists and order history. Never run these checks with live payment credentials.
