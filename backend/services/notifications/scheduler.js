/**
 * Notification Scheduler
 *
 * Handles scheduling and dispatching notifications using Bull queue.
 * Manages recurring reminders for:
 * - Daily check-ins at user's preferred time
 * - Meal reminders
 * - Medication reminders
 * - Sleep wind-down alerts
 * - Hydration reminders
 *
 * Falls back to in-memory scheduling when Redis is unavailable.
 */

const Queue = require('bull');
const notificationService = require('./notificationService');
const User = require('../../models/User');

class NotificationScheduler {
  constructor() {
    this.queue = null;
    this.useInMemory = false;
    this.inMemoryJobs = new Map();
    this.initialized = false;
    this.redisErrorLogged = false;  // Only log Redis errors once

    // Job types
    this.jobTypes = {
      CHECK_IN: 'check_in',
      MEAL_REMINDER: 'meal_reminder',
      MEDICATION: 'medication',
      SLEEP_WIND_DOWN: 'sleep_wind_down',
      HYDRATION: 'hydration',
      ENCOURAGEMENT: 'encouragement',
      CUSTOM: 'custom'
    };

    // Default schedules (cron expressions)
    this.defaultSchedules = {
      check_in: '0 9 * * *',       // 9 AM daily
      breakfast: '0 8 * * *',       // 8 AM
      lunch: '0 12 * * *',          // 12 PM
      dinner: '0 18 * * *',         // 6 PM
      sleep_wind_down: '0 22 * * *', // 10 PM
      hydration: '0 */2 * * *',     // Every 2 hours during day
      encouragement: '0 14 * * *'   // 2 PM daily
    };

    this.initialize();
  }

