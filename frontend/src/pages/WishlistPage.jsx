import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import WishlistCard from '../components/WishlistCard';
import { Heart, RefreshCw, ShoppingBag, AlertCircle } from 'lucide-react';

const WishlistPage = () => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  const fetchWishlist = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/wishlist');
      if (res.data.success) {
        setWishlist(res.data.wishlist || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "We couldn't load your wishlist. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  const handleRemove = async (productId) => {
    setRemovingId(productId);
    try {
      const res = await api.delete(`/wishlist/${productId}`);
      if (res.data.success) {
        setWishlist((prev) => prev.filter((p) => p._id !== productId));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove from wishlist.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div>
      <div className="catalog-header">
        <h1 className="catalog-title">My Wishlist</h1>
        <p className="catalog-subtitle">
          {wishlist.length > 0
            ? `${wishlist.length} item${wishlist.length > 1 ? 's' : ''} saved for later`
            : 'Saved items in your personal collection'}
        </p>
      </div>

      {/* State 1: Loading State */}
      {loading && (
        <div className="state-container">
          <div className="spinner"></div>
          <div className="state-title">Loading your wishlist...</div>
          <div className="state-message">
            Fetching your saved items from ShopKart database.
          </div>
        </div>
      )}

      {/* State 2: Error State */}
      {!loading && error && (
        <div className="state-container">
          <AlertCircle size={44} color="#dc2626" style={{ marginBottom: '1rem' }} />
          <div className="state-title">Something went wrong</div>
          <div className="state-message">{error}</div>
          <button onClick={fetchWishlist} className="btn btn-primary btn-sm">
            <RefreshCw size={16} />
            <span>Try Again</span>
          </button>
        </div>
      )}

      {/* State 3: Empty State */}
      {!loading && !error && wishlist.length === 0 && (
        <div className="state-container">
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>❤️</div>
          <div className="state-title">Your wishlist is empty</div>
          <div className="state-message">
            Save products you love and find them here later.
          </div>
          <Link to="/products" className="btn btn-primary btn-sm">
            <ShoppingBag size={16} />
            <span>Browse Products</span>
          </Link>
        </div>
      )}

      {/* Dynamic Grid Rendering */}
      {!loading && !error && wishlist.length > 0 && (
        <div className="products-grid">
          {wishlist.map((product) => (
            <WishlistCard
              key={product._id}
              product={product}
              onRemove={handleRemove}
              removing={removingId === product._id}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;
