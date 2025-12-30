const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const { Booking, Film, Schedule } = require('../models');
const router = express.Router();

// Tripay configuration
const TRIPAY_API_URL = process.env.TRIPAY_API_URL || 'https://tripay.co.id/api-sandbox';
const TRIPAY_API_KEY = process.env.TRIPAY_API_KEY;
const TRIPAY_PRIVATE_KEY = process.env.TRIPAY_PRIVATE_KEY;
const TRIPAY_MERCHANT_CODE = process.env.TRIPAY_MERCHANT_CODE;

// Get payment channels from Tripay
router.get('/tripay/channels', async (req, res) => {
  try {
    if (!TRIPAY_API_KEY) {
      return res.json({
        success: true,
        channels: [
          { code: 'BRIVA', name: 'BRI Virtual Account', group: 'Virtual Account', type: 'direct', fee_flat: 4250, fee_percent: 0, icon_url: null },
          { code: 'BCAVA', name: 'BCA Virtual Account', group: 'Virtual Account', type: 'direct', fee_flat: 5500, fee_percent: 0, icon_url: null },
          { code: 'MANDIRIVA', name: 'Mandiri Virtual Account', group: 'Virtual Account', type: 'direct', fee_flat: 4250, fee_percent: 0, icon_url: null },
          { code: 'BNIVA', name: 'BNI Virtual Account', group: 'Virtual Account', type: 'direct', fee_flat: 4250, fee_percent: 0, icon_url: null },
          { code: 'QRIS', name: 'QRIS', group: 'E-Wallet', type: 'direct', fee_flat: 750, fee_percent: 0.7, icon_url: null },
          { code: 'QRIS2', name: 'QRIS', group: 'E-Wallet', type: 'direct', fee_flat: 750, fee_percent: 0.7, icon_url: null },
        ]
      });
    }

    const response = await axios.get(`${TRIPAY_API_URL}/merchant/payment-channel`, {
      headers: { 'Authorization': `Bearer ${TRIPAY_API_KEY}` }
    });

    if (response.data.success) {
      const channels = response.data.data.map(ch => ({
        code: ch.code,
        name: ch.name,
        group: ch.group,
        type: ch.type,
        fee_flat: ch.total_fee?.flat || 0,
        fee_percent: parseFloat(ch.total_fee?.percent) || 0,
        icon_url: ch.icon_url,
        min_amount: ch.minimum_amount,
        max_amount: ch.maximum_amount,
      }));

      res.json({ success: true, channels });
    } else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    console.error('Get channels error:', error.message);
    res.json({
      success: true,
      channels: [
        { code: 'BRIVA', name: 'BRI Virtual Account', group: 'Virtual Account', type: 'direct', fee_flat: 4250, fee_percent: 0 },
        { code: 'QRIS', name: 'QRIS', group: 'E-Wallet', type: 'direct', fee_flat: 750, fee_percent: 0.7 },
      ]
    });
  }
});

