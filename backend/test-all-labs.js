if (process.env.NODE_ENV !== 'test' || !process.env.RAZORPAY_KEY_SECRET) {
  throw new Error('Use NODE_ENV=test with a temporary local signing secret.');
}

// Comprehensive Integration Test Suite for ShopKart (Labs 01 - 06)
const http = require('http');

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}`;

let cookieJar = '';

function makeRequest(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = options.headers || {};

    if (cookieJar) {
      headers['Cookie'] = cookieJar;
    }

    const reqOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';

      const setCookie = res.headers['set-cookie'];
      if (setCookie) {
        cookieJar = setCookie.map((c) => c.split(';')[0]).join('; ');
      }

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const json = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });

    req.on('error', (err) => reject(err));

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
}

async function runComprehensiveTests() {
  console.log('===============================================================');
  console.log('🧪 RUNNING COMPREHENSIVE SHOPKART VERIFICATION (LABS 01 - 06)');
  console.log('===============================================================\n');

  // --- LAB 01 & 02: AUTHENTICATION BACKEND & CLIENT-SERVER SECURITY ---
  console.log('▶ [LAB 01 & 02] Testing Authentication & Security...');

  // 1. Health Check
  const health = await makeRequest('/');
  console.log(`  ✓ Health check: status=${health.status}`);

  // 2. Unauthenticated route protection
  const unauthMe = await makeRequest('/customers/me');
  console.log(`  ✓ Unauthenticated /customers/me blocked: status=${unauthMe.status} (expected 401)`);
  if (unauthMe.status !== 401) throw new Error('Unauthenticated request should return 401');

  // 3. Register Customer
  const testEmail = `rahul_lab_all_${Date.now()}@gmail.com`;
  const regRes = await makeRequest('/customers/register', {
    method: 'POST',
    body: {
      fullName: 'Rahul Sharma',
      email: testEmail,
      password: 'mypassword123',
      phone: '9876543210',
    },
  });
  console.log(`  ✓ Register Customer: status=${regRes.status}, id=${regRes.body.customer?._id}`);
  if (regRes.status !== 201) throw new Error('Registration failed');

  // 4. Duplicate registration check
  const dupRes = await makeRequest('/customers/register', {
    method: 'POST',
    body: {
      fullName: 'Rahul Sharma',
      email: testEmail,
      password: 'mypassword123',
      phone: '9876543210',
    },
  });
  console.log(`  ✓ Duplicate email rejection: status=${dupRes.status} (expected 400)`);
  if (dupRes.status !== 400) throw new Error('Duplicate registration should return 400');

  // 5. Login
  const loginRes = await makeRequest('/customers/login', {
    method: 'POST',
    body: {
      email: testEmail,
      password: 'mypassword123',
    },
  });
  const hasCookie = loginRes.headers['set-cookie']?.some((c) => c.includes('token='));
  console.log(`  ✓ Login & HttpOnly cookie: status=${loginRes.status}, cookiePresent=${hasCookie}`);
  if (loginRes.status !== 200 || !hasCookie) throw new Error('Login failed or missing cookie');

  // 6. Authenticated Profile /customers/me
  const meRes = await makeRequest('/customers/me');
  console.log(`  ✓ Authenticated /customers/me: status=${meRes.status}, user="${meRes.body.customer?.fullName}"`);
  if (meRes.status !== 200) throw new Error('Profile retrieval failed');

  // --- LAB 03: PRODUCT CATALOG, SEARCH & FILTERING ---
  console.log('\n▶ [LAB 03] Testing Product Catalog...');
  const prodRes = await makeRequest('/products');
  console.log(`  ✓ Fetch catalog: status=${prodRes.status}, count=${prodRes.body.count}`);
  if (prodRes.status !== 200 || prodRes.body.products.length === 0) throw new Error('No products found');
  const sampleProduct = prodRes.body.products[0];

  const searchRes = await makeRequest('/products?search=iPhone');
  console.log(`  ✓ Product search query: status=${searchRes.status}, results=${searchRes.body.count}`);

  const filterRes = await makeRequest('/products?category=Electronics');
  console.log(`  ✓ Category filter query: status=${filterRes.status}, allElectronics=${filterRes.body.products.every(p => p.category.toLowerCase() === 'electronics')}`);

  const singleProd = await makeRequest(`/products/${sampleProduct._id}`);
  console.log(`  ✓ Single product by ID URL param: status=${singleProd.status}, name="${singleProd.body.product?.name}"`);

  // --- LAB 04: WISHLIST SYSTEM ---
  console.log('\n▶ [LAB 04] Testing Wishlist System (MongoDB Relationships)...');

  // Add to wishlist
  const addWishRes = await makeRequest(`/wishlist/${sampleProduct._id}`, { method: 'POST' });
  console.log(`  ✓ Add to wishlist: status=${addWishRes.status}, message="${addWishRes.body.message}"`);
  if (addWishRes.status !== 200) throw new Error('Add to wishlist failed');

  // Duplicate rejection (409 Conflict)
  const dupWishRes = await makeRequest(`/wishlist/${sampleProduct._id}`, { method: 'POST' });
  console.log(`  ✓ Duplicate wishlist item check: status=${dupWishRes.status} (expected 409 Conflict)`);
  if (dupWishRes.status !== 409) throw new Error('Expected 409 Conflict for duplicate wishlist item');

  // Get populated wishlist
  const getWishRes = await makeRequest('/wishlist');
  console.log(`  ✓ Get populated wishlist: count=${getWishRes.body.count}, firstItem="${getWishRes.body.wishlist[0]?.name}"`);
  if (getWishRes.body.count !== 1) throw new Error('Wishlist should have 1 item');

  // Remove from wishlist
  const remWishRes = await makeRequest(`/wishlist/${sampleProduct._id}`, { method: 'DELETE' });
  console.log(`  ✓ Remove from wishlist: status=${remWishRes.status}, message="${remWishRes.body.message}"`);
  if (remWishRes.status !== 200) throw new Error('Remove from wishlist failed');

  // --- LAB 05: SHOPPING CART (QUANTITY & STOCK VALIDATION) ---
  console.log('\n▶ [LAB 05] Testing Shopping Cart (State & Server Sync)...');

  // Add to cart
  const addCartRes = await makeRequest(`/cart/${sampleProduct._id}`, { method: 'POST' });
  console.log(`  ✓ Add to cart: status=${addCartRes.status}, totalItems=${addCartRes.body.totalItems}, subtotal=₹${addCartRes.body.subtotal}`);
  if (addCartRes.status !== 200 || addCartRes.body.totalItems !== 1) throw new Error('Add to cart failed');

  // Increment quantity by adding again
  const incCartRes = await makeRequest(`/cart/${sampleProduct._id}`, { method: 'POST' });
  console.log(`  ✓ Increment cart quantity: totalItems=${incCartRes.body.totalItems}`);
  if (incCartRes.body.totalItems !== 2) throw new Error('Cart increment failed');

  // Update quantity via PATCH
  const patchCartRes = await makeRequest(`/cart/${sampleProduct._id}`, {
    method: 'PATCH',
    body: { quantity: 3 },
  });
  console.log(`  ✓ Update quantity (PATCH): totalItems=${patchCartRes.body.totalItems}`);

  // Stock limit rejection check (e.g. quantity 99999)
  const stockExceedRes = await makeRequest(`/cart/${sampleProduct._id}`, {
    method: 'PATCH',
    body: { quantity: 99999 },
  });
  console.log(`  ✓ Stock limit validation check: status=${stockExceedRes.status} (expected 400)`);
  if (stockExceedRes.status !== 400) throw new Error('Expected 400 when exceeding product stock');

  // Get cart
  const getCartRes = await makeRequest('/cart');
  console.log(`  ✓ Get cart: itemsInCart=${getCartRes.body.cart.length}, subtotal=₹${getCartRes.body.subtotal}`);

  // --- LAB 06: CHECKOUT & ORDERS (RAZORPAY INTEGRATION & SIGNATURE VERIFICATION) ---
  console.log('\n▶ [LAB 06] Testing Checkout & Orders (Razorpay Test Mode)...');

  // 1. Invalid Shipping Address validation test (pincode not 6 digits)
  const badOrderRes = await makeRequest('/orders/create-payment-order', {
    method: 'POST',
    body: {
      shippingAddress: {
        fullName: 'Rahul Sharma',
        phone: '9876543210',
        addressLine1: '22 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '123', // invalid
      },
    },
  });
  console.log(`  ✓ Address validation check (bad pincode): status=${badOrderRes.status} (expected 400)`);
  if (badOrderRes.status !== 400) throw new Error('Expected 400 for invalid pincode');

  // 2. Valid Order Initiation
  const validOrderRes = await makeRequest('/orders/create-payment-order', {
    method: 'POST',
    body: {
      shippingAddress: {
        fullName: 'Rahul Sharma',
        phone: '9876543210',
        addressLine1: '22 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
      },
    },
  });
  console.log(`  ✓ Create payment order: status=${validOrderRes.status}, orderId=${validOrderRes.body.orderId}, razorpayOrderId=${validOrderRes.body.razorpayOrderId}, amountPaise=${validOrderRes.body.amount}`);
  if (validOrderRes.status !== 201) throw new Error('Failed to create order');
  const { orderId, razorpayOrderId } = validOrderRes.body;

  // 3. Payment Verification with test signature
  const crypto = require('node:crypto');
  const razorpayPaymentId = 'pay_test_' + Date.now();
  const sign = id => crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(id + '|' + razorpayPaymentId).digest('hex');
  const verify = (id, signature) => makeRequest('/orders/verify-payment', {
    method: 'POST',
    body: { orderId, razorpayOrderId: id, razorpayPaymentId, razorpaySignature: signature },
  });
  const assert = require('node:assert/strict');
  assert.equal((await verify(razorpayOrderId, 'mock_verified_signature_shopkart')).status, 400);
  assert.equal((await verify('another_order', sign('another_order'))).status, 400);
  const verifyRes = await verify(razorpayOrderId, sign(razorpayOrderId));
  assert.equal((await verify(razorpayOrderId, sign(razorpayOrderId))).status, 409);
  console.log(`  ✓ Verify payment & mark order PLACED: status=${verifyRes.status}, orderStatus="${verifyRes.body.order?.status}", paymentStatus="${verifyRes.body.order?.paymentStatus}"`);
  if (verifyRes.status !== 200 || verifyRes.body.order?.status !== 'PLACED') throw new Error('Payment verification failed');

  // 4. Cart Clearance Verification (Cart should be empty after verified payment)
  const postOrderCart = await makeRequest('/cart');
  console.log(`  ✓ Cart cleared after paid order: itemsRemaining=${postOrderCart.body.cart.length} (expected 0)`);
  if (postOrderCart.body.cart.length !== 0) throw new Error('Cart was not cleared after payment');

  // 5. Order History
  const historyRes = await makeRequest('/orders');
  console.log(`  ✓ Order history (My Orders): count=${historyRes.body.count}, latestTotal=₹${historyRes.body.orders[0]?.totalAmount}`);
  if (historyRes.body.count === 0) throw new Error('Order history is empty');

  // 6. Logout
  const logoutRes = await makeRequest('/customers/logout', { method: 'POST' });
  console.log(`  ✓ Customer logout: status=${logoutRes.status}`);

  console.log('\n===============================================================');
  console.log('🎉 ALL TESTS PASSED! LABS 01, 02, 03, 04, 05 & 06 VERIFIED!');
  console.log('===============================================================\n');
  process.exit(0);
}

runComprehensiveTests().catch((err) => {
  console.error('\n❌ TEST RUN FAILED:', err);
  process.exit(1);
});
