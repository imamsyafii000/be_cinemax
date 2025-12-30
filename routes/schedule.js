const express = require('express');
const { Schedule, Film } = require('../models');
const router = express.Router();

// Get schedules by film ID
router.get('/film/:filmId', async (req, res) => {
  try {
    const schedules = await Schedule.findAll({
      where: { filmId: req.params.filmId },
      include: [{ model: Film, as: 'Film', attributes: ['id', 'title', 'poster'] }],
      order: [['date', 'ASC'], ['time', 'ASC']]
    });

    res.json({
      success: true,
      schedules: schedules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get schedule by ID
router.get('/:id', async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.id, {
      include: [{ model: Film, as: 'Film', attributes: ['id', 'title', 'poster'] }]
    });

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

    res.json({
      success: true,
      schedule: schedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get schedule by detail
router.get('/by-detail', async (req, res) => {
  try {
    const { film_id, date, time } = req.query;

    if (!film_id || !date || !time) {
      return res.status(400).json({
        success: false,
        message: 'Parameter film_id, date, dan time wajib diisi'
      });
    }

    const schedule = await Schedule.findOne({
      where: { filmId: film_id, date: date, time: time },
      include: [{ model: Film, as: 'Film', attributes: ['id', 'title'] }]
    });

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

    res.json({
      success: true,
      schedule: schedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Add new schedule
router.post('/', async (req, res) => {
  try {
    const { filmId, studio, date, time, price, availableSeats } = req.body;

    if (!filmId || !studio || !date || !time || !price) {
      return res.status(400).json({
        success: false,
        message: 'Field wajib harus diisi'
      });
    }

    const schedule = await Schedule.create({
      filmId,
      studio,
      date,
      time,
      price,
      availableSeats: availableSeats || 50 // Default 50 seats
    });

    res.status(201).json({
      success: true,
      message: 'Jadwal berhasil ditambahkan',
      schedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update schedule
router.put('/:id', async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

    await schedule.update(req.body);

    res.json({
      success: true,
      message: 'Jadwal berhasil diperbarui',
      schedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete schedule
router.delete('/:id', async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Jadwal tidak ditemukan'
      });
    }

    await schedule.destroy();

    res.json({
      success: true,
      message: 'Jadwal berhasil dihapus'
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
