/**
 * Notification Routes
 *
 * API endpoints for managing push notifications:
 * - Subscribe/unsubscribe to web push
 * - Update notification preferences
 * - View scheduled notifications
 * - Send test notifications
 */

const express = require('express');
const router = express.Router();
const { notificationService, scheduler } = require('../services/notifications');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

/**
 * GET /api/notifications/vapid-key
 * Get the VAPID public key for web push subscription
 */
router.get('/vapid-key', (req, res) => {
  const publicKey = notificationService.getVapidPublicKey();

  if (!publicKey) {
    return res.status(503).json({
      success: false,
      message: 'Web Push not configured on server'
    });
  }

  res.json({
    success: true,
    publicKey
  });
});

/**
 * POST /api/notifications/subscribe
 * Subscribe to web push notifications
 */
router.post('/subscribe', authenticateToken, async (req, res) => {
  try {
    const { subscription } = req.body;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({
        success: false,
        message: 'Invalid push subscription'
      });
    }

    // Update user's push subscription
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'notificationPreferences.webPushSubscription': subscription,
          'notificationPreferences.enabled': true
        }
      },
      { new: true }
    );

    // Schedule default notifications for user
    await scheduler.scheduleUserCheckIns(user._id.toString(), {
      checkInTime: user.notificationPreferences?.checkInTime || '09:00'
    });

    res.json({
      success: true,
      message: 'Successfully subscribed to notifications',
      preferences: user.notificationPreferences
    });

  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to subscribe',
      error: error.message
    });
  }
});

/**
 * POST /api/notifications/unsubscribe
 * Unsubscribe from web push notifications
 */
router.post('/unsubscribe', authenticateToken, async (req, res) => {
  try {
    // Remove subscription and cancel scheduled notifications
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { 'notificationPreferences.webPushSubscription': 1 }
    });

    await scheduler.cancelAllForUser(req.user._id.toString());

    res.json({
      success: true,
      message: 'Successfully unsubscribed from notifications'
    });

  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unsubscribe',
      error: error.message
    });
  }
});

/**
 * GET /api/notifications/preferences
 * Get user's notification preferences
 */
router.get('/preferences', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.json({
      success: true,
      preferences: user.notificationPreferences || {
        enabled: false,
        checkInTime: '09:00',
        mealReminders: true,
        sleepReminders: true,
        encouragements: true
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get preferences',
      error: error.message
    });
  }
});

/**
 * PUT /api/notifications/preferences
 * Update notification preferences
 */
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const {
      enabled,
      checkInTime,
      mealReminders,
      mealTimes,
      sleepReminders,
      bedtime,
      encouragements,
      hydrationReminders
    } = req.body;

    const updateData = {};

    if (enabled !== undefined) {
      updateData['notificationPreferences.enabled'] = enabled;
    }
    if (checkInTime) {
      updateData['notificationPreferences.checkInTime'] = checkInTime;
    }
    if (mealReminders !== undefined) {
      updateData['notificationPreferences.mealReminders'] = mealReminders;
    }
    if (mealTimes) {
      updateData['notificationPreferences.mealTimes'] = mealTimes;
    }
    if (sleepReminders !== undefined) {
      updateData['notificationPreferences.sleepReminders'] = sleepReminders;
    }
    if (bedtime) {
      updateData['notificationPreferences.bedtime'] = bedtime;
    }
    if (encouragements !== undefined) {
      updateData['notificationPreferences.encouragements'] = encouragements;
    }
    if (hydrationReminders !== undefined) {
      updateData['notificationPreferences.hydrationReminders'] = hydrationReminders;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true }
    );

    // Reschedule notifications based on new preferences
    const userId = user._id.toString();

    if (enabled) {
      // Reschedule check-ins
      await scheduler.scheduleUserCheckIns(userId, { checkInTime });

      // Reschedule meal reminders
      if (mealReminders) {
        await scheduler.scheduleMealReminders(userId, mealTimes);
      }

      // Reschedule sleep reminders
      if (sleepReminders && bedtime) {
        await scheduler.scheduleSleepReminder(userId, bedtime);
      }
    } else {
      // Cancel all notifications if disabled
      await scheduler.cancelAllForUser(userId);
    }

    res.json({
      success: true,
      message: 'Preferences updated',
      preferences: user.notificationPreferences
    });

  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update preferences',
      error: error.message
    });
  }
});

/**
 * GET /api/notifications/scheduled
 * Get user's scheduled notifications
 */
router.get('/scheduled', authenticateToken, async (req, res) => {
  try {
    const scheduled = await scheduler.getScheduledForUser(req.user._id.toString());

    res.json({
      success: true,
      scheduled
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get scheduled notifications',
      error: error.message
    });
  }
});

/**
 * POST /api/notifications/test
 * Send a test notification
 */
router.post('/test', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user.notificationPreferences?.webPushSubscription) {
      return res.status(400).json({
        success: false,
        message: 'No push subscription found. Please enable notifications first.'
      });
    }

    const result = await notificationService.sendEncouragement(user);

    res.json({
      success: result.success,
      message: result.success
        ? 'Test notification sent!'
        : 'Failed to send notification',
      details: result
    });

  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send test notification',
      error: error.message
    });
  }
});

/**
 * POST /api/notifications/schedule
 * Schedule a custom notification
 */
router.post('/schedule', authenticateToken, async (req, res) => {
  try {
    const { type, when, data } = req.body;

    if (!type || !when) {
      return res.status(400).json({
        success: false,
        message: 'Type and when are required'
      });
    }

    const scheduledTime = new Date(when);
    if (isNaN(scheduledTime.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format'
      });
    }

    const result = await scheduler.scheduleNotification(
      req.user._id.toString(),
      type,
      scheduledTime,
      data || {}
    );

    res.json(result);

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to schedule notification',
      error: error.message
    });
  }
});

/**
 * DELETE /api/notifications/schedule/:jobId
 * Cancel a scheduled notification
 */
router.delete('/schedule/:jobId', authenticateToken, async (req, res) => {
  try {
    const result = await scheduler.cancelNotification(req.params.jobId);
    res.json(result);

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel notification',
      error: error.message
    });
  }
});

/**
 * GET /api/notifications/types
 * Get available notification types
 */
router.get('/types', (req, res) => {
  res.json({
    success: true,
    notificationTypes: notificationService.getNotificationTypes(),
    jobTypes: scheduler.getJobTypes()
  });
});

module.exports = router;
