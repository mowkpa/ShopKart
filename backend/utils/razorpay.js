const crypto = require('node:crypto');
const Razorpay = require('razorpay');

const { RAZORPAY_KEY_ID: key_id, RAZORPAY_KEY_SECRET: secret } = process.env;
const testing = process.env.NODE_ENV === 'test';

async function createRazorpayOrder(amount, receipt) {
  if (!secret || !key_id) throw new Error('Payment credentials are required');
  if (testing) return { id: 'order_test_' + crypto.randomUUID() };
  const gateway = new Razorpay({ key_id, key_secret: secret });
  return gateway.orders.create({ amount, currency: 'INR', receipt });
}

function verifyRazorpaySignature(orderId, paymentId, signature) {
  if (!secret || !orderId || typeof paymentId !== 'string' || !paymentId ||
      typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac('sha256', secret)
    .update(orderId + '|' + paymentId).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

module.exports = { key_id, createRazorpayOrder, verifyRazorpaySignature };
