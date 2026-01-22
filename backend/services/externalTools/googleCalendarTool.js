/**
 * Google Calendar Integration Tool
 *
 * Provides calendar integration for MindScope recovery features:
 * - Create events for activities, routines, and check-ins
 * - Schedule reminders for self-care activities
 * - Block time for worry sessions, meditation, etc.
 * - View upcoming recovery-related events
 *
 * Uses Google Calendar API with OAuth 2.0
 */

const { google } = require('googleapis');

class GoogleCalendarTool {
  constructor() {
    this.clientId = process.env.GOOGLE_CLIENT_ID;
    this.clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    this.redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5001/api/calendar/callback';

    // Check if credentials are configured
    this.isConfigured = !!(this.clientId && this.clientSecret);

    if (!this.isConfigured) {
      console.log('Google Calendar API not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env');
    }

    // Event color IDs for Google Calendar
    this.eventColors = {
      selfCare: '2',      // Green - self-care activities
      checkIn: '9',       // Blue - check-ins
      routine: '5',       // Yellow - routines
      worryTime: '11',    // Red - worry time (important, time-boxed)
      exercise: '10',     // Green - physical activities
      meal: '6',          // Orange - meal reminders
      sleep: '1',         // Lavender - sleep/wind-down
      social: '7',        // Cyan - social activities
      default: '8'        // Gray - default
    };

    // Pre-defined event templates for recovery activities
    this.eventTemplates = {
      morningRoutine: {
        summary: 'Morning Routine',
        description: 'Gentle morning routine:\n- Open curtains\n- Drink water\n- Light stretch\n- Wash face',
        duration: 30,
        colorId: '5'
      },
      eveningWindDown: {
        summary: 'Evening Wind-Down',
        description: 'Wind-down routine:\n- Dim lights\n- Put away devices\n- Light stretching\n- Gratitude thought',
        duration: 30,
        colorId: '1'
      },
      moodCheckIn: {
        summary: 'Mood Check-in',
        description: 'Take a moment to check in with yourself. How are you feeling?',
        duration: 5,
        colorId: '9'
      },
      worryTime: {
        summary: 'Scheduled Worry Time',
        description: 'Dedicated time to process worries. When time is up, let them go until tomorrow.',
        duration: 15,
        colorId: '11'
      },
      gentleMovement: {
        summary: 'Gentle Movement',
        description: 'Light physical activity - stretching, walking, or whatever feels right.',
        duration: 15,
        colorId: '10'
      },
      mealTime: {
        summary: 'Meal Time',
        description: 'Remember to eat something. Even a small meal counts.',
        duration: 30,
        colorId: '6'
      },
      selfCare: {
        summary: 'Self-Care Time',
        description: 'Time for yourself. Do something that feels good or restful.',
        duration: 30,
        colorId: '2'
      },
      socialConnection: {
        summary: 'Social Connection',
        description: 'Reach out to someone - a text, call, or in-person visit.',
        duration: 15,
        colorId: '7'
      },
      gratitudePractice: {
        summary: 'Gratitude Practice',
        description: 'Name three things that went okay today. They don\'t need to be big.',
        duration: 5,
        colorId: '2'
      },
      groundingExercise: {
        summary: 'Grounding Exercise',
        description: '5-4-3-2-1 grounding: Name 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.',
        duration: 5,
        colorId: '9'
      }
    };
  }

  /**
   * Check if Google Calendar is available
   */
  isAvailable() {
    return this.isConfigured;
  }

  /**
   * Create OAuth2 client
   */
  createOAuthClient() {
    if (!this.isConfigured) {
      throw new Error('Google Calendar API not configured');
    }

    return new google.auth.OAuth2(
      this.clientId,
      this.clientSecret,
      this.redirectUri
    );
  }

  /**
   * Generate authorization URL for user to grant calendar access
   */
  getAuthUrl(state = '') {
    const oauth2Client = this.createOAuthClient();

    const scopes = [
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/calendar.readonly'
    ];

    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      state,
      prompt: 'consent' // Force consent to get refresh token
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async getTokensFromCode(code) {
    const oauth2Client = this.createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    return tokens;
  }

  /**
   * Create authenticated calendar client for a user
   */
  getCalendarClient(tokens) {
    const oauth2Client = this.createOAuthClient();
    oauth2Client.setCredentials(tokens);

    // Handle token refresh
    oauth2Client.on('tokens', (newTokens) => {
      console.log('New tokens received:', newTokens.access_token ? 'access_token' : 'none');
    });

    return google.calendar({ version: 'v3', auth: oauth2Client });
  }

  /**
   * Refresh access token if needed
   */
  async refreshTokenIfNeeded(tokens) {
    const oauth2Client = this.createOAuthClient();
    oauth2Client.setCredentials(tokens);

    // Check if token is expired or about to expire (within 5 minutes)
    const expiryDate = tokens.expiry_date;
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;

    if (expiryDate && expiryDate - now < fiveMinutes) {
      const { credentials } = await oauth2Client.refreshAccessToken();
      return credentials;
    }

    return tokens;
  }

  /**
   * Create a calendar event
   */
  async createEvent(tokens, eventData) {
    const calendar = this.getCalendarClient(tokens);

    const {
      summary,
      description,
      startTime,
      duration = 30, // minutes
      colorId,
      reminders = true,
      recurrence = null
    } = eventData;

    const startDate = new Date(startTime);
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

    const event = {
      summary,
      description,
      start: {
        dateTime: startDate.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      end: {
        dateTime: endDate.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      colorId: colorId || this.eventColors.default,
      reminders: reminders ? {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 10 },
          { method: 'popup', minutes: 0 }
        ]
      } : { useDefault: true }
    };

    if (recurrence) {
      event.recurrence = recurrence;
    }

    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: event
    });

