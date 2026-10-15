import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { customer } = useAuth();
  const [cart, setCart] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});

  const fetchCart = async () => {
    if (!customer) {
      setCart([]);
      setTotalItems(0);
      setSubtotal(0);
      return;
    }

    try {
      setLoading(true);
      const res = await api.get('/cart');
      if (res.data.success) {
        setCart(res.data.cart || []);
        setTotalItems(res.data.totalItems || 0);
        setSubtotal(res.data.subtotal || 0);
      }
    } catch (err) {
      console.error('Failed to load cart:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [customer]);

  // Add to cart
  const addToCart = async (productId) => {
    setActionLoading((prev) => ({ ...prev, [productId]: true }));
    try {
      const res = await api.post(`/cart/${productId}`);
      if (res.data.success) {
        setCart(res.data.cart || []);
        setTotalItems(res.data.totalItems || 0);
        setSubtotal(res.data.subtotal || 0);
        return { success: true, message: res.data.message };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to add item to cart.';
      return { success: false, message: msg };
    } finally {
      setActionLoading((prev) => ({ ...prev, [productId]: false }));
    }
  };

  // Update item quantity
  const updateQuantity = async (productId, quantity) => {
    setActionLoading((prev) => ({ ...prev, [productId]: true }));
    try {
      const res = await api.patch(`/cart/${productId}`, { quantity });
      if (res.data.success) {
        setCart(res.data.cart || []);
        setTotalItems(res.data.totalItems || 0);
        setSubtotal(res.data.subtotal || 0);
        return { success: true };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update quantity.',
      };
    } finally {
      setActionLoading((prev) => ({ ...prev, [productId]: false }));
    }
  };

  // Remove item from cart
  const removeFromCart = async (productId) => {
    setActionLoading((prev) => ({ ...prev, [productId]: true }));
    try {
      const res = await api.delete(`/cart/${productId}`);
      if (res.data.success) {
        setCart(res.data.cart || []);
        setTotalItems(res.data.totalItems || 0);
        setSubtotal(res.data.subtotal || 0);
        return { success: true };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to remove product from cart.',
      };
    } finally {
      setActionLoading((prev) => ({ ...prev, [productId]: false }));
    }
  };

  // Clear cart locally
  const clearCart = () => {
    setCart([]);
    setTotalItems(0);
    setSubtotal(0);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        totalItems,
        subtotal,
        loading,
        actionLoading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        fetchCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
