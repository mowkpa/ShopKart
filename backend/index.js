const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');

dotenv.config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32) {
  throw new Error('Set JWT_SECRET to at least 32 random characters');
}

const customerRoutes = require('./routes/customer.routes');
const productRoutes = require('./routes/product.routes');
const wishlistRoutes = require('./routes/wishlist.routes');
const cartRoutes = require('./routes/cart.routes');
const orderRoutes = require('./routes/order.routes');

const Product = require('./models/product.model');
const { sampleProducts } = require('./seed/seedProducts');

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Core Middlewares
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true, // Crucial for receiving and setting HttpOnly cookies across origins
  })
);

// Health check route
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'ShopKart API server is running smoothly.',
    labs: ['Lab 01', 'Lab 02', 'Lab 03', 'Lab 04', 'Lab 05', 'Lab 06'],
  });
});

// Mount Routes (Labs 01 – 06)
app.use('/customers', customerRoutes);
app.use('/products', productRoutes);
app.use('/wishlist', wishlistRoutes);
app.use('/cart', cartRoutes);
app.use('/orders', orderRoutes);

// 404 Handler for undefined routes
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error occurred.',
    error: err.message,
  });
});

// Connect to Database & Start Server
const startServer = async () => {
  const primaryUri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopkart';

  try {
    await mongoose.connect(primaryUri, { serverSelectionTimeoutMS: 2000 });
    console.log(`[ShopKart DB] Connected to MongoDB`);
  } catch (err) {
    console.warn(`[ShopKart DB] MongoDB server not reachable.`);
    console.log(
      '[ShopKart DB] Running with In-Memory fallback store. Set MONGODB_URI in .env to connect to MongoDB Atlas.'
    );
  }

  // Auto-seed sample products if database / store is currently empty
  try {
    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      await Product.insertMany(sampleProducts);
      console.log(
        `[ShopKart DB] Auto-seeded ${sampleProducts.length} sample products into catalog!`
      );
    }
  } catch (seedErr) {
    console.error('Error auto-seeding products:', seedErr.message);
  }

  app.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 ShopKart Backend running on port ${PORT}`);
    console.log(`🔗 API Base: http://localhost:${PORT}`);
    console.log(`🛒 Full Ecosystem: Auth | Products | Wishlist | Cart | Orders`);
    console.log(`===============================================`);
  });
};

startServer();