// Calculate fee
router.get('/tripay/fee', async (req, res) => {
  try {
    const { amount, code } = req.query;
    
    if (!amount) {
      return res.status(400).json({ success: false, message: 'Amount diperlukan' });
    }

    if (!TRIPAY_API_KEY) {
      const fee = code === 'QRIS' ? 750 + Math.ceil(amount * 0.007) : 4250;
      return res.json({ success: true, fee, total: parseInt(amount) + fee });
    }

    const params = { amount };
    if (code) params.code = code;

    const response = await axios.get(`${TRIPAY_API_URL}/merchant/fee-calculator`, {
      headers: { 'Authorization': `Bearer ${TRIPAY_API_KEY}` },
      params
    });

    if (response.data.success && response.data.data.length > 0) {
      const feeData = response.data.data[0];
      const totalFee = feeData.total_fee?.merchant || 0;
      res.json({ 
        success: true, 
        fee: totalFee, 
        total: parseInt(amount) + totalFee,
        channel: feeData.code 
      });
    } else {
      throw new Error('Fee calculation failed');
    }
  } catch (error) {
    console.error('Fee calc error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create Tripay transaction (Closed Payment)
router.post('/tripay/create', async (req, res) => {
  try {
    const { booking_id, amount, method, customer_name, customer_email, customer_phone } = req.body;

    if (!booking_id || !amount || !method) {
      return res.status(400).json({ success: false, message: 'Data tidak lengkap' });
    }

    const booking = await Booking.findByPk(booking_id, {
      include: [
        { model: Schedule, as: 'Schedule', include: [{ model: Film, as: 'Film' }] }
      ]
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
    }

    const merchantRef = booking.bookingCode;
    const expiredTime = Math.floor(Date.now() / 1000) + (24 * 60 * 60); // 24 hours

    // Mock payment if no credentials
    if (!TRIPAY_API_KEY || !TRIPAY_PRIVATE_KEY || !TRIPAY_MERCHANT_CODE) {
      const mockRef = 'DEV' + Date.now();
      await booking.update({
        paymentStatus: 'paid',
        paymentMethod: method,
        paymentReference: mockRef
      });

      return res.json({
        success: true,
        data: {
          reference: mockRef,
          merchant_ref: merchantRef,
          payment_method: method,
          payment_name: method,
          amount: amount,
          fee: 0,
          total_amount: amount,
          pay_code: '8810' + Math.random().toString().substr(2, 12),
          pay_url: null,
          checkout_url: null,
          qr_string: null,
          qr_url: null,
          status: 'PAID',
          expired_time: expiredTime,
          instructions: []
        }
      });
    }

    // Generate signature: merchantCode + merchantRef + amount
    const signature = crypto.createHmac('sha256', TRIPAY_PRIVATE_KEY)
      .update(TRIPAY_MERCHANT_CODE + merchantRef + amount)
      .digest('hex');

    const filmName = booking.Schedule?.Film?.title || 'Movie Ticket';

    const payload = {
      method: method,
      merchant_ref: merchantRef,
      amount: parseInt(amount),
      customer_name: customer_name || 'Customer',
      customer_email: customer_email || 'customer@example.com',
      customer_phone: customer_phone || '081234567890',
      order_items: [
        {
          sku: `TICKET-${booking.id}`,
          name: `Tiket ${filmName}`,
          price: parseInt(amount),
          quantity: 1,
          product_url: '',
          image_url: ''
        }
      ],
      expired_time: expiredTime,
      signature: signature
    };

    console.log(payload);

    console.log('Creating Tripay transaction:', { merchantRef, amount, method });

    const response = await axios.post(`${TRIPAY_API_URL}/transaction/create`, payload, {
      headers: {
        'Authorization': `Bearer ${TRIPAY_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('Tripay response:', response.data);

    if (response.data.success) {
      const tripayData = response.data.data;

      await booking.update({
        paymentMethod: method,
        paymentReference: tripayData.reference,
        paymentStatus: 'pending'
      });

      res.json({
        success: true,
        data: {
          reference: tripayData.reference,
          merchant_ref: tripayData.merchant_ref,
          payment_method: tripayData.payment_method,
          payment_name: tripayData.payment_name,
          amount: tripayData.amount,
          fee: tripayData.fee_merchant + tripayData.fee_customer,
          total_amount: tripayData.amount_received,
          pay_code: tripayData.pay_code,
          pay_url: tripayData.pay_url,
          checkout_url: tripayData.checkout_url,
          qr_string: tripayData.qr_string,
          qr_url: tripayData.qr_url,
          status: tripayData.status,
          expired_time: tripayData.expired_time,
          instructions: tripayData.instructions || []
        }
      });
    } else {
      throw new Error(response.data.message || 'Tripay transaction failed');
    }
  } catch (error) {
    console.log(error);
    console.error('Tripay create error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: error.response?.data?.message || error.message || 'Gagal membuat transaksi'
    });
  }
});

// Get transaction detail
router.get('/tripay/detail/:reference', async (req, res) => {
  try {
    const { reference } = req.params;

    if (!TRIPAY_API_KEY) {
      const booking = await Booking.findOne({ where: { paymentReference: reference } });
      return res.json({
        success: true,
        data: {
          reference,
          status: booking?.paymentStatus?.toUpperCase() || 'UNPAID',
          pay_code: '88100000000000',
        }
      });
    }

    const response = await axios.get(`${TRIPAY_API_URL}/transaction/detail`, {
      headers: { 'Authorization': `Bearer ${TRIPAY_API_KEY}` },
      params: { reference }
    });

    if (response.data.success) {
      const d = response.data.data;
      
      // Update local booking status
      const booking = await Booking.findOne({ where: { paymentReference: reference } });
      if (booking && d.status === 'PAID' && booking.paymentStatus !== 'paid') {
        await booking.update({ paymentStatus: 'paid' });
      }

      res.json({
        success: true,
        data: {
          reference: d.reference,
          merchant_ref: d.merchant_ref,
          payment_method: d.payment_method,
          payment_name: d.payment_name,
          amount: d.amount,
          fee: d.total_fee,
          pay_code: d.pay_code,
          pay_url: d.pay_url,
          checkout_url: d.checkout_url,
          qr_string: d.qr_string,
          qr_url: d.qr_url,
          status: d.status,
          paid_at: d.paid_at,
          expired_time: d.expired_time,
          instructions: d.instructions || []
        }
      });
    } else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    console.error('Get detail error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Check payment status
router.get('/tripay/status', async (req, res) => {
  try {
    const { reference } = req.query;

    if (!reference) {
      return res.status(400).json({ success: false, message: 'Reference diperlukan' });
    }

    const booking = await Booking.findOne({
      where: { paymentReference: reference },
      include: [
        { model: Schedule, as: 'Schedule', include: [{ model: Film, as: 'Film' }] }
      ]
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
    }

    if (!TRIPAY_API_KEY) {
      return res.json({
        success: true,
        status: booking.paymentStatus?.toUpperCase() || 'UNPAID',
        booking: {
          id: booking.id,
          bookingCode: booking.bookingCode,
          status: booking.paymentStatus
        }
      });
    }

    const response = await axios.get(`${TRIPAY_API_URL}/transaction/detail`, {
      headers: { 'Authorization': `Bearer ${TRIPAY_API_KEY}` },
      params: { reference }
    });

    if (response.data.success) {
      const tripayStatus = response.data.data.status;

      if (tripayStatus === 'PAID' && booking.paymentStatus !== 'paid') {
        await booking.update({ paymentStatus: 'paid' });
      } else if (tripayStatus === 'EXPIRED' && booking.paymentStatus !== 'expired') {
        await booking.update({ paymentStatus: 'expired' });
      } else if (tripayStatus === 'FAILED' && booking.paymentStatus !== 'failed') {
        await booking.update({ paymentStatus: 'failed' });
      }

      res.json({
        success: true,
        status: tripayStatus,
        booking: {
          id: booking.id,
          bookingCode: booking.bookingCode,
          status: tripayStatus.toLowerCase()
        }
      });
    } else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    console.error('Check status error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tripay Callback Handler
router.post('/tripay/callback', async (req, res) => {
  try {
    const callbackSignature = req.headers['x-callback-signature'];
    const callbackEvent = req.headers['x-callback-event'];
    const json = JSON.stringify(req.body);

    console.log('Tripay callback received:', { event: callbackEvent, body: req.body });

    // Validate signature
    if (TRIPAY_PRIVATE_KEY) {
      const signature = crypto.createHmac('sha256', TRIPAY_PRIVATE_KEY)
        .update(json)
        .digest('hex');

      if (callbackSignature !== signature) {
        console.error('Invalid callback signature');
        return res.status(400).json({ success: false, message: 'Invalid signature' });
      }
    }

    // Only process payment_status events
    if (callbackEvent !== 'payment_status') {
      return res.json({ success: true, message: 'Event ignored' });
    }

    const { merchant_ref, reference, status } = req.body;

    // Find booking by merchant_ref (bookingCode) or reference
    let booking = await Booking.findOne({ where: { bookingCode: merchant_ref } });
    
    if (!booking) {
      booking = await Booking.findOne({ where: { paymentReference: reference } });
    }

    if (!booking) {
      console.error('Booking not found for callback:', { merchant_ref, reference });
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Update booking status based on payment status
    const statusMap = {
      'PAID': 'paid',
      'EXPIRED': 'expired',
      'FAILED': 'failed',
      'REFUND': 'refunded'
    };

    const newStatus = statusMap[status];
    if (newStatus && booking.paymentStatus !== newStatus) {
      await booking.update({ 
        paymentStatus: newStatus,
        paymentReference: reference
      });
      console.log(`Booking ${booking.bookingCode} updated to ${newStatus}`);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Callback error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get payment instructions
router.get('/tripay/instruction/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const { pay_code, amount } = req.query;

    if (!TRIPAY_API_KEY) {
      return res.json({
        success: true,
        data: [
          {
            title: 'ATM',
            steps: [
              'Masukkan kartu ATM dan PIN',
              'Pilih menu Pembayaran/Transfer',
              `Masukkan kode pembayaran: ${pay_code || '0000000000'}`,
              'Konfirmasi pembayaran'
            ]
          },
          {
            title: 'Mobile Banking',
            steps: [
              'Login ke aplikasi mobile banking',
              'Pilih menu Transfer/Pembayaran',
              `Masukkan kode pembayaran: ${pay_code || '0000000000'}`,
              'Konfirmasi pembayaran'
            ]
          }
        ]
      });
    }

    const params = { code };
    if (pay_code) params.pay_code = pay_code;
    if (amount) params.amount = amount;

    const response = await axios.get(`${TRIPAY_API_URL}/payment/instruction`, {
      headers: { 'Authorization': `Bearer ${TRIPAY_API_KEY}` },
      params
    });

    if (response.data.success) {
      res.json({ success: true, data: response.data.data });
    } else {
      throw new Error(response.data.message);
    }
  } catch (error) {
    console.error('Get instruction error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
