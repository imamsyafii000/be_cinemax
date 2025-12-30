'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const generateBookingCode = () => {
      return 'TKT' + Date.now() + Math.floor(Math.random() * 1000);
    };

    await queryInterface.bulkInsert('Bookings', [
      {
        userId: 2, // John Doe
        scheduleId: 1,
        seats: JSON.stringify(['A1', 'A2']),
        totalPrice: 90000,
        paymentStatus: 'paid',
        paymentMethod: 'QRIS',
        paymentReference: 'TRIPAY' + Date.now(),
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 2, // John Doe
        scheduleId: 5,
        seats: JSON.stringify(['B3', 'B4', 'B5']),
        totalPrice: 135000,
        paymentStatus: 'paid',
        paymentMethod: 'BCAVA',
        paymentReference: 'TRIPAY' + (Date.now() + 1),
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 3, // Jane Smith
        scheduleId: 2,
        seats: JSON.stringify(['C1', 'C2']),
        totalPrice: 90000,
        paymentStatus: 'paid',
        paymentMethod: 'SHOPEEPAY',
        paymentReference: 'TRIPAY' + (Date.now() + 2),
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 3, // Jane Smith
        scheduleId: 10,
        seats: JSON.stringify(['D5', 'D6']),
        totalPrice: 150000,
        paymentStatus: 'pending',
        paymentMethod: null,
        paymentReference: null,
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 4, // Budi Santoso
        scheduleId: 3,
        seats: JSON.stringify(['E1', 'E2', 'E3', 'E4']),
        totalPrice: 180000,
        paymentStatus: 'paid',
        paymentMethod: 'BRIVA',
        paymentReference: 'TRIPAY' + (Date.now() + 3),
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 5, // Siti Rahayu
        scheduleId: 8,
        seats: JSON.stringify(['F7', 'F8']),
        totalPrice: 90000,
        paymentStatus: 'cancelled',
        paymentMethod: null,
        paymentReference: null,
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        userId: 4, // Budi Santoso  
        scheduleId: 15,
        seats: JSON.stringify(['G1', 'G2']),
        totalPrice: 150000,
        paymentStatus: 'paid',
        paymentMethod: 'QRIS',
        paymentReference: 'TRIPAY' + (Date.now() + 4),
        bookingCode: generateBookingCode(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Bookings', null, {});
  }
};
