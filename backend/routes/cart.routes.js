const express = require('express');
const router = express.Router();
const {
  addToCart,
  getCart,
  updateQuantity,
  removeFromCart,
} = require('../controllers/cart.controller');
const { protectCustomer } = require('../middlewares/auth.middleware');

// All Cart endpoints are protected
router.use(protectCustomer);

router.get('/', getCart);
router.post('/:productId', addToCart);
router.patch('/:productId', updateQuantity);
router.delete('/:productId', removeFromCart);

module.exports = router;
