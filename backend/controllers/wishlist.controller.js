const mongoose = require('mongoose');
const Customer = require('../models/customer.model');
const Product = require('../models/product.model');

// @desc    Add product to wishlist
// @route   POST /wishlist/:productId
// @access  Protected
const addToWishlist = async (req, res) => {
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

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    // Check if product is already in wishlist
    const isAlreadyWishlisted = (customer.wishlist || []).some(
      (id) => String(id) === String(productId)
    );

    if (isAlreadyWishlisted) {
      return res.status(409).json({
        success: false,
        message: 'Product is already in your wishlist.',
      });
    }

    if (!customer.wishlist) customer.wishlist = [];
    customer.wishlist.push(productId);
    await customer.save();

    return res.status(200).json({
      success: true,
      message: 'Product added to wishlist.',
      wishlistCount: customer.wishlist.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error adding product to wishlist.',
      error: error.message,
    });
  }
};

// @desc    Get current customer's wishlist
// @route   GET /wishlist
// @access  Protected
const getWishlist = async (req, res) => {
  try {
    const customerId = req.customer._id;

    const customer = await Customer.findById(customerId).populate({
      path: 'wishlist',
      select: 'name price category image stock description',
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    const wishlist = customer.wishlist || [];

    return res.status(200).json({
      success: true,
      count: wishlist.length,
      wishlist,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching wishlist.',
      error: error.message,
    });
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /wishlist/:productId
// @access  Protected
const removeFromWishlist = async (req, res) => {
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

    const initialLength = (customer.wishlist || []).length;
    customer.wishlist = (customer.wishlist || []).filter(
      (id) => String(id) !== String(productId)
    );

    if (customer.wishlist.length === initialLength) {
      return res.status(404).json({
        success: false,
        message: 'Product was not found in your wishlist.',
      });
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: 'Product removed from wishlist.',
      wishlistCount: customer.wishlist.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error removing product from wishlist.',
      error: error.message,
    });
  }
};

module.exports = {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
};
