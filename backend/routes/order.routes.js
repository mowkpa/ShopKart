const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  getMyOrders,
  getOrderById,
} = require('../controllers/order.controller');
const { protectCustomer } = require('../middlewares/auth.middleware');

// All Order endpoints are protected
router.use(protectCustomer);

router.post('/create-payment-order', createPaymentOrder);
router.post('/verify-payment', verifyPayment);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);

module.exports = router;
