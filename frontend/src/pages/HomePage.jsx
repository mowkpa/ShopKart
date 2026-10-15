import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShoppingBag, ArrowRight, UserCheck, ShieldCheck, Heart, ShoppingCart, Package } from 'lucide-react';

const HomePage = () => {
  const { customer } = useAuth();
  const { totalItems } = useCart();

  return (
    <div>
      {/* Hero Welcome Banner */}
      <section className="home-hero">
        <h1>Welcome back, {customer?.fullName || 'Customer'}!</h1>
        <p>
          Your ShopKart account is secured with HttpOnly JWT cookies. Explore our curated
          catalog, manage your saved wishlist, and checkout effortlessly with Razorpay.
        </p>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link
            to="/products"
            className="btn btn-outline"
            style={{ background: '#fff', color: '#1e3a8a' }}
          >
            <span>Browse Products</span>
            <ArrowRight size={18} />
          </Link>
          <Link
            to="/cart"
            className="btn btn-outline"
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              color: '#fff',
              borderColor: 'rgba(255, 255, 255, 0.4)',
            }}
          >
            <ShoppingCart size={18} />
            <span>View Cart ({totalItems})</span>
          </Link>
        </div>
      </section>

      {/* Feature Navigation Cards (Labs 01 - 06) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2.5rem',
        }}
      >
        <Link
          to="/products"
          className="product-card"
          style={{ padding: '1.5rem', textDecoration: 'none' }}
        >
          <ShoppingBag size={28} color="#2563eb" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
            Product Catalog
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Search and filter through our full inventory across multiple categories.
          </p>
        </Link>

        <Link
          to="/wishlist"
          className="product-card"
          style={{ padding: '1.5rem', textDecoration: 'none' }}
        >
          <Heart size={28} color="#ef4444" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
            My Wishlist
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Saved favorite items to review, remove, or transfer directly into cart.
          </p>
        </Link>

        <Link
          to="/cart"
          className="product-card"
          style={{ padding: '1.5rem', textDecoration: 'none' }}
        >
          <ShoppingCart size={28} color="#16a34a" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
            Shopping Cart
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Adjust item quantities, verify stock, and review total order costs.
          </p>
        </Link>

        <Link
          to="/orders"
          className="product-card"
          style={{ padding: '1.5rem', textDecoration: 'none' }}
        >
          <Package size={28} color="#d97706" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
            Order History
          </h3>
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            View completed orders, delivery status, and historical price snapshots.
          </p>
        </Link>
      </div>

      {/* Customer Profile Card */}
      <section className="profile-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <UserCheck size={24} color="#2563eb" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
            Customer Profile & Session
          </h2>
        </div>
        <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
          Authenticated profile verified from <code>GET /customers/me</code> via HttpOnly JWT cookies.
        </p>

        <div className="profile-grid">
          <div className="profile-item">
            <span>Customer Name</span>
            <strong>{customer?.fullName}</strong>
          </div>
          <div className="profile-item">
            <span>Email Address</span>
            <strong>{customer?.email}</strong>
          </div>
          <div className="profile-item">
            <span>Phone Number</span>
            <strong>{customer?.phone}</strong>
          </div>
          <div className="profile-item">
            <span>Security Status</span>
            <strong
              style={{
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <ShieldCheck size={16} /> Verified Active Session
            </strong>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
