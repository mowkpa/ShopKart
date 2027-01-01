import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useCart } from '../context/CartContext';
import { Heart, ShoppingCart, Eye, Check, AlertCircle } from 'lucide-react';

const ProductCard = ({ product, isWishlistedInitial = false }) => {
  const { addToCart, actionLoading } = useCart();
  const [isWishlisted, setIsWishlisted] = useState(isWishlistedInitial);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const inStock = product.stock > 0;
  const isAddingToCart = actionLoading[product._id];

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    if (wishlistLoading) return;

    setWishlistLoading(true);
    setToastMessage('');

    try {
      if (!isWishlisted) {
        const res = await api.post(`/wishlist/${product._id}`);
        if (res.data.success) {
          setIsWishlisted(true);
          setToastMessage('Added to wishlist!');
        }
      } else {
        const res = await api.delete(`/wishlist/${product._id}`);
        if (res.data.success) {
          setIsWishlisted(false);
          setToastMessage('Removed from wishlist');
        }
      }
    } catch (err) {
      if (err.response?.status === 409) {
        setIsWishlisted(true);
        setToastMessage('Already in wishlist');
      } else {
        setToastMessage(
          err.response?.data?.message || 'Unable to update wishlist. Please try again.'
        );
      }
    } finally {
      setWishlistLoading(false);
      setTimeout(() => setToastMessage(''), 3000);
    }
  };

  const handleAddToCart = async () => {
    const res = await addToCart(product._id);
    if (res.success) {
      setToastMessage('Added to cart!');
    } else {
      setToastMessage(res.message);
    }
    setTimeout(() => setToastMessage(''), 3000);
  };

  return (
    <div className="product-card">
      <div className="product-image-container">
        <img
          src={product.image}
          alt={product.name}
          className="product-image"
          loading="lazy"
          onError={(e) => {
            if (e.target.dataset.fallback) return;
            e.target.dataset.fallback = 'true';
            e.target.src =
              'https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600&auto=format&fit=crop&q=80';
          }}
        />
        <span className="badge-category">{product.category}</span>

        {/* Wishlist Heart Icon Button (Lab 04 Specification) */}
        <button
          type="button"
          onClick={handleWishlistToggle}
          className={`wishlist-heart-btn ${isWishlisted ? 'active' : ''}`}
          disabled={wishlistLoading}
          title={isWishlisted ? 'In your wishlist' : 'Add to wishlist'}
          aria-label="Wishlist toggle"
        >
          <Heart
            size={18}
            fill={isWishlisted ? '#ef4444' : 'none'}
            color={isWishlisted ? '#ef4444' : '#475569'}
          />
        </button>
      </div>

      <div className="product-body">
        <h3 className="product-name">{product.name}</h3>
        <div className="product-price">₹{product.price.toLocaleString('en-IN')}</div>
        <p className="product-description-snippet">{product.description}</p>

        <div className="product-meta">
          <span className={`stock-tag ${inStock ? 'stock-in' : 'stock-out'}`}>
            {inStock ? `In Stock (${product.stock} units)` : 'Out of Stock'}
          </span>
        </div>

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="product-toast">
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Action Buttons: Add to Cart (Lab 05) & View Details (Lab 03) */}
        <div className="product-card-actions">
          <button
            type="button"
            onClick={handleAddToCart}
            className="btn btn-primary btn-sm btn-block"
            disabled={!inStock || isAddingToCart}
          >
            <ShoppingCart size={15} />
            <span>
              {isAddingToCart
                ? 'Adding...'
                : inStock
                ? 'Add to Cart'
                : 'Out of Stock'}
            </span>
          </button>

          <Link
            to={`/products/${product._id}`}
            className="btn btn-outline btn-sm btn-block"
          >
            <Eye size={15} />
            <span>View Details</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
