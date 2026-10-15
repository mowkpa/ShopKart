const jwt = require('jsonwebtoken');
const Customer = require('../models/customer.model');

const protectCustomer = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied: No authentication token found. Please login.',
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'shopkart_fallback_secret_key'
    );

    const customer = await Customer.findById(decoded.id).select('-password');
    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.',
      });
    }

    req.customer = customer;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token. Please login again.',
      error: error.message,
    });
  }
};

module.exports = { protectCustomer };
