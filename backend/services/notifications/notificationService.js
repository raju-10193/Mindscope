/**
 * Notification Service
 *
 * Core notification logic for MindScope recovery system.
 * Handles scheduling, sending, and managing notifications across channels:
 * - Web Push (browser notifications)
 * - FCM (mobile push via Firebase)
 * - In-app notifications
 *
 * Integrated with recovery agents for check-in reminders,
 * medication reminders, and wellness encouragements.
 */

const webpush = require('web-push');

class NotificationService {
  constructor() {
    this.initialized = false;
    this.vapidConfigured = false;

    // Notification types
    this.notificationTypes = {
      CHECK_IN_REMINDER: 'check_in_reminder',
      MEDICATION_REMINDER: 'medication_reminder',
      HYDRATION_REMINDER: 'hydration_reminder',
      SLEEP_REMINDER: 'sleep_reminder',
      ACTIVITY_SUGGESTION: 'activity_suggestion',
      MEAL_REMINDER: 'meal_reminder',
      ENCOURAGEMENT: 'encouragement',
      PROGRESS_UPDATE: 'progress_update',
      CRISIS_RESOURCE: 'crisis_resource'
    };

    // Default notification templates
    this.templates = {
      [this.notificationTypes.CHECK_IN_REMINDER]: {
        title: 'Time for a check-in',
        body: 'How are you feeling right now? Take a moment to check in with yourself.',
        icon: '/icons/checkin.png',
        tag: 'checkin',
        requireInteraction: false
      },
      [this.notificationTypes.MEDICATION_REMINDER]: {
        title: 'Medication Reminder',
        body: 'Time to take your medication. Your health matters.',
        icon: '/icons/medication.png',
        tag: 'medication',
        requireInteraction: true
      },
      [this.notificationTypes.HYDRATION_REMINDER]: {
        title: 'Stay Hydrated',
        body: 'Have you had water recently? A small sip can help.',
        icon: '/icons/water.png',
        tag: 'hydration',
        requireInteraction: false
      },
      [this.notificationTypes.SLEEP_REMINDER]: {
        title: 'Wind Down Time',
        body: 'It\'s time to start preparing for sleep. Your rest is important.',
        icon: '/icons/sleep.png',
        tag: 'sleep',
        requireInteraction: false
      },
      [this.notificationTypes.ACTIVITY_SUGGESTION]: {
        title: 'Movement Break',
        body: 'Even a short stretch or walk can help. Would you like a suggestion?',
        icon: '/icons/activity.png',
        tag: 'activity',
        requireInteraction: false
      },
      [this.notificationTypes.MEAL_REMINDER]: {
        title: 'Meal Time',
        body: 'Nourishing your body is an act of self-care. Have you eaten?',
        icon: '/icons/meal.png',
        tag: 'meal',
        requireInteraction: false
      },
      [this.notificationTypes.ENCOURAGEMENT]: {
        title: 'A gentle reminder',
        body: 'You\'re doing better than you think. Every small step counts.',
        icon: '/icons/heart.png',
        tag: 'encouragement',
        requireInteraction: false
      },
      [this.notificationTypes.PROGRESS_UPDATE]: {
        title: 'Your Progress',
        body: 'You\'ve made progress this week! Check your dashboard to see.',
        icon: '/icons/progress.png',
        tag: 'progress',
        requireInteraction: false
      },
      [this.notificationTypes.CRISIS_RESOURCE]: {
        title: 'Support Available',
        body: 'If you\'re struggling, help is available 24/7. Tap for resources.',
        icon: '/icons/support.png',
        tag: 'crisis',
        requireInteraction: true,
        actions: [
          { action: 'call_988', title: 'Call 988' },
          { action: 'text_help', title: 'Text HOME to 741741' }
        ]
      }
    };

    this.initializeVapid();
  }

