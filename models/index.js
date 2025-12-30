const sequelize = require('../config/database');
const User = require('./User');
const Film = require('./Film');
const Schedule = require('./Schedule');
const Booking = require('./Booking');

// Define associations
User.hasMany(Booking, { foreignKey: 'userId', as: 'bookings' });
Booking.belongsTo(User, { foreignKey: 'userId', as: 'User' });

Film.hasMany(Schedule, { foreignKey: 'filmId', as: 'schedules' });
Schedule.belongsTo(Film, { foreignKey: 'filmId', as: 'Film' });

Schedule.hasMany(Booking, { foreignKey: 'scheduleId', as: 'bookings' });
Booking.belongsTo(Schedule, { foreignKey: 'scheduleId', as: 'Schedule' });

module.exports = {
  sequelize,
  User,
  Film,
  Schedule,
  Booking,
};
