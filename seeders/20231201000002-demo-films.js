'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Films', [
      {
        title: 'Avengers: Endgame',
        genre: 'Action, Sci-Fi',
        sinopsis: 'Setelah peristiwa Infinity War, para Avengers yang tersisa harus berkumpul kembali untuk membalikkan tindakan Thanos dan memulihkan keseimbangan alam semesta.',
        poster: 'https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
        duration: 181,
        rating: '13+',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Spider-Man: No Way Home',
        genre: 'Action, Adventure',
        sinopsis: 'Peter Parker meminta bantuan Doctor Strange untuk membuat dunia melupakan identitasnya sebagai Spider-Man, namun mantra tersebut menyebabkan kekacauan multiverse.',
        poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg',
        duration: 148,
        rating: '13+',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'The Batman',
        genre: 'Action, Crime, Drama',
        sinopsis: 'Batman mengungkap korupsi di Gotham City yang terhubung dengan keluarganya sendiri saat ia menghadapi pembunuh berantai yang dikenal sebagai Riddler.',
        poster: 'https://image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg',
        duration: 176,
        rating: '17+',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Dune: Part Two',
        genre: 'Sci-Fi, Adventure',
        sinopsis: 'Paul Atreides bersekutu dengan Chani dan Fremen saat ia berada di jalur balas dendam terhadap para konspirasi yang menghancurkan keluarganya.',
        poster: 'https://image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
        duration: 166,
        rating: '13+',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Oppenheimer',
        genre: 'Biography, Drama, History',
        sinopsis: 'Kisah J. Robert Oppenheimer dan perannya dalam pengembangan bom atom selama Perang Dunia II.',
        poster: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
        duration: 180,
        rating: '17+',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Godzilla x Kong: The New Empire',
        genre: 'Action, Sci-Fi',
        sinopsis: 'Dua titan raksasa, Godzilla dan Kong, harus bersatu menghadapi ancaman kolosal tersembunyi yang mengancam keberadaan mereka dan umat manusia.',
        poster: 'https://image.tmdb.org/t/p/w500/z1p34vh7dEOnLDmyCrlUVLuoDzd.jpg',
        duration: 115,
        rating: '13+',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Deadpool 3',
        genre: 'Action, Comedy',
        sinopsis: 'Deadpool kembali dengan petualangan baru bersama Wolverine dalam film yang penuh aksi dan humor.',
        poster: 'https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
        duration: 127,
        rating: '21+',
        status: 'coming_soon',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Inside Out 2',
        genre: 'Animation, Comedy, Family',
        sinopsis: 'Riley memasuki masa remaja dan mengalami emosi-emosi baru yang membuat kekacauan di Headquarters.',
        poster: 'https://image.tmdb.org/t/p/w500/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg',
        duration: 96,
        rating: 'SU',
        status: 'now_showing',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Films', null, {});
  }
};
