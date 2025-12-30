'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Get dates for the next 7 days
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      dates.push(date.toISOString().split('T')[0]);
    }

    const schedules = [];
    const studios = ['Studio 1', 'Studio 2', 'Studio 3', 'Studio VIP'];
    const times = ['10:00:00', '13:00:00', '16:00:00', '19:00:00', '21:30:00'];
    const prices = {
      'Studio 1': 45000,
      'Studio 2': 45000,
      'Studio 3': 50000,
      'Studio VIP': 75000
    };

    // Create schedules for films 1-6 (now_showing films)
    for (let filmId = 1; filmId <= 6; filmId++) {
      dates.forEach(date => {
        // Each film gets 2-3 studios per day
        const selectedStudios = studios.slice(0, filmId % 2 === 0 ? 3 : 2);
        
        selectedStudios.forEach(studio => {
          // Each studio has 3-4 showtimes
          const selectedTimes = times.slice(0, studio === 'Studio VIP' ? 3 : 4);
          
          selectedTimes.forEach(time => {
            schedules.push({
              filmId: filmId,
              studio: studio,
              date: date,
              time: time,
              price: prices[studio],
              availableSeats: 100,
              createdAt: new Date(),
              updatedAt: new Date()
            });
          });
        });
      });
    }

    await queryInterface.bulkInsert('Schedules', schedules, {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Schedules', null, {});
  }
};
