import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useCart } from '../context/CartContext';
import { ArrowLeft, ShoppingCart, Heart, ShieldCheck, Truck, AlertCircle, CheckCircle2 } from 'lucide-react';

const ProductDetailsPage = () => {
  const { id } = useParams();
  const { addToCart, actionLoading } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const fetchProductDetails = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(`/products/${id}`);
      if (response.data.success) {
        setProduct(response.data.product);
      }
    } catch (err) {
      console.error('Error fetching product details:', err);
      setError(
        err.response?.data?.message || 'Product not found or failed to load details.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [id]);

  const handleWishlistToggle = async () => {
    if (wishlistLoading || !product) return;
    setWishlistLoading(true);
    setToastMessage('');

    try {
      if (!isWishlisted) {
        const res = await api.post(`/wishlist/${product._id}`);
        if (res.data.success) {
          setIsWishlisted(true);
          setToastMessage('Added to your wishlist!');
        }
      } else {
        const res = await api.delete(`/wishlist/${product._id}`);
        if (res.data.success) {
          setIsWishlisted(false);
          setToastMessage('Removed from your wishlist.');
        }
      }
    } catch (err) {
      if (err.response?.status === 409) {
        setIsWishlisted(true);
        setToastMessage('Already in your wishlist');
      } else {
        setToastMessage(err.response?.data?.message || 'Wishlist update failed.');
      }
    } finally {
      setWishlistLoading(false);
      setTimeout(() => setToastMessage(''), 3000);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;
    const res = await addToCart(product._id);
    if (res.success) {
      setToastMessage('Added to cart!');
    } else {
      setToastMessage(res.message);
    }
    setTimeout(() => setToastMessage(''), 3000);
  };

  if (loading) {
    return (
      <div className="state-container">
        <div className="spinner"></div>
        <div className="state-title">Loading product details...</div>
        <div className="state-message">Fetching item ID: {id} from ShopKart backend.</div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="state-container">
        <AlertCircle size={44} color="#dc2626" style={{ marginBottom: '1rem' }} />
        <div className="state-title">Unable to find product</div>
        <div className="state-message">{error || 'The requested product does not exist.'}</div>
        <Link to="/products" className="btn btn-primary btn-sm">
          <ArrowLeft size={16} />
          <span>Back to Catalog</span>
        </Link>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const isAdding = actionLoading[product._id];

  return (
    <div>
      <Link
        to="/products"
        className="btn btn-outline btn-sm"
        style={{ marginBottom: '1.5rem' }}
      >
        <ArrowLeft size={16} />
        <span>Back to Products</span>
      </Link>

      {toastMessage && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="details-container">
        {/* Product Image */}
        <div className="details-image-box">
          <img
            src={product.image}
            alt={product.name}
            className="details-image"
            onError={(e) => {
              if (e.target.dataset.fallback) return;
            e.target.dataset.fallback = 'true';
            e.target.src =
                'https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600&auto=format&fit=crop&q=80';
            }}
          />
        </div>

        {/* Product Info */}
        <div className="details-info">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span className="details-category">{product.category}</span>
            <button
              type="button"
              onClick={handleWishlistToggle}
              className={`btn btn-outline btn-sm ${isWishlisted ? 'btn-wishlisted' : ''}`}
              disabled={wishlistLoading}
            >
              <Heart
                size={16}
                fill={isWishlisted ? '#ef4444' : 'none'}
                color={isWishlisted ? '#ef4444' : '#475569'}
              />
              <span>{isWishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
            </button>
          </div>

          <h1 className="details-title">{product.name}</h1>
          <div className="details-price">₹{product.price.toLocaleString('en-IN')}</div>

          <div style={{ marginBottom: '1.25rem' }}>
            <span className={`stock-tag ${inStock ? 'stock-in' : 'stock-out'}`}>
              {inStock
                ? `In Stock (${product.stock} units available)`
                : 'Currently Out of Stock'}
            </span>
          </div>

          <div className="details-divider"></div>

          <div className="details-desc-title">Product Description</div>
          <p className="details-description">{product.description}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b', fontSize: '0.875rem' }}>
              <Truck size={16} color="#2563eb" />
              <span>Free standard express delivery across India</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b', fontSize: '0.875rem' }}>
              <ShieldCheck size={16} color="#16a34a" />
              <span>100% Genuine product guaranteed with brand warranty</span>
            </div>
          </div>

          {/* Action Button: Add to Cart */}
          <div>
            <button
              className="btn btn-primary btn-block"
              disabled={!inStock || isAdding}
              onClick={handleAddToCart}
            >
              <ShoppingCart size={18} />
              <span>
                {isAdding
                  ? 'Adding to Cart...'
                  : inStock
                  ? 'Add to Cart'
                  : 'Out of Stock'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsPage;
