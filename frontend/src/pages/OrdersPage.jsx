import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { Package, CheckCircle2, AlertCircle, ShoppingBag, Calendar, MapPin, CreditCard } from 'lucide-react';

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const location = useLocation();
  const flashMessage = location.state?.message;

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/orders');
      if (res.data.success) {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to retrieve order history.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div>
      <div className="catalog-header">
        <h1 className="catalog-title">My Orders</h1>
        <p className="catalog-subtitle">
          Track and review all your purchases and delivery snapshots.
        </p>
      </div>

      {flashMessage && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <CheckCircle2 size={18} />
          <span>{flashMessage}</span>
        </div>
      )}

      {/* State 1: Loading State */}
      {loading && (
        <div className="state-container">
          <div className="spinner"></div>
          <div className="state-title">Loading your orders...</div>
          <div className="state-message">Fetching order records from database.</div>
        </div>
      )}

      {/* State 2: Error State */}
      {!loading && error && (
        <div className="state-container">
          <AlertCircle size={44} color="#dc2626" style={{ marginBottom: '1rem' }} />
          <div className="state-title">Unable to load orders</div>
          <div className="state-message">{error}</div>
          <button onClick={fetchOrders} className="btn btn-primary btn-sm">
            Try Again
          </button>
        </div>
      )}

      {/* State 3: Empty State */}
      {!loading && !error && orders.length === 0 && (
        <div className="state-container">
          <Package size={48} color="#94a3b8" style={{ marginBottom: '1rem' }} />
          <div className="state-title">No orders yet</div>
          <div className="state-message">
            You haven't completed any orders yet. Discover our catalog and find items you love!
          </div>
          <Link to="/products" className="btn btn-primary btn-sm">
            <ShoppingBag size={16} />
            <span>Start Shopping</span>
          </Link>
        </div>
      )}

      {/* Orders List Rendering */}
      {!loading && !error && orders.length > 0 && (
        <div className="orders-list">
          {orders.map((order) => {
            const formattedDate = new Date(
              order.createdAt || Date.now()
            ).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div key={order._id} className="order-history-card">
                {/* Header */}
                <div className="order-card-header">
                  <div className="order-header-left">
                    <span className="order-id-label">ORDER #{order._id}</span>
                    <div className="order-date-tag">
                      <Calendar size={14} />
                      <span>{formattedDate}</span>
                    </div>
                  </div>

                  <div className="order-header-right">
                    <span
                      className={`badge-status ${
                        order.paymentStatus === 'PAID'
                          ? 'badge-paid'
                          : 'badge-pending'
                      }`}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                    <span className="badge-status badge-placed">
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* Items snapshot list */}
                <div className="order-items-grid">
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="order-item-snippet">
                      <img
                        src={
                          item.image ||
                          'https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600&auto=format&fit=crop&q=80'
                        }
                        alt={item.name}
                        className="order-item-thumb"
                      />
                      <div className="order-item-info">
                        <span className="order-item-name">{item.name}</span>
                        <span className="order-item-meta">
                          Qty: {item.quantity} × ₹{item.price?.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="order-item-sub">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer with Shipping Address & Total */}
                <div className="order-card-footer">
                  <div className="order-shipping-summary">
                    <div className="shipping-title">
                      <MapPin size={15} color="#64748b" />
                      <span>Delivery Address</span>
                    </div>
                    <p className="shipping-text">
                      {order.shippingAddress?.fullName},{' '}
                      {order.shippingAddress?.addressLine1},{' '}
                      {order.shippingAddress?.city},{' '}
                      {order.shippingAddress?.state} -{' '}
                      {order.shippingAddress?.pincode}
                    </p>
                    <p className="shipping-phone">
                      Contact: {order.shippingAddress?.phone}
                    </p>
                  </div>

                  <div className="order-total-summary">
                    <span>Total Paid</span>
                    <strong>₹{order.totalAmount?.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
