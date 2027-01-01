import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, ShieldCheck, Truck } from 'lucide-react';

const CartPage = () => {
  const {
    cart,
    totalItems,
    subtotal,
    loading,
    actionLoading,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const navigate = useNavigate();

  if (loading && cart.length === 0) {
    return (
      <div className="state-container">
        <div className="spinner"></div>
        <div className="state-title">Loading your cart...</div>
        <div className="state-message">Checking cart items and prices.</div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="state-container">
        <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🛒</div>
        <div className="state-title">Your cart is empty</div>
        <div className="state-message">
          You haven't added any products to your shopping cart yet.
        </div>
        <Link to="/products" className="btn btn-primary btn-sm">
          <ShoppingBag size={16} />
          <span>Continue Shopping</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="catalog-header">
        <h1 className="catalog-title">Shopping Cart</h1>
        <p className="catalog-subtitle">
          {totalItems} item{totalItems > 1 ? 's' : ''} ready for checkout
        </p>
      </div>

      <div className="cart-layout">
        {/* Cart Items List */}
        <div className="cart-items-container">
          {cart.map((item) => {
            const product = item.product;
            if (!product) return null;
            const isUpdating = actionLoading[product._id];
            const maxStockReached = item.quantity >= product.stock;

            return (
              <div key={product._id} className="cart-item-card">
                <div className="cart-item-image">
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={(e) => {
                      if (e.target.dataset.fallback) return;
            e.target.dataset.fallback = 'true';
            e.target.src =
                        'https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>

                <div className="cart-item-details">
                  <span className="cart-item-category">{product.category}</span>
                  <Link
                    to={`/products/${product._id}`}
                    className="cart-item-title"
                  >
                    {product.name}
                  </Link>
                  <div className="cart-item-unit-price">
                    ₹{product.price?.toLocaleString('en-IN')} each
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="cart-item-qty-section">
                  <div className="qty-controls">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() =>
                        item.quantity > 1
                          ? updateQuantity(product._id, item.quantity - 1)
                          : removeFromCart(product._id)
                      }
                      disabled={isUpdating}
                      title="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="qty-display">{item.quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() =>
                        updateQuantity(product._id, item.quantity + 1)
                      }
                      disabled={isUpdating || maxStockReached}
                      title={
                        maxStockReached
                          ? `Max stock (${product.stock}) reached`
                          : 'Increase quantity'
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  {maxStockReached && (
                    <span className="stock-limit-note">Max available</span>
                  )}
                </div>

                {/* Subtotal & Remove */}
                <div className="cart-item-subtotal-section">
                  <div className="cart-item-total">
                    ₹{(product.price * item.quantity).toLocaleString('en-IN')}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product._id)}
                    className="cart-item-remove-btn"
                    disabled={isUpdating}
                    title="Remove item from cart"
                  >
                    <Trash2 size={16} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary Sidebar */}
        <div className="cart-summary-card">
          <h2 className="summary-title">Order Summary</h2>

          <div className="summary-row">
            <span>Items Subtotal ({totalItems})</span>
            <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
          </div>

          <div className="summary-row">
            <span>Standard Shipping</span>
            <span style={{ color: '#16a34a', fontWeight: 600 }}>FREE</span>
          </div>

          <div className="summary-row">
            <span>GST / Taxes</span>
            <span>Included</span>
          </div>

          <div className="summary-divider"></div>

          <div className="summary-row summary-total">
            <span>Estimated Total</span>
            <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="btn btn-primary btn-block"
            style={{ marginTop: '1.5rem', padding: '0.85rem' }}
          >
            <span>Proceed to Checkout</span>
            <ArrowRight size={18} />
          </button>

          <div className="summary-guarantees">
            <div className="guarantee-item">
              <ShieldCheck size={16} color="#16a34a" />
              <span>Review items before checkout</span>
            </div>
            <div className="guarantee-item">
              <Truck size={16} color="#2563eb" />
              <span>Free Delivery across India</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
