import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShieldCheck, CreditCard, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';

const CheckoutPage = () => {
  const { customer } = useAuth();
  const { cart, subtotal, totalItems, clearCart } = useCart();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: customer?.fullName || '',
    phone: customer?.phone || '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  // Dynamically load Razorpay SDK script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full Name is required.';
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required.';
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      errors.phone = 'Phone number must be exactly 10 digits.';
    }
    if (!formData.addressLine1.trim())
      errors.addressLine1 = 'Street address line is required.';
    if (!formData.city.trim()) errors.city = 'City is required.';
    if (!formData.state.trim()) errors.state = 'State is required.';
    if (!formData.pincode.trim()) {
      errors.pincode = 'Pincode is required.';
    } else if (!/^\d{6}$/.test(formData.pincode.trim())) {
      errors.pincode = 'Pincode must be exactly 6 digits.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (formErrors[e.target.name]) {
      setFormErrors((prev) => ({ ...prev, [e.target.name]: '' }));
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validateForm()) return;
    if (cart.length === 0) {
      setApiError('Your cart is empty. Add products before checking out.');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Create Pending Order & Razorpay Order on server
      const createRes = await api.post('/orders/create-payment-order', {
        shippingAddress: formData,
      });

      if (!createRes.data.success) {
        throw new Error(createRes.data.message || 'Failed to create order.');
      }

      const { orderId, razorpayOrderId, amount, currency, key } =
        createRes.data;

      // 2. Load Razorpay SDK
      const isScriptLoaded = await loadRazorpayScript();

      if (isScriptLoaded && window.Razorpay) {
        // Open standard Razorpay Checkout Modal
        const options = {
          key,
          amount,
          currency,
          name: 'ShopKart India',
          description: `Order #${orderId.substring(orderId.length - 8)}`,
          order_id: razorpayOrderId,
          handler: async (response) => {
            try {
              // 3. Verify Payment Signature on server
              const verifyRes = await api.post('/orders/verify-payment', {
                orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });

              if (verifyRes.data.success) {
                clearCart();
                navigate('/orders', {
                  state: {
                    message:
                      '🎉 Payment successful! Your order has been placed.',
                  },
                });
              }
            } catch (vErr) {
              setApiError(
                vErr.response?.data?.message ||
                  'Payment signature verification failed.'
              );
            }
          },
          prefill: {
            name: formData.fullName,
            email: customer?.email,
            contact: formData.phone,
          },
          theme: {
            color: '#2563eb',
          },
        };

        const razorpayModal = new window.Razorpay(options);
        razorpayModal.on('payment.failed', function (failRes) {
          setApiError(
            `Payment failed: ${failRes.error.description || 'Transaction cancelled.'}`
          );
        });
        razorpayModal.open();
      } else {
        // Test Sandbox Fallback (if browser blocks external checkout script or running offline test)
        const mockVerify = await api.post('/orders/verify-payment', {
          orderId,
          razorpayOrderId,
          razorpayPaymentId: `pay_test_${Date.now()}`,
          razorpaySignature: 'mock_verified_signature_shopkart',
        });

        if (mockVerify.data.success) {
          clearCart();
          navigate('/orders', {
            state: {
              message:
                '🎉 Test payment verified successfully! Your order has been placed.',
            },
          });
        }
      }
    } catch (err) {
      console.error('Checkout error:', err);
      setApiError(
        err.response?.data?.message ||
          err.message ||
          'Server error during checkout.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="state-container">
        <div className="state-title">No items to checkout</div>
        <div className="state-message">Your shopping cart is empty.</div>
        <Link to="/products" className="btn btn-primary btn-sm">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        to="/cart"
        className="btn btn-outline btn-sm"
        style={{ marginBottom: '1.5rem' }}
      >
        <ArrowLeft size={16} />
        <span>Back to Cart</span>
      </Link>

      <div className="catalog-header">
        <h1 className="catalog-title">Checkout & Shipping</h1>
        <p className="catalog-subtitle">
          Provide your delivery details to complete your order with Razorpay test payment.
        </p>
      </div>

      {apiError && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{apiError}</span>
        </div>
      )}

      <div className="checkout-layout">
        {/* Shipping Address Form */}
        <div className="checkout-form-card">
          <h2 className="summary-title" style={{ marginBottom: '1.5rem' }}>
            Shipping Address
          </h2>

          <form onSubmit={handleCheckout}>
            <div className="form-group">
              <label className="form-label" htmlFor="fullName">
                Full Name *
              </label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                className={`form-control ${formErrors.fullName ? 'input-error' : ''}`}
                placeholder="e.g. Rahul Sharma"
                value={formData.fullName}
                onChange={handleInputChange}
              />
              {formErrors.fullName && (
                <span className="field-error-msg">{formErrors.fullName}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="phone">
                Contact Phone (10 digits) *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                className={`form-control ${formErrors.phone ? 'input-error' : ''}`}
                placeholder="e.g. 9876543210"
                value={formData.phone}
                onChange={handleInputChange}
              />
              {formErrors.phone && (
                <span className="field-error-msg">{formErrors.phone}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="addressLine1">
                Street Address / House No. *
              </label>
              <input
                type="text"
                id="addressLine1"
                name="addressLine1"
                className={`form-control ${formErrors.addressLine1 ? 'input-error' : ''}`}
                placeholder="e.g. 22, MG Road, Residency Area"
                value={formData.addressLine1}
                onChange={handleInputChange}
              />
              {formErrors.addressLine1 && (
                <span className="field-error-msg">{formErrors.addressLine1}</span>
              )}
            </div>

            <div className="form-grid-3">
              <div className="form-group">
                <label className="form-label" htmlFor="city">
                  City *
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  className={`form-control ${formErrors.city ? 'input-error' : ''}`}
                  placeholder="e.g. Bengaluru"
                  value={formData.city}
                  onChange={handleInputChange}
                />
                {formErrors.city && (
                  <span className="field-error-msg">{formErrors.city}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="state">
                  State *
                </label>
                <input
                  type="text"
                  id="state"
                  name="state"
                  className={`form-control ${formErrors.state ? 'input-error' : ''}`}
                  placeholder="e.g. Karnataka"
                  value={formData.state}
                  onChange={handleInputChange}
                />
                {formErrors.state && (
                  <span className="field-error-msg">{formErrors.state}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="pincode">
                  Pincode (6 digits) *
                </label>
                <input
                  type="text"
                  id="pincode"
                  name="pincode"
                  className={`form-control ${formErrors.pincode ? 'input-error' : ''}`}
                  placeholder="e.g. 560001"
                  value={formData.pincode}
                  onChange={handleInputChange}
                />
                {formErrors.pincode && (
                  <span className="field-error-msg">{formErrors.pincode}</span>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ marginTop: '1.5rem', padding: '0.85rem' }}
              disabled={submitting}
            >
              <CreditCard size={18} />
              <span>
                {submitting
                  ? 'Initiating Razorpay...'
                  : `Pay ₹${subtotal.toLocaleString('en-IN')} & Place Order`}
              </span>
            </button>
          </form>
        </div>

        {/* Order Items Review */}
        <div className="cart-summary-card">
          <h2 className="summary-title">Order Review ({totalItems} items)</h2>

          <div className="checkout-items-preview">
            {cart.map((item) => {
              const product = item.product;
              if (!product) return null;
              return (
                <div key={product._id} className="checkout-item-row">
                  <span className="checkout-item-name">
                    {product.name} × {item.quantity}
                  </span>
                  <span className="checkout-item-price">
                    ₹{(product.price * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="summary-divider"></div>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
          </div>

          <div className="summary-row">
            <span>Shipping Fee</span>
            <span style={{ color: '#16a34a', fontWeight: 600 }}>FREE</span>
          </div>

          <div className="summary-row summary-total">
            <span>Total Payable</span>
            <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
          </div>

          <div className="summary-guarantees">
            <div className="guarantee-item">
              <ShieldCheck size={16} color="#16a34a" />
              <span>Razorpay Test Sandbox Simulation</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
