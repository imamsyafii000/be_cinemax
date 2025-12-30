const express = require('express');
const multer = require('multer');
const path = require('path');
const { Film, Schedule } = require('../models');
const router = express.Router();

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// Upload poster
router.post('/upload', upload.single('poster'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      status: 'error',
      message: 'No file uploaded'
    });
  }

  const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  
  res.json({
    status: 'ok',
    url: imageUrl
  });
});

// Get all films
router.get('/', async (req, res) => {
  try {
    const { query } = req.query;
    let films;

    if (query) {
      films = await Film.findAll({
        where: {
          status: 'now_showing',
          [require('sequelize').Op.or]: [
            { title: { [require('sequelize').Op.like]: `%${query}%` } },
            { genre: { [require('sequelize').Op.like]: `%${query}%` } }
          ]
        },
        order: [['createdAt', 'DESC']]
      });
    } else {
      films = await Film.findAll({
        where: { status: 'now_showing' },
        order: [['createdAt', 'DESC']]
      });
    }

    res.json({
      success: true,
      films: films
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get film by ID
router.get('/:id', async (req, res) => {
  try {
    const film = await Film.findByPk(req.params.id);
    if (!film) {
      return res.status(404).json({
        success: false,
        message: 'Film tidak ditemukan'
      });
    }

    res.json({
      success: true,
      film: film
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Add new film
router.post('/', async (req, res) => {
  try {
    const { title, sinopsis, genre, poster, duration, rating, status } = req.body;

    if (!title || !sinopsis || !genre || !poster) {
      return res.status(400).json({
        success: false,
        message: 'Field wajib harus diisi'
      });
    }

    const film = await Film.create({
      title,
      sinopsis,
      genre,
      poster,
      duration: duration || 120,
      rating: rating || 'SU',
      status: status || 'now_showing'
    });

    res.status(201).json({
      success: true,
      message: 'Film berhasil ditambahkan',
      film
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update film
router.put('/:id', async (req, res) => {
  try {
    const film = await Film.findByPk(req.params.id);
    if (!film) {
      return res.status(404).json({
        success: false,
        message: 'Film tidak ditemukan'
      });
    }

    await film.update(req.body);

    res.json({
      success: true,
      message: 'Film berhasil diperbarui',
      film
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete film
router.delete('/:id', async (req, res) => {
  try {
    const film = await Film.findByPk(req.params.id);
    if (!film) {
      return res.status(404).json({
        success: false,
        message: 'Film tidak ditemukan'
      });
    }

    await film.destroy();

    res.json({
      success: true,
      message: 'Film berhasil dihapus'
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
