const mongoose = require('mongoose');
const Product = require('../models/product.model');

// @desc    Create a new product (Lab 03)
// @route   POST /products
// @access  Public
const createProduct = async (req, res) => {
  try {
    const { name, price, category, image, stock, description } = req.body;

    if (!name || price === undefined || !category || !image || !description) {
      return res.status(400).json({
        success: false,
        message:
          'Please provide all mandatory fields: name, price, category, image, and description.',
      });
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Product price must be a valid number greater than 0.',
      });
    }

    const numStock = stock !== undefined ? Number(stock) : 0;
    if (isNaN(numStock) || numStock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Product stock cannot be negative.',
      });
    }

    const product = await Product.create({
      name: name.trim(),
      price: numPrice,
      category: category.trim(),
      image: image.trim(),
      stock: numStock,
      description: description.trim(),
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error creating product.',
      error: error.message,
    });
  }
};

// @desc    Get all products with search, category filtering & sorting (Lab 03 Enhanced)
// @route   GET /products?search=...&category=...&sort=...
// @access  Public
const getProducts = async (req, res) => {
  try {
    const { search, category, sort } = req.query;
    const filter = {};

    // Category filter
    if (category && category.trim() !== '' && category.toLowerCase() !== 'all' && category.toLowerCase() !== 'all categories') {
      filter.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
    }

    // Keyword search in product name or description
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: { $regex: searchRegex } },
        { description: { $regex: searchRegex } },
      ];
    }

    let products = await Product.find(filter);

    // Apply sorting
    if (Array.isArray(products)) {
      if (sort === 'price-asc') {
        products.sort((a, b) => a.price - b.price);
      } else if (sort === 'price-desc') {
        products.sort((a, b) => b.price - a.price);
      } else {
        // default newest
        products.sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
      }
    }

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching products.',
      error: error.message,
    });
  }
};

// @desc    Get a single product by ID (Lab 03)
// @route   GET /products/:id
// @access  Public
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching product.',
      error: error.message,
    });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
};
