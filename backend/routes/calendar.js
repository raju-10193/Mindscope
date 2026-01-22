/**
 * Calendar Routes
 *
 * API endpoints for Google Calendar integration:
 * - OAuth flow for connecting calendar
 * - Create/update/delete events
 * - Schedule routines and reminders
 * - View upcoming events
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');
const GoogleCalendarTool = require('../services/externalTools/googleCalendarTool');

const calendarTool = new GoogleCalendarTool();

/**
 * GET /api/calendar/status
 * Check calendar connection status
 */
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    const isApiConfigured = calendarTool.isAvailable();
    const isUserConnected = !!(user?.calendarTokens?.access_token);

    res.json({
      success: true,
      apiConfigured: isApiConfigured,
      connected: isUserConnected,
      message: !isApiConfigured
        ? 'Google Calendar API not configured on server'
        : !isUserConnected
        ? 'Calendar not connected. Please authorize.'
        : 'Calendar connected'
    });
  } catch (error) {
    console.error('Calendar status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check calendar status'
    });
  }
});

/**
 * GET /api/calendar/auth-url
 * Get Google OAuth authorization URL
 */
router.get('/auth-url', authenticateToken, async (req, res) => {
  try {
    if (!calendarTool.isAvailable()) {
      return res.status(503).json({
        success: false,
        message: 'Google Calendar API not configured'
      });
    }

    // Include user ID in state for callback
    // Note: req.user is the MongoDB document, so use _id not userId
    const state = Buffer.from(JSON.stringify({
      userId: req.user._id.toString()
    })).toString('base64');

    const authUrl = calendarTool.getAuthUrl(state);

    res.json({
      success: true,
      authUrl
    });
  } catch (error) {
    console.error('Auth URL error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate authorization URL'
    });
  }
});

/**
 * GET /api/calendar/callback
 * OAuth callback handler
 */
