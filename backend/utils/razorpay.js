const axios = require('axios');
const crypto = require('crypto');

function getRazorpayConfig() {
  return {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || ''
  };
}

function assertRazorpayConfig() {
  const config = getRazorpayConfig();

  if (!config.keyId || !config.keySecret) {
    throw new Error('Razorpay keys are missing. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
  }

  return config;
}

function getAuthHeader() {
  const { keyId, keySecret } = assertRazorpayConfig();
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
}

async function createRazorpayOrder(payload) {
  const response = await axios.post('https://api.razorpay.com/v1/orders', payload, {
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json'
    },
    timeout: 15000
  });

  return response.data;
}

async function createRazorpayTransfer(paymentId, payload) {
  const response = await axios.post(`https://api.razorpay.com/v1/payments/${paymentId}/transfers`, payload, {
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json'
    },
    timeout: 15000
  });

  return response.data;
}

async function createRazorpayPaymentLink(payload) {
  const response = await axios.post('https://api.razorpay.com/v1/payment_links', payload, {
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json'
    },
    timeout: 15000
  });

  return response.data;
}

function verifyPaymentSignature({ orderId, paymentId, signature }) {
  const { keySecret } = assertRazorpayConfig();
  const generated = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generated === signature;
}

module.exports = {
  assertRazorpayConfig,
  createRazorpayOrder,
  createRazorpayPaymentLink,
  createRazorpayTransfer,
  getRazorpayConfig,
  verifyPaymentSignature
};
