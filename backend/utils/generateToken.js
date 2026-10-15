const jwt = require('jsonwebtoken');

const generateTokenAndSetCookie = (res, customerId) => {
  const token = jwt.sign(
    { id: customerId },
    process.env.JWT_SECRET || 'shopkart_fallback_secret_key',
    { expiresIn: '7d' }
  );

  res.cookie('token', token, {
    httpOnly: true, // Prevents client-side JS from accessing token (XSS protection)
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', // CSRF mitigation while allowing top-level navigation
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
  });

  return token;
};

module.exports = generateTokenAndSetCookie;