router.get('/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      console.error('OAuth error:', error);
      return res.redirect(`${process.env.FRONTEND_URL}/dashboard/recovery?calendar_error=${error}`);
    }

    if (!code || !state) {
      return res.redirect(`${process.env.FRONTEND_URL}/dashboard/recovery?calendar_error=missing_params`);
    }

    // Decode state to get user ID
    let stateData;
    try {
      stateData = JSON.parse(Buffer.from(state, 'base64').toString());
    } catch (e) {
      return res.redirect(`${process.env.FRONTEND_URL}/dashboard/recovery?calendar_error=invalid_state`);
    }

    const { userId } = stateData;

    // Exchange code for tokens
    const tokens = await calendarTool.getTokensFromCode(code);

    // Save tokens to user
    await User.findByIdAndUpdate(userId, {
      calendarTokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        token_type: tokens.token_type,
        scope: tokens.scope
      }
    });

    // Redirect to frontend with success
    res.redirect(`${process.env.FRONTEND_URL}/dashboard/recovery?calendar_connected=true`);

  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/dashboard/recovery?calendar_error=token_exchange_failed`);
  }
});

/**
 * POST /api/calendar/disconnect
 * Disconnect calendar
 */
router.post('/disconnect', authenticateToken, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $unset: { calendarTokens: 1 }
    });

    res.json({
      success: true,
      message: 'Calendar disconnected'
    });
  } catch (error) {
    console.error('Disconnect error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to disconnect calendar'
    });
  }
});

/**
 * Middleware to get user's calendar tokens
 */
async function getCalendarTokens(req, res, next) {
  try {
    const user = await User.findById(req.user._id);

    if (!user?.calendarTokens?.access_token) {
      return res.status(401).json({
        success: false,
        message: 'Calendar not connected. Please authorize first.',
        needsAuth: true
      });
    }

    // Refresh token if needed
    req.calendarTokens = await calendarTool.refreshTokenIfNeeded(user.calendarTokens);

    // Update tokens if they were refreshed
    if (req.calendarTokens.access_token !== user.calendarTokens.access_token) {
      await User.findByIdAndUpdate(req.user._id, {
        calendarTokens: req.calendarTokens
      });
    }

    next();
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      message: 'Calendar authorization expired. Please reconnect.',
      needsAuth: true
    });
  }
}

// ============ Event Endpoints ============

/**
 * GET /api/calendar/events
 * Get upcoming events
 */
router.get('/events', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { days = 7, max = 20 } = req.query;

    const result = await calendarTool.getUpcomingEvents(
      req.calendarTokens,
      parseInt(max),
      parseInt(days)
    );

    res.json(result);
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get events'
    });
  }
});

/**
 * GET /api/calendar/events/today
 * Get today's events
 */
router.get('/events/today', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const result = await calendarTool.getTodayEvents(req.calendarTokens);
    res.json(result);
  } catch (error) {
    console.error('Get today events error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get today\'s events'
    });
  }
});

/**
 * POST /api/calendar/events
 * Create a new event
 */
router.post('/events', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { summary, description, startTime, duration, colorId, reminders } = req.body;

    if (!summary || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'summary and startTime are required'
      });
    }

    const result = await calendarTool.createEvent(req.calendarTokens, {
      summary,
      description,
      startTime,
      duration,
      colorId,
      reminders
    });

    res.json(result);
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create event'
    });
  }
});

/**
 * POST /api/calendar/events/template
 * Create event from template
 */
router.post('/events/template', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { template, startTime, customizations } = req.body;

    if (!template || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'template and startTime are required'
      });
    }

    const result = await calendarTool.createFromTemplate(
      req.calendarTokens,
      template,
      startTime,
      customizations || {}
    );

    res.json(result);
  } catch (error) {
    console.error('Create from template error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create event'
    });
  }
});

/**
 * POST /api/calendar/events/recurring
 * Create recurring event
 */
router.post('/events/recurring', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { summary, description, startTime, duration, frequency, count, colorId } = req.body;

    if (!summary || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'summary and startTime are required'
      });
    }

    const result = await calendarTool.createRecurringEvent(
      req.calendarTokens,
      { summary, description, startTime, duration, colorId },
      frequency || 'DAILY',
      count || 30
    );

    res.json(result);
  } catch (error) {
    console.error('Create recurring event error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create recurring event'
    });
  }
});

/**
 * POST /api/calendar/routine
 * Schedule a daily routine
 */
router.post('/routine', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { routineType, time, durationDays } = req.body;

    if (!routineType || !time) {
      return res.status(400).json({
        success: false,
        message: 'routineType and time are required'
      });
    }

    const result = await calendarTool.scheduleDailyRoutine(
      req.calendarTokens,
      routineType,
      time,
      durationDays || 30
    );

    res.json({
      ...result,
      message: `${routineType} scheduled daily at ${time}`
    });
  } catch (error) {
    console.error('Schedule routine error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to schedule routine'
    });
  }
});

/**
 * PATCH /api/calendar/events/:eventId
 * Update an event
 */
router.patch('/events/:eventId', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { eventId } = req.params;
    const updates = req.body;

    const result = await calendarTool.updateEvent(req.calendarTokens, eventId, updates);
    res.json(result);
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update event'
    });
  }
});

/**
 * DELETE /api/calendar/events/:eventId
 * Delete an event
 */
router.delete('/events/:eventId', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { eventId } = req.params;
    const result = await calendarTool.deleteEvent(req.calendarTokens, eventId);
    res.json(result);
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete event'
    });
  }
});

/**
 * GET /api/calendar/templates
 * Get available event templates
 */
router.get('/templates', authenticateToken, (req, res) => {
  const templates = calendarTool.getTemplates();
  res.json({
    success: true,
    templates
  });
});

// ============ Quick Schedule Endpoints ============

/**
 * POST /api/calendar/quick/checkin
 * Quick schedule a mood check-in
 */
router.post('/quick/checkin', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { time } = req.body;
    const result = await calendarTool.scheduleCheckIn(req.calendarTokens, time);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to schedule check-in' });
  }
});

/**
 * POST /api/calendar/quick/worry-time
 * Quick schedule worry time
 */
router.post('/quick/worry-time', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { time } = req.body;
    const result = await calendarTool.scheduleWorryTime(req.calendarTokens, time);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to schedule worry time' });
  }
});

/**
 * POST /api/calendar/quick/self-care
 * Quick schedule self-care time
 */
router.post('/quick/self-care', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { time, description } = req.body;
    const result = await calendarTool.scheduleSelfCare(req.calendarTokens, time, description);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to schedule self-care' });
  }
});

/**
 * POST /api/calendar/quick/meal
 * Quick schedule meal reminder
 */
router.post('/quick/meal', authenticateToken, getCalendarTokens, async (req, res) => {
  try {
    const { time, mealType } = req.body;
    const result = await calendarTool.scheduleMeal(req.calendarTokens, time, mealType);
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to schedule meal' });
  }
});

module.exports = router;