  /**
   * Initialize the scheduler with Bull queue or in-memory fallback
   */
  async initialize() {
    const redisUrl = process.env.REDIS_URL;

    // Skip Redis if no URL configured
    if (!redisUrl) {
      console.log('No REDIS_URL configured. Using in-memory scheduling (jobs won\'t persist across restarts).');
      this.useInMemory = true;
      this.initialized = true;
      return;
    }

    try {
      this.queue = new Queue('notifications', redisUrl, {
        defaultJobOptions: {
          removeOnComplete: 100,  // Keep last 100 completed jobs
          removeOnFail: 50,       // Keep last 50 failed jobs
          attempts: 3,            // Retry failed jobs 3 times
          backoff: {
            type: 'exponential',
            delay: 60000          // 1 minute initial delay
          }
        },
        settings: {
          maxStalledCount: 1,
          stalledInterval: 30000
        }
      });

      // Test connection with timeout
      const connectionPromise = this.queue.isReady();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Redis connection timeout')), 3000)
      );

      await Promise.race([connectionPromise, timeoutPromise]);

      // Process jobs
      this.queue.process('notification', async (job) => {
        return this.processNotificationJob(job);
      });

      // Event handlers
      this.queue.on('completed', (job) => {
        console.log(`Notification job ${job.id} completed`);
      });

      this.queue.on('failed', (job, err) => {
        console.error(`Notification job ${job.id} failed:`, err.message);
      });

      this.queue.on('error', (error) => {
        // Only log Redis connection errors once to avoid spam
        if (!this.redisErrorLogged) {
          console.warn('Queue error (will use in-memory fallback):', error.message);
          this.redisErrorLogged = true;
        }
      });

      this.initialized = true;
      console.log('Notification scheduler initialized with Redis');

    } catch (error) {
      console.log('Redis unavailable. Using in-memory scheduling (jobs won\'t persist across restarts).');
      this.useInMemory = true;
      this.initialized = true;

      // Close the queue to prevent further connection attempts
      if (this.queue) {
        try {
          await this.queue.close();
        } catch (e) {
          // Ignore close errors
        }
        this.queue = null;
      }
    }
  }

  /**
   * Process a notification job
   */
  async processNotificationJob(job) {
    const { userId, type, data } = job.data;

    try {
      const user = await User.findById(userId);
      if (!user) {
        return { success: false, reason: 'User not found' };
      }

      // Check if notifications are enabled
      if (!user.notificationPreferences?.enabled) {
        return { success: false, reason: 'Notifications disabled' };
      }

      // Send appropriate notification based on type
      switch (type) {
        case this.jobTypes.CHECK_IN:
          return await notificationService.sendCheckInReminder(user, data.agentName, data.message);

        case this.jobTypes.MEAL_REMINDER:
          return await notificationService.sendMealReminder(user, data.mealType, data.recipe);

        case this.jobTypes.MEDICATION:
          return await notificationService.sendNotification(
            user,
            notificationService.notificationTypes.MEDICATION_REMINDER,
            data
          );

        case this.jobTypes.SLEEP_WIND_DOWN:
          return await notificationService.sendSleepReminder(user, data.hoursUntilBedtime);

        case this.jobTypes.HYDRATION:
          return await notificationService.sendNotification(
            user,
            notificationService.notificationTypes.HYDRATION_REMINDER,
            data
          );

        case this.jobTypes.ENCOURAGEMENT:
          return await notificationService.sendEncouragement(user, data.message);

        case this.jobTypes.CUSTOM:
          return await notificationService.sendCustomNotification(user, data);

        default:
          return { success: false, reason: `Unknown job type: ${type}` };
      }
    } catch (error) {
      console.error(`Error processing notification job:`, error);
      throw error;  // Let Bull handle retry
    }
  }

  /**
   * Schedule a one-time notification
   * @param {String} userId - User ID
   * @param {String} type - Job type
   * @param {Date|Number} when - When to send (Date object or delay in ms)
   * @param {Object} data - Additional notification data
   */
  async scheduleNotification(userId, type, when, data = {}) {
    const delay = when instanceof Date
      ? when.getTime() - Date.now()
      : when;

    if (delay < 0) {
      return { success: false, reason: 'Cannot schedule in the past' };
    }

    const jobData = {
      userId,
      type,
      data,
      scheduledFor: new Date(Date.now() + delay).toISOString()
    };

    if (this.useInMemory) {
      return this.scheduleInMemory(jobData, delay);
    }

    try {
      const job = await this.queue.add('notification', jobData, {
        delay,
        jobId: `${userId}_${type}_${Date.now()}`
      });

      return {
        success: true,
        jobId: job.id,
        scheduledFor: jobData.scheduledFor
      };
    } catch (error) {
      console.error('Failed to schedule notification:', error);
      return { success: false, reason: error.message };
    }
  }

  /**
   * Schedule a recurring notification
   * @param {String} userId - User ID
   * @param {String} type - Job type
   * @param {String} cron - Cron expression or preset name
   * @param {Object} data - Additional notification data
   */
  async scheduleRecurring(userId, type, cron, data = {}) {
    // Use preset schedule if not a cron expression
    const cronExpression = cron.includes('*')
      ? cron
      : this.defaultSchedules[cron] || this.defaultSchedules.check_in;

    const jobId = `recurring_${userId}_${type}`;

    const jobData = {
      userId,
      type,
      data,
      recurring: true,
      cron: cronExpression
    };

    if (this.useInMemory) {
      return this.scheduleRecurringInMemory(jobId, jobData, cronExpression);
    }

    try {
      // Remove existing job with same ID
      const existingJob = await this.queue.getJob(jobId);
      if (existingJob) {
        await existingJob.remove();
      }

      // Add repeatable job
      const job = await this.queue.add('notification', jobData, {
        repeat: { cron: cronExpression },
        jobId
      });

      return {
        success: true,
        jobId,
        cron: cronExpression,
        nextRun: this.getNextCronRun(cronExpression)
      };
    } catch (error) {
      console.error('Failed to schedule recurring notification:', error);
      return { success: false, reason: error.message };
    }
  }

  /**
   * Schedule user's check-in based on their preferences
   */
  async scheduleUserCheckIns(userId, preferences = {}) {
    const checkInTime = preferences.checkInTime || '09:00';
    const [hours, minutes] = checkInTime.split(':');
    const cron = `${minutes} ${hours} * * *`;

    return this.scheduleRecurring(userId, this.jobTypes.CHECK_IN, cron, {
      agentName: preferences.primaryAgent || 'emotional'
    });
  }

  /**
   * Schedule meal reminders for a user
   */
  async scheduleMealReminders(userId, mealTimes = {}) {
    const results = [];

    const defaultMealTimes = {
      breakfast: '08:00',
      lunch: '12:00',
      dinner: '18:00'
    };

    const times = { ...defaultMealTimes, ...mealTimes };

    for (const [meal, time] of Object.entries(times)) {
      if (time) {
        const [hours, minutes] = time.split(':');
        const cron = `${minutes} ${hours} * * *`;

        const result = await this.scheduleRecurring(
          userId,
          this.jobTypes.MEAL_REMINDER,
          cron,
          { mealType: meal }
        );
        results.push({ meal, ...result });
      }
    }

    return results;
  }

  /**
   * Schedule sleep wind-down reminder
   */
  async scheduleSleepReminder(userId, bedtime = '22:00', reminderBefore = 60) {
    // Parse bedtime
    const [hours, minutes] = bedtime.split(':').map(Number);
    let reminderMinutes = minutes - reminderBefore;
    let reminderHours = hours;

    if (reminderMinutes < 0) {
      reminderMinutes += 60;
      reminderHours -= 1;
      if (reminderHours < 0) reminderHours = 23;
    }

    const cron = `${reminderMinutes} ${reminderHours} * * *`;

    return this.scheduleRecurring(userId, this.jobTypes.SLEEP_WIND_DOWN, cron, {
      hoursUntilBedtime: reminderBefore / 60
    });
  }

  /**
   * Cancel a scheduled notification
   */
  async cancelNotification(jobId) {
    if (this.useInMemory) {
      if (this.inMemoryJobs.has(jobId)) {
        clearTimeout(this.inMemoryJobs.get(jobId).timeout);
        this.inMemoryJobs.delete(jobId);
        return { success: true };
      }
      return { success: false, reason: 'Job not found' };
    }

    try {
      // Cancel repeatable jobs
      const repeatableJobs = await this.queue.getRepeatableJobs();
      const repeatableJob = repeatableJobs.find(j => j.key.includes(jobId));

      if (repeatableJob) {
        await this.queue.removeRepeatableByKey(repeatableJob.key);
        return { success: true };
      }

      // Cancel regular jobs
      const job = await this.queue.getJob(jobId);
      if (job) {
        await job.remove();
        return { success: true };
      }

      return { success: false, reason: 'Job not found' };
    } catch (error) {
      return { success: false, reason: error.message };
    }
  }

  /**
   * Cancel all notifications for a user
   */
  async cancelAllForUser(userId) {
    if (this.useInMemory) {
      let cancelled = 0;
      for (const [jobId, job] of this.inMemoryJobs.entries()) {
        if (job.data.userId === userId) {
          clearTimeout(job.timeout);
          this.inMemoryJobs.delete(jobId);
          cancelled++;
        }
      }
      return { success: true, cancelled };
    }

    try {
      let cancelled = 0;

      // Cancel repeatable jobs
      const repeatableJobs = await this.queue.getRepeatableJobs();
      for (const job of repeatableJobs) {
        if (job.key.includes(userId)) {
          await this.queue.removeRepeatableByKey(job.key);
          cancelled++;
        }
      }

      // Cancel delayed jobs
      const delayed = await this.queue.getDelayed();
      for (const job of delayed) {
        if (job.data.userId === userId) {
          await job.remove();
          cancelled++;
        }
      }

      return { success: true, cancelled };
    } catch (error) {
      return { success: false, reason: error.message };
    }
  }

  /**
   * Get scheduled notifications for a user
   */
  async getScheduledForUser(userId) {
    if (this.useInMemory) {
      const jobs = [];
      for (const [jobId, job] of this.inMemoryJobs.entries()) {
        if (job.data.userId === userId) {
          jobs.push({
            id: jobId,
            type: job.data.type,
            scheduledFor: job.data.scheduledFor,
            recurring: job.data.recurring
          });
        }
      }
      return jobs;
    }

    try {
      const jobs = [];

      // Get repeatable jobs
      const repeatableJobs = await this.queue.getRepeatableJobs();
      for (const job of repeatableJobs) {
        if (job.key.includes(userId)) {
          jobs.push({
            id: job.key,
            cron: job.cron,
            nextRun: new Date(job.next),
            recurring: true
          });
        }
      }

      // Get delayed jobs
      const delayed = await this.queue.getDelayed();
      for (const job of delayed) {
        if (job.data.userId === userId) {
          jobs.push({
            id: job.id,
            type: job.data.type,
            scheduledFor: job.data.scheduledFor,
            recurring: false
          });
        }
      }

      return jobs;
    } catch (error) {
      console.error('Error getting scheduled jobs:', error);
      return [];
    }
  }

  /**
   * In-memory scheduling fallback
   */
  scheduleInMemory(jobData, delay) {
    const jobId = `${jobData.userId}_${jobData.type}_${Date.now()}`;

    const timeout = setTimeout(async () => {
      await this.processNotificationJob({ data: jobData });
      this.inMemoryJobs.delete(jobId);
    }, delay);

    this.inMemoryJobs.set(jobId, { timeout, data: jobData });

    return {
      success: true,
      jobId,
      scheduledFor: jobData.scheduledFor,
      inMemory: true
    };
  }

  /**
   * In-memory recurring schedule fallback (simplified)
   */
  scheduleRecurringInMemory(jobId, jobData, cron) {
    // Simple daily scheduling for in-memory mode
    const nextRun = this.getNextCronRun(cron);
    const delay = nextRun.getTime() - Date.now();

    const scheduleNext = () => {
      const timeout = setTimeout(async () => {
        await this.processNotificationJob({ data: jobData });
        scheduleNext();  // Reschedule for next occurrence
      }, delay);

      this.inMemoryJobs.set(jobId, { timeout, data: jobData });
    };

    scheduleNext();

    return {
      success: true,
      jobId,
      cron,
      nextRun,
      inMemory: true
    };
  }

  /**
   * Get next run time for a cron expression (simplified)
   */
  getNextCronRun(cron) {
    const parts = cron.split(' ');
    const now = new Date();
    const next = new Date();

    // Simple parsing for minute and hour
    if (parts[0] !== '*') next.setMinutes(parseInt(parts[0]));
    if (parts[1] !== '*') next.setHours(parseInt(parts[1]));
    next.setSeconds(0);
    next.setMilliseconds(0);

    // If time has passed, schedule for tomorrow
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }

    return next;
  }

  /**
   * Get job types
   */
  getJobTypes() {
    return { ...this.jobTypes };
  }

  /**
   * Cleanup on shutdown
   */
  async shutdown() {
    if (this.queue) {
      await this.queue.close();
    }

    // Clear in-memory jobs
    for (const [jobId, job] of this.inMemoryJobs.entries()) {
      clearTimeout(job.timeout);
    }
    this.inMemoryJobs.clear();
  }
}

// Export singleton
module.exports = new NotificationScheduler();
