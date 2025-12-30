const express = require('express');
const { Booking, Schedule, Film, User } = require('../models');
const router = express.Router();

// Helper function to generate booking code
function generateBookingCode() {
  return 'TKT' + Date.now() + Math.floor(Math.random() * 1000);
}

// Get available seats for schedule
router.get('/seats/:scheduleId', async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.scheduleId);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

    // Get all booked seats for this schedule
    const bookings = await Booking.findAll({
      where: { 
        scheduleId: req.params.scheduleId,
        paymentStatus: 'paid'
      }
    });

    const bookedSeats = [];
    bookings.forEach(booking => {
      if (booking.seats && Array.isArray(booking.seats)) {
        bookedSeats.push(...booking.seats);
      }
    });

    // Generate all possible seats (simplified: 10 rows x 10 columns = 100 seats)
    const allSeats = [];
    for (let row = 1; row <= 10; row++) {
      for (let col = 1; col <= 10; col++) {
        allSeats.push(`${String.fromCharCode(64 + row)}${col}`); // A1, A2, ..., J10
      }
    }

    const availableSeats = allSeats.filter(seat => !bookedSeats.includes(seat));

    res.json({
      success: true,
      totalSeats: allSeats.length,
      availableSeats: availableSeats,
      bookedSeats: bookedSeats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Create booking
router.post('/', async (req, res) => {
  try {
    const { user_id, schedule_id, seats } = req.body;

    if (!user_id || !schedule_id || !seats || seats.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Data booking tidak lengkap'
      });
    }

    // Check if schedule exists and is available
    const schedule = await Schedule.findByPk(schedule_id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

    // Check if seats are already booked
    const conflictingBookings = await Booking.findAll({
      where: { 
        scheduleId: schedule_id,
        paymentStatus: 'paid'
      }
    });

    const allBookedSeats = [];
    conflictingBookings.forEach(booking => {
      if (booking.seats && Array.isArray(booking.seats)) {
        allBookedSeats.push(...booking.seats);
      }
    });

    const overlappingSeats = seats.filter(seat => allBookedSeats.includes(seat));
    if (overlappingSeats.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Beberapa kursi sudah dipesan: ' + overlappingSeats.join(', ')
      });
    }

    // Calculate total price
    const totalPrice = schedule.price * seats.length;

    // Create booking
    const booking = await Booking.create({
      userId: user_id,
      scheduleId: schedule_id,
      seats: seats,
      totalPrice: totalPrice,
      bookingCode: generateBookingCode()
    });

    res.status(201).json({
      success: true,
      message: 'Booking berhasil dibuat',
      booking_id: booking.id,
      booking_code: booking.bookingCode,
      total_price: totalPrice
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get user bookings
router.get('/user/:userId', async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      where: { userId: req.params.userId },
      include: [
        { model: Schedule, as: 'Schedule', include: [{ model: Film, as: 'Film' }] },
        { model: User, as: 'User', attributes: ['id', 'name', 'email'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    // Transform to flat structure for Flutter
    const flatBookings = bookings.map(b => ({
      booking_id: b.id,
      booking_code: b.bookingCode,
      film_title: b.Schedule?.Film?.title || '-',
      film_poster: b.Schedule?.Film?.poster || '',
      studio: b.Schedule?.studio || '-',
      date: b.Schedule?.date || '-',
      time: b.Schedule?.time || '-',
      seats: b.seats,
      total_price: b.totalPrice,
      payment_status: b.paymentStatus,
      payment_method: b.paymentMethod,
      created_at: b.createdAt
    }));

    res.json({
      success: true,
      bookings: flatBookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get booking detail
router.get('/:bookingId', async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.bookingId, {
      include: [
        { model: Schedule, as: 'Schedule', include: [{ model: Film, as: 'Film' }] },
        { model: User, as: 'User', attributes: ['id', 'name', 'email'] }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking tidak ditemukan'
      });
    }

    res.json({
      success: true,
      booking: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Cancel booking
router.post('/cancel', async (req, res) => {
  try {
    const { booking_id, user_id } = req.body;

    const booking = await Booking.findOne({
      where: { id: booking_id, userId: user_id }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking tidak ditemukan'
      });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Booking yang sudah dibayar tidak dapat dibatalkan'
      });
    }

    await booking.update({ paymentStatus: 'cancelled' });

    res.json({
      success: true,
      message: 'Booking berhasil dibatalkan'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get purchase proof
router.get('/proof/:bookingId', async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.bookingId, {
      include: [
        { model: Schedule, as: 'Schedule', include: [{ model: Film, as: 'Film' }] },
        { model: User, as: 'User', attributes: ['id', 'name', 'email'] }
      ]
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking tidak ditemukan'
      });
    }

    if (booking.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Booking belum dibayar'
      });
    }

    res.json({
      success: true,
      proof: {
        bookingCode: booking.bookingCode,
        filmTitle: booking.Schedule.Film.title,
        studio: booking.Schedule.studio,
        date: booking.Schedule.date,
        time: booking.Schedule.time,
        seats: booking.seats,
        totalPrice: booking.totalPrice,
        purchaseDate: booking.createdAt,
        customerName: booking.User.name
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