  /**
   * Initialize VAPID keys for Web Push
   */
  initializeVapid() {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const email = process.env.VAPID_EMAIL || 'mailto:support@mindscope.app';

    if (publicKey && privateKey) {
      try {
        webpush.setVapidDetails(email, publicKey, privateKey);
        this.vapidConfigured = true;
        console.log('Web Push VAPID configured successfully');
      } catch (error) {
        console.error('Failed to configure VAPID:', error.message);
      }
    } else {
      console.warn('VAPID keys not configured. Web Push notifications disabled.');
      console.warn('Generate keys with: npx web-push generate-vapid-keys');
    }

    this.initialized = true;
  }

  /**
   * Check if notification service is available
   */
  isAvailable() {
    return this.vapidConfigured;
  }

  /**
   * Get VAPID public key for frontend subscription
   */
  getVapidPublicKey() {
    return process.env.VAPID_PUBLIC_KEY || null;
  }

  /**
   * Send a web push notification
   * @param {Object} subscription - Push subscription object from frontend
   * @param {Object} payload - Notification payload
   */
  async sendWebPush(subscription, payload) {
    if (!this.vapidConfigured) {
      console.warn('Web Push not configured, skipping notification');
      return { success: false, reason: 'Web Push not configured' };
    }

    if (!subscription || !subscription.endpoint) {
      return { success: false, reason: 'Invalid subscription' };
    }

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || '/icons/mindscope.png',
      badge: '/icons/badge.png',
      tag: payload.tag || 'mindscope',
      requireInteraction: payload.requireInteraction || false,
      actions: payload.actions || [],
      data: {
        url: payload.url || '/dashboard/recovery',
        type: payload.type,
        timestamp: new Date().toISOString(),
        ...payload.data
      }
    });

    try {
      await webpush.sendNotification(subscription, notificationPayload);
      return { success: true, timestamp: new Date().toISOString() };
    } catch (error) {
      console.error('Web Push error:', error);

      // Handle expired subscriptions
      if (error.statusCode === 410 || error.statusCode === 404) {
        return {
          success: false,
          reason: 'Subscription expired',
          shouldRemove: true
        };
      }

      return { success: false, reason: error.message };
    }
  }

  /**
   * Send notification to a user by type
   * @param {Object} user - User document with notification preferences
   * @param {String} type - Notification type from this.notificationTypes
   * @param {Object} customData - Optional custom data to merge with template
   */
  async sendNotification(user, type, customData = {}) {
    // Check if user has notifications enabled
    if (!user.notificationPreferences?.enabled) {
      return { success: false, reason: 'Notifications disabled by user' };
    }

    // Get template
    const template = this.templates[type];
    if (!template) {
      return { success: false, reason: `Unknown notification type: ${type}` };
    }

    // Merge template with custom data
    const payload = {
      ...template,
      ...customData,
      title: customData.title || template.title,
      body: customData.body || template.body,
      type
    };

    const results = [];

    // Send Web Push if subscription exists
    if (user.notificationPreferences?.webPushSubscription) {
      const webPushResult = await this.sendWebPush(
        user.notificationPreferences.webPushSubscription,
        payload
      );
      results.push({ channel: 'webPush', ...webPushResult });

      // Mark subscription for removal if expired
      if (webPushResult.shouldRemove) {
        // This should trigger subscription cleanup
        results.push({ action: 'remove_subscription' });
      }
    }

    // FCM push would go here (requires firebase-admin)
    // For now, we'll note it as not implemented
    if (user.notificationPreferences?.fcmTokens?.length > 0) {
      results.push({
        channel: 'fcm',
        success: false,
        reason: 'FCM not yet implemented'
      });
    }

    return {
      success: results.some(r => r.success),
      results,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Send check-in reminder to user
   */
  async sendCheckInReminder(user, agentName, customMessage) {
    const agentMessages = {
      emotional: 'How is your mood today? Take a moment to check in.',
      cognitive: 'How are your thoughts today? A brief check-in can help.',
      physical: 'How is your body feeling? Let\'s do a quick check.',
      activity: 'How has your day been going? Share your progress.'
    };

    return this.sendNotification(user, this.notificationTypes.CHECK_IN_REMINDER, {
      body: customMessage || agentMessages[agentName] || 'Time for your wellness check-in.',
      data: { agentName }
    });
  }

  /**
   * Send meal reminder with optional recipe suggestion
   */
  async sendMealReminder(user, mealType, recipeSuggestion = null) {
    const mealMessages = {
      breakfast: 'Good morning! Starting your day with nourishment sets a positive tone.',
      lunch: 'Midday energy boost time. Have you had lunch?',
      dinner: 'Evening meal time. Nourishing yourself is important.',
      snack: 'A healthy snack can help maintain your energy and mood.'
    };

    const customData = {
      body: mealMessages[mealType] || 'Time for a meal. Your body deserves care.',
      data: { mealType }
    };

    if (recipeSuggestion) {
      customData.body += ` Try: ${recipeSuggestion.title}`;
      customData.data.recipe = recipeSuggestion;
    }

    return this.sendNotification(user, this.notificationTypes.MEAL_REMINDER, customData);
  }

  /**
   * Send sleep wind-down reminder
   */
  async sendSleepReminder(user, hoursUntilBedtime = 1) {
    const messages = {
      2: 'In about 2 hours, it\'ll be time to wind down. Start dimming lights and reducing screen time.',
      1: 'Bedtime is approaching. Consider starting your relaxation routine.',
      0.5: 'Almost bedtime. Try some gentle stretching or reading.'
    };

    return this.sendNotification(user, this.notificationTypes.SLEEP_REMINDER, {
      body: messages[hoursUntilBedtime] || 'Time to start winding down for better sleep.',
      data: { hoursUntilBedtime }
    });
  }

  /**
   * Send encouragement notification
   */
  async sendEncouragement(user, customMessage) {
    const encouragements = [
      'You\'re doing better than you think. Every small step counts.',
      'Progress isn\'t always visible, but every effort matters.',
      'Be gentle with yourself today. You\'re trying, and that\'s enough.',
      'Remember: healing isn\'t linear. It\'s okay to have ups and downs.',
      'You showed up today. That takes strength.',
      'Small wins add up. Celebrate the little things.',
      'You matter. Your feelings are valid. You\'re not alone.'
    ];

    const body = customMessage || encouragements[Math.floor(Math.random() * encouragements.length)];

    return this.sendNotification(user, this.notificationTypes.ENCOURAGEMENT, { body });
  }

  /**
   * Send activity suggestion based on energy level
   */
  async sendActivitySuggestion(user, energyLevel, suggestion) {
    const energyMessages = {
      low: 'Even gentle movement helps. Try: ' + (suggestion || 'a short stretch'),
      medium: 'A moderate activity could boost your mood. Try: ' + (suggestion || 'a 10-minute walk'),
      high: 'Great energy! Consider: ' + (suggestion || 'something you enjoy')
    };

    return this.sendNotification(user, this.notificationTypes.ACTIVITY_SUGGESTION, {
      body: energyMessages[energyLevel] || suggestion || 'Movement is medicine. Any amount helps.',
      data: { energyLevel, suggestion }
    });
  }

  /**
   * Send progress update notification
   */
  async sendProgressUpdate(user, progressData) {
    const { metric, improvement, period } = progressData;

    const body = improvement
      ? `Great news! Your ${metric} has improved over the past ${period}.`
      : `Check your progress dashboard to see how you're doing.`;

    return this.sendNotification(user, this.notificationTypes.PROGRESS_UPDATE, {
      body,
      data: progressData
    });
  }

  /**
   * Create a custom notification
   */
  async sendCustomNotification(user, notification) {
    return this.sendNotification(user, notification.type || this.notificationTypes.ENCOURAGEMENT, {
      title: notification.title,
      body: notification.body,
      icon: notification.icon,
      url: notification.url,
      data: notification.data
    });
  }

  /**
   * Get notification type constants
   */
  getNotificationTypes() {
    return { ...this.notificationTypes };
  }

  /**
   * Get notification templates
   */
  getTemplates() {
    return { ...this.templates };
  }
}

// Export singleton instance
module.exports = new NotificationService();