    return {
      success: true,
      eventId: response.data.id,
      htmlLink: response.data.htmlLink,
      summary: response.data.summary,
      start: response.data.start,
      end: response.data.end
    };
  }

  /**
   * Create event from template
   */
  async createFromTemplate(tokens, templateName, startTime, customizations = {}) {
    const template = this.eventTemplates[templateName];

    if (!template) {
      throw new Error(`Unknown template: ${templateName}`);
    }

    const eventData = {
      ...template,
      startTime,
      ...customizations
    };

    return this.createEvent(tokens, eventData);
  }

  /**
   * Create recurring event (daily routine)
   */
  async createRecurringEvent(tokens, eventData, frequency = 'DAILY', count = null, until = null) {
    let rrule = `RRULE:FREQ=${frequency}`;

    if (count) {
      rrule += `;COUNT=${count}`;
    } else if (until) {
      const untilDate = new Date(until).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      rrule += `;UNTIL=${untilDate}`;
    }

    return this.createEvent(tokens, {
      ...eventData,
      recurrence: [rrule]
    });
  }

  /**
   * Get upcoming events
   */
  async getUpcomingEvents(tokens, maxResults = 10, daysAhead = 7) {
    const calendar = this.getCalendarClient(tokens);

    const timeMin = new Date().toISOString();
    const timeMax = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin,
      timeMax,
      maxResults,
      singleEvents: true,
      orderBy: 'startTime'
    });

    return {
      success: true,
      events: response.data.items.map(event => ({
        id: event.id,
        summary: event.summary,
        description: event.description,
        start: event.start,
        end: event.end,
        htmlLink: event.htmlLink,
        colorId: event.colorId
      }))
    };
  }

  /**
   * Get today's events
   */
  async getTodayEvents(tokens) {
    const calendar = this.getCalendarClient(tokens);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: today.toISOString(),
      timeMax: tomorrow.toISOString(),
      singleEvents: true,
      orderBy: 'startTime'
    });

    return {
      success: true,
      events: response.data.items.map(event => ({
        id: event.id,
        summary: event.summary,
        description: event.description,
        start: event.start,
        end: event.end,
        colorId: event.colorId
      }))
    };
  }

  /**
   * Update an event
   */
  async updateEvent(tokens, eventId, updates) {
    const calendar = this.getCalendarClient(tokens);

    const response = await calendar.events.patch({
      calendarId: 'primary',
      eventId,
      resource: updates
    });

    return {
      success: true,
      event: {
        id: response.data.id,
        summary: response.data.summary,
        start: response.data.start,
        end: response.data.end
      }
    };
  }

  /**
   * Delete an event
   */
  async deleteEvent(tokens, eventId) {
    const calendar = this.getCalendarClient(tokens);

    await calendar.events.delete({
      calendarId: 'primary',
      eventId
    });

    return { success: true };
  }

  /**
   * Schedule daily routine
   */
  async scheduleDailyRoutine(tokens, routineType, time, durationDays = 30) {
    const template = this.eventTemplates[routineType];

    if (!template) {
      throw new Error(`Unknown routine type: ${routineType}`);
    }

    // Parse time (HH:MM format)
    const [hours, minutes] = time.split(':').map(Number);
    const startTime = new Date();
    startTime.setHours(hours, minutes, 0, 0);

    // If time has passed today, start tomorrow
    if (startTime < new Date()) {
      startTime.setDate(startTime.getDate() + 1);
    }

    return this.createRecurringEvent(
      tokens,
      {
        ...template,
        startTime: startTime.toISOString()
      },
      'DAILY',
      durationDays
    );
  }

  /**
   * Quick schedule helpers
   */
  async scheduleCheckIn(tokens, time) {
    return this.createFromTemplate(tokens, 'moodCheckIn', time);
  }

  async scheduleWorryTime(tokens, time) {
    return this.createFromTemplate(tokens, 'worryTime', time);
  }

  async scheduleSelfCare(tokens, time, description = null) {
    return this.createFromTemplate(tokens, 'selfCare', time, {
      description: description || this.eventTemplates.selfCare.description
    });
  }

  async scheduleMeal(tokens, time, mealType = 'Meal') {
    return this.createFromTemplate(tokens, 'mealTime', time, {
      summary: `${mealType} Time`
    });
  }

  /**
   * Get available templates
   */
  getTemplates() {
    return Object.entries(this.eventTemplates).map(([key, template]) => ({
      id: key,
      name: template.summary,
      description: template.description,
      duration: template.duration
    }));
  }
}

module.exports = GoogleCalendarTool;
