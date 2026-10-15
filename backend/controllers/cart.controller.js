const mongoose = require('mongoose');
const Customer = require('../models/customer.model');
const Product = require('../models/product.model');

// Helper to populate and calculate cart summary
const getPopulatedCart = async (customerId) => {
  const customer = await Customer.findById(customerId).populate({
    path: 'cart.product',
    select: 'name price category image stock description',
  });

  const cart = (customer?.cart || []).filter((item) => item.product);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return { cart, totalItems, subtotal };
};

// @desc    Add product to cart (or increment quantity)
// @route   POST /cart/:productId
// @access  Protected
const addToCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const customerId = req.customer._id;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    if (product.stock <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Sorry, this product is currently out of stock.',
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    if (!customer.cart) customer.cart = [];

    const existingIndex = customer.cart.findIndex(
      (item) => String(item.product?._id || item.product) === String(productId)
    );

    if (existingIndex > -1) {
      const currentQty = customer.cart[existingIndex].quantity;
      if (currentQty + 1 > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Cannot add more. Available stock is ${product.stock} units.`,
        });
      }
      customer.cart[existingIndex].quantity += 1;
    } else {
      customer.cart.push({
        product: productId,
        quantity: 1,
      });
    }

    await customer.save();

    const summary = await getPopulatedCart(customerId);

    return res.status(200).json({
      success: true,
      message: 'Product added to cart.',
      ...summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error adding to cart.',
      error: error.message,
    });
  }
};

// @desc    Get current user's cart
// @route   GET /cart
// @access  Protected
const getCart = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const summary = await getPopulatedCart(customerId);

    return res.status(200).json({
      success: true,
      ...summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching cart.',
      error: error.message,
    });
  }
};

// @desc    Update quantity for a cart item
// @route   PATCH /cart/:productId
// @access  Protected
const updateQuantity = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;
    const customerId = req.customer._id;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const newQty = parseInt(quantity, 10);
    if (isNaN(newQty) || newQty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be at least 1.',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    if (newQty > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity exceeds available stock (${product.stock} units).`,
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    const itemIndex = (customer.cart || []).findIndex(
      (item) => String(item.product?._id || item.product) === String(productId)
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in your cart.',
      });
    }

    customer.cart[itemIndex].quantity = newQty;
    await customer.save();

    const summary = await getPopulatedCart(customerId);

    return res.status(200).json({
      success: true,
      message: 'Cart quantity updated.',
      ...summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error updating cart quantity.',
      error: error.message,
    });
  }
};

// @desc    Remove product from cart
// @route   DELETE /cart/:productId
// @access  Protected
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const customerId = req.customer._id;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    const initialCount = (customer.cart || []).length;
    customer.cart = (customer.cart || []).filter(
      (item) => String(item.product?._id || item.product) !== String(productId)
    );

    if (customer.cart.length === initialCount) {
      return res.status(404).json({
        success: false,
        message: 'Product was not found in your cart.',
      });
    }

    await customer.save();

    const summary = await getPopulatedCart(customerId);

    return res.status(200).json({
      success: true,
      message: 'Product removed from cart.',
      ...summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error removing item from cart.',
      error: error.message,
    });
  }
};

module.exports = {
  addToCart,
  getCart,
  updateQuantity,
  removeFromCart,
};
