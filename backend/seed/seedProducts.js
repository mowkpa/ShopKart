const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Product = require('../models/product.model');

dotenv.config();

const sampleProducts = [
  {
    name: 'iPhone 15',
    price: 69999,
    category: 'Electronics',
    stock: 15,
    image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&auto=format&fit=crop&q=80',
    description: 'Dynamic Island, 48MP main camera, USB-C, and all-day battery life encased in durable color-infused glass and aluminum design.',
  },
  {
    name: 'Samsung Galaxy S24',
    price: 74999,
    category: 'Electronics',
    stock: 12,
    image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=600&auto=format&fit=crop&q=80',
    description: 'Galaxy AI is here. Epic camera with AI photo assist, vibrant Dynamic AMOLED 2X display, and blazing fast performance.',
  },
  {
    name: 'Apple MacBook Air M2',
    price: 99900,
    category: 'Electronics',
    stock: 8,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&auto=format&fit=crop&q=80',
    description: 'Strikingly thin design with M2 chip, 13.6-inch Liquid Retina display, 8GB unified memory, and up to 18 hours of battery life.',
  },
  {
    name: 'Sony WH-1000XM5 Headphones',
    price: 29990,
    category: 'Electronics',
    stock: 20,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    description: 'Industry-leading noise cancellation with two processors and 8 microphones for unprecedented sound clarity and crystal-clear hands-free calling.',
  },
  {
    name: 'Nike Air Max Running Shoes',
    price: 7995,
    category: 'Fashion',
    stock: 25,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
    description: 'Iconic cushioning and athletic styling designed for both everyday street style and long-distance comfort.',
  },
  {
    name: 'Levi\'s Denim Trucker Jacket',
    price: 4599,
    category: 'Fashion',
    stock: 18,
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600&auto=format&fit=crop&q=80',
    description: 'The original jean jacket since 1967. A blank canvas for self-expression with classic silhouette and standard fit.',
  },
  {
    name: 'Classic Linen Casual Shirt',
    price: 2199,
    category: 'Fashion',
    stock: 30,
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80',
    description: 'Breathable, lightweight 100% pure linen shirt. Perfect for relaxed summer weekends and smart-casual workdays.',
  },
  {
    name: 'Clean Code by Robert C. Martin',
    price: 1499,
    category: 'Books',
    stock: 40,
    image: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777a?w=600&auto=format&fit=crop&q=80',
    description: 'A handbook of agile software craftsmanship. Master the principles, patterns, and practices of writing clean, maintainable code.',
  },
  {
    name: 'Minimalist Nordic LED Desk Lamp',
    price: 2499,
    category: 'Home & Living',
    stock: 14,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80',
    description: 'Modern dimmable eye-caring desk lamp with touch sensor controls and warm ambient light setting.',
  },
  {
    name: 'Ergonomic Mesh Office Chair',
    price: 11499,
    category: 'Home & Living',
    stock: 6,
    image: 'https://images.unsplash.com/photo-1580481077195-c3a82105e3b4?w=600&auto=format&fit=crop&q=80',
    description: 'High-back desk chair with breathable mesh, 3D adjustable armrests, and dynamic lumbar support for all-day focus.',
  },
];

const seedProducts = async () => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopkart';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB for seeding.');

    await Product.deleteMany({});
    console.log('Cleared existing products.');

    const created = await Product.insertMany(sampleProducts);
    console.log(`Successfully seeded ${created.length} products into ShopKart database.`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding products:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  seedProducts();
}

module.exports = { sampleProducts };
