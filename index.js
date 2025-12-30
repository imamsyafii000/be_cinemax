const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth');
const filmRoutes = require('./routes/film');
const scheduleRoutes = require('./routes/schedule');
const bookingRoutes = require('./routes/booking');
const paymentRoutes = require('./routes/payment');

// Database connection
const sequelize = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/film', filmRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payment', paymentRoutes);

// Alias for seats endpoint (Flutter compatibility)
app.get('/api/seats/:scheduleId', async (req, res) => {
  const { Booking, Schedule } = require('./models');
  try {
    const schedule = await Schedule.findByPk(req.params.scheduleId);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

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

    const allSeats = [];
    for (let row = 1; row <= 10; row++) {
      for (let col = 1; col <= 10; col++) {
        allSeats.push(`${String.fromCharCode(64 + row)}${col}`);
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

// Home route for testing
app.get('/api', (req, res) => {
  res.json({ message: 'Movie Ticketing API is running' });
});

// Root level change-password endpoint (for Flutter app compatibility)
app.post('/change-password', async (req, res) => {
  const { User } = require('./models');
  try {
    const { user_id, old_password, new_password } = req.body;

    if (!user_id || !old_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Semua field wajib diisi'
      });
    }

    const user = await User.findByPk(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    const isMatch = await user.comparePassword(old_password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Password lama salah'
      });
    }

    user.password = new_password;
    await user.save();

    res.json({
      success: true,
      message: 'Password berhasil diubah'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Sync database
sequelize.sync()
  .then(() => {
    console.log('Database synchronized successfully');
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to sync database:', err);
  });
