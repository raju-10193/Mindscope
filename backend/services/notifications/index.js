/**
 * Notifications Module Index
 *
 * Exports notification service and scheduler for use throughout the app.
 */

const notificationService = require('./notificationService');
const scheduler = require('./scheduler');

module.exports = {
  notificationService,
  scheduler,
  // Convenience exports
  sendNotification: notificationService.sendNotification.bind(notificationService),
  sendCheckInReminder: notificationService.sendCheckInReminder.bind(notificationService),
  sendMealReminder: notificationService.sendMealReminder.bind(notificationService),
  sendEncouragement: notificationService.sendEncouragement.bind(notificationService),
  scheduleNotification: scheduler.scheduleNotification.bind(scheduler),
  scheduleRecurring: scheduler.scheduleRecurring.bind(scheduler),
  getNotificationTypes: notificationService.getNotificationTypes.bind(notificationService),
  getJobTypes: scheduler.getJobTypes.bind(scheduler)
};
