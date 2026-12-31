const mongoose = require('mongoose');
const Order = require('../models/order.model');
const Customer = require('../models/customer.model');
const Product = require('../models/product.model');
const {
  key_id,
  createRazorpayOrder,
  verifyRazorpaySignature,
} = require('../utils/razorpay');

// @desc    Validate cart, calculate server total, create pending order & Razorpay order
// @route   POST /orders/create-payment-order
// @access  Protected
const createPaymentOrder = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const { shippingAddress } = req.body;

    // Validate shipping address
    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.addressLine1 ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({
        success: false,
        message: 'All shipping address fields are required.',
      });
    }

    if (!/^\d{6}$/.test(String(shippingAddress.pincode).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Pincode must be exactly 6 digits.',
      });
    }

    if (!/^\d{10}$/.test(String(shippingAddress.phone).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be exactly 10 digits.',
      });
    }

    // Load customer cart
    const customer = await Customer.findById(customerId);
    if (!customer || !customer.cart || customer.cart.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Add products before checkout.',
      });
    }

    // Verify latest product details and stock limits
    const orderItemsSnapshot = [];
    let calculatedTotal = 0;

    for (const item of customer.cart) {
      const prodId = item.product?._id || item.product;
      const latestProduct = await Product.findById(prodId);

      if (!latestProduct) {
        return res.status(404).json({
          success: false,
          message: 'One or more products in your cart are no longer available.',
        });
      }

      if (latestProduct.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${latestProduct.name}". Available: ${latestProduct.stock}, in cart: ${item.quantity}.`,
        });
      }

      // Snapshot item details (name, price, image, quantity)
      orderItemsSnapshot.push({
        product: latestProduct._id,
        name: latestProduct.name,
        price: latestProduct.price,
        quantity: item.quantity,
        image: latestProduct.image,
      });

      calculatedTotal += latestProduct.price * item.quantity;
    }

    // Create pending ShopKart order
    const order = await Order.create({
      user: customerId,
      items: orderItemsSnapshot,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        addressLine1: shippingAddress.addressLine1.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        pincode: shippingAddress.pincode.trim(),
      },
      totalAmount: calculatedTotal,
      paymentStatus: 'PENDING',
      status: 'PENDING_PAYMENT',
    });

    // Create Razorpay order (amount in paise = totalAmount * 100)
    const amountInPaise = Math.round(calculatedTotal * 100);
    const rzpOrder = await createRazorpayOrder(
      amountInPaise,
      `receipt_order_${order._id}`
    );

    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    return res.status(201).json({
      success: true,
      orderId: order._id,
      razorpayOrderId: rzpOrder.id,
      amount: amountInPaise,
      currency: 'INR',
      key: key_id,
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error initiating checkout.',
      error: error.message,
    });
  }
};

// @desc    Verify Razorpay payment signature & confirm order
// @route   POST /orders/verify-payment
// @access  Protected
const verifyPayment = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      req.body;

    if (!orderId || !razorpayOrderId || !razorpayPaymentId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required payment verification parameters.',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (String(order.user) !== String(customerId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Order does not belong to you.',
      });
    }

    if (order.razorpayOrderId !== razorpayOrderId ||
        !verifyRazorpaySignature(order.razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }

    // Only one valid callback can claim a pending order and apply its side effects.
    const paid = await Order.findOneAndUpdate(
      { _id: order._id, user: customerId, paymentStatus: 'PENDING', razorpayOrderId },
      { $set: { paymentStatus: 'PAID', status: 'PLACED', razorpayPaymentId } },
      { new: true }
    );
    if (!paid) return res.status(409).json({ success: false, message: 'Order already processed.' });

    // Deduct stock for each purchased item
    for (const item of order.items) {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock = Math.max(0, product.stock - item.quantity);
        await product.save();
      }
    }

    // Clear customer cart only upon confirmed payment
    const customer = await Customer.findById(customerId);
    if (customer) {
      customer.cart = [];
      await customer.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully! Order is placed.',
      order: paid,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error verifying payment.',
      error: error.message,
    });
  }
};

// @desc    Get order history for current customer
// @route   GET /orders
// @access  Protected
const getMyOrders = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const orders = await Order.find({ user: customerId });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving orders.',
      error: error.message,
    });
  }
};

// @desc    Get single order details
// @route   GET /orders/:id
// @access  Protected
const getOrderById = async (req, res) => {
  try {
    const customerId = req.customer._id;
    const { id } = req.params;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (String(order.user) !== String(customerId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this order.',
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving order.',
      error: error.message,
    });
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getMyOrders,
  getOrderById,
};
