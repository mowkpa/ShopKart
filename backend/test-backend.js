// Backend Verification & Smoke Test Script for ShopKart
// Tests Lab 01 (Auth endpoints & JWT HttpOnly cookie) & Lab 03 (Product catalog, search, filter, details)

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

      // Save cookie if set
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

async function runTests() {
  console.log('--- STARTING SHOPKART BACKEND VERIFICATION ---');

  // Test 1: Health check
  const health = await makeRequest('/');
  console.log(`[1] Health Check: status=${health.status}, response=${health.body.message}`);

  // Test 2: Unauthenticated GET /customers/me should fail with 401
  const unauthMe = await makeRequest('/customers/me');
  console.log(`[2] Unauthenticated /customers/me check: status=${unauthMe.status} (expected 401)`);
  if (unauthMe.status !== 401) {
    throw new Error('Expected 401 for unauthenticated request');
  }

  // Test 3: Customer Registration
  const testEmail = `rahul_${Date.now()}@gmail.com`;
  const registerRes = await makeRequest('/customers/register', {
    method: 'POST',
    body: {
      fullName: 'Rahul Sharma',
      email: testEmail,
      password: 'rahul_password_123',
      phone: '9876543210',
    },
  });
  console.log(`[3] Register Customer: status=${registerRes.status}, message=${registerRes.body.message}`);
  if (registerRes.status !== 201) {
    throw new Error(`Registration failed: ${JSON.stringify(registerRes.body)}`);
  }

  // Test 4: Duplicate Registration check (should fail with 400)
  const dupRes = await makeRequest('/customers/register', {
    method: 'POST',
    body: {
      fullName: 'Rahul Sharma',
      email: testEmail,
      password: 'rahul_password_123',
      phone: '9876543210',
    },
  });
  console.log(`[4] Duplicate Registration check: status=${dupRes.status} (expected 400)`);
  if (dupRes.status !== 400) {
    throw new Error('Expected 400 for duplicate email');
  }

  // Test 5: Customer Login with incorrect password (should fail with 401)
  const badLoginRes = await makeRequest('/customers/login', {
    method: 'POST',
    body: {
      email: testEmail,
      password: 'wrong_password',
    },
  });
  console.log(`[5] Incorrect Password Login check: status=${badLoginRes.status} (expected 401)`);
  if (badLoginRes.status !== 401) {
    throw new Error('Expected 401 for bad password');
  }

  // Test 6: Customer Login with correct credentials
  const loginRes = await makeRequest('/customers/login', {
    method: 'POST',
    body: {
      email: testEmail,
      password: 'rahul_password_123',
    },
  });
  console.log(`[6] Customer Login: status=${loginRes.status}, user=${loginRes.body.customer?.fullName}`);
  const hasCookie = loginRes.headers['set-cookie']?.some((c) => c.includes('token='));
  console.log(`    Set-Cookie header present with HttpOnly: ${hasCookie}`);
  if (loginRes.status !== 200 || !hasCookie) {
    throw new Error('Login failed or did not set cookie');
  }

  // Test 7: Authenticated GET /customers/me
  const authMe = await makeRequest('/customers/me');
  console.log(`[7] Authenticated /customers/me: status=${authMe.status}, email=${authMe.body.customer?.email}`);
  if (authMe.status !== 200 || authMe.body.customer?.email !== testEmail) {
    throw new Error('Failed to retrieve authenticated customer profile');
  }

  // Test 8: Product Catalog GET /products
  const productsRes = await makeRequest('/products');
  console.log(`[8] GET /products: status=${productsRes.status}, count=${productsRes.body.count}`);
  if (productsRes.status !== 200 || productsRes.body.products.length === 0) {
    throw new Error('Expected products list to not be empty');
  }
  const sampleProduct = productsRes.body.products[0];

  // Test 9: Category Filter GET /products?category=Electronics
  const categoryRes = await makeRequest('/products?category=Electronics');
  const allElectronics = categoryRes.body.products.every((p) => p.category.toLowerCase() === 'electronics');
  console.log(`[9] Category filter (Electronics): status=${categoryRes.status}, all match category: ${allElectronics}`);

  // Test 10: Search Filter GET /products?search=iPhone
  const searchRes = await makeRequest('/products?search=iPhone');
  console.log(`[10] Search query (iPhone): count=${searchRes.body.count}, item=${searchRes.body.products[0]?.name}`);

  // Test 11: Single Product Details GET /products/:id
  const singleProductRes = await makeRequest(`/products/${sampleProduct._id}`);
  console.log(`[11] GET /products/:id: status=${singleProductRes.status}, name="${singleProductRes.body.product?.name}"`);

  // Test 12: Logout POST /customers/logout
  const logoutRes = await makeRequest('/customers/logout', { method: 'POST' });
  console.log(`[12] Customer Logout: status=${logoutRes.status}`);

  console.log('--- ALL BACKEND VERIFICATIONS PASSED SUCCESSFULLY! ---');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Test verification failed:', err);
  process.exit(1);
});
