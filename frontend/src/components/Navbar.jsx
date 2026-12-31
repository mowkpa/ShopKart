import { demo, resetGuest } from '../api/guest';
import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShoppingBag, Heart, ShoppingCart, Package, User, LogOut } from 'lucide-react';

const Navbar = () => {
  const { customer, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="nav-container">
        {/* Brand Logo */}
        <Link to={customer ? '/home' : '/login'} className="nav-logo">
          <ShoppingBag size={24} color="#2563eb" strokeWidth={2.5} />
          <span>SHOPKART</span>
        </Link>

        {/* Navigation Links */}
        <nav>
          <ul className="nav-links">
            {customer ? (
              <>
                <li>
                  <NavLink
                    to="/home"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                  >
                    Home
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/products"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                  >
                    Products
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/wishlist"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                  >
                    <Heart size={16} />
                    <span>Wishlist</span>
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/cart"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active nav-cart-link' : 'nav-link nav-cart-link'
                    }
                  >
                    <ShoppingCart size={16} />
                    <span>Cart</span>
                    {totalItems > 0 && (
                      <span className="cart-badge-counter">{totalItems}</span>
                    )}
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/orders"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                  >
                    <Package size={16} />
                    <span>Orders</span>
                  </NavLink>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/login"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                  >
                    Login
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    className={({ isActive }) =>
                      isActive ? 'nav-link active' : 'nav-link'
                    }
                  >
                    Register
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>

        {/* User Profile Badge & Logout Button */}
        <div className="nav-user-info">
          {customer ? (
            <>
              <div className="user-badge">
                <User size={16} />
                <span>{customer.fullName}</span>
              </div>
              <button
                onClick={demo ? resetGuest : handleLogout}
                className="btn btn-danger-outline btn-sm"
                title={demo ? "Reset guest demo" : "Log out of ShopKart"}
              >
                <LogOut size={16} />
                <span>{demo ? 'Reset demo' : 'Logout'}</span>
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
