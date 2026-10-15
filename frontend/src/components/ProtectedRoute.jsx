import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { customer, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="state-container" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
        <div className="state-title">Verifying Session...</div>
        <div className="state-message">Connecting securely to ShopKart backend.</div>
      </div>
    );
  }

  if (!customer) {
    // Redirect unauthenticated customer to /login, keeping track of intended path
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;
