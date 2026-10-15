const bcrypt = require('bcryptjs');
const Customer = require('../models/customer.model');
const generateTokenAndSetCookie = require('../utils/generateToken');

// @desc    Register a new customer (Lab 01 Enhanced)
// @route   POST /customers/register
// @access  Public
const register = async (req, res) => {
  try {
    const { fullName, email, password, phone } = req.body;

    // Enhanced Validation: Required fields
    if (!fullName || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: 'All fields are mandatory: fullName, email, password, and phone.',
      });
    }

    const trimmedName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters.',
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    // Password length validation (min 6 characters per Lab 01 spec)
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 6 characters.',
      });
    }

    // Phone number validation (min 10 digits)
    if (!/^\d{10,}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must contain at least 10 valid digits.',
      });
    }

    // Check if customer already exists
    const existingCustomer = await Customer.findOne({ email: cleanEmail });
    if (existingCustomer) {
      return res.status(400).json({
        success: false,
        message: 'A customer account with this email already exists.',
      });
    }

    // Hash password with bcrypt salt factor 10
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create and save customer in MongoDB
    const customer = await Customer.create({
      fullName: trimmedName,
      email: cleanEmail,
      password: hashedPassword,
      phone: cleanPhone,
    });

    return res.status(201).json({
      success: true,
      message: 'Customer account registered successfully!',
      customer: {
        _id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during registration.',
      error: error.message,
    });
  }
};

// @desc    Authenticate customer & issue token cookie (Lab 01 Enhanced)
// @route   POST /customers/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Find customer in database
    const customer = await Customer.findOne({ email: cleanEmail });
    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Compare entered password with hashed password in database
    const isMatch = await bcrypt.compare(password, customer.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Generate JWT and store in HttpOnly cookie
    generateTokenAndSetCookie(res, customer._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      customer: {
        _id: customer._id,
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during login.',
      error: error.message,
    });
  }
};

// @desc    Get currently logged in customer profile (Protected API)
// @route   GET /customers/me
// @access  Protected
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      customer: req.customer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error fetching customer profile.',
      error: error.message,
    });
  }
};

// @desc    Logout customer / clear cookie
// @route   POST /customers/logout
// @access  Public
const logout = async (req, res) => {
  try {
    res.clearCookie('token', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error during logout.',
      error: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  logout,
};
