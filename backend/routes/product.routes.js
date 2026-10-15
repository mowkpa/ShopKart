const express = require('express');
const router = express.Router();
const {
  createProduct,
  getProducts,
  getProductById,
} = require('../controllers/product.controller');

// Product routes
router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', createProduct);

module.exports = router;
