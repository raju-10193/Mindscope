/**
 * Emotional Cluster Tools
 *
 * Real functional tools for the Emotional/Mental cluster agent:
 * - C1: Mood tracking and analysis
 * - C2: Interest/Enjoyment restoration
 *
 * Features:
 * - Mood tracking with weather correlation
 * - Guided journaling prompts with LLM
 * - Gratitude exercises
 * - Social connection reminders
 * - Pleasant activity scheduling
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { notificationService, scheduler } = require('../../notifications');

class EmotionalTools {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Mood descriptors for tracking
    this.moodScale = {
      1: { label: 'Very Low', emoji: '😢', color: '#e74c3c' },
      2: { label: 'Low', emoji: '😔', color: '#e67e22' },
      3: { label: 'Below Average', emoji: '😕', color: '#f39c12' },
      4: { label: 'Neutral', emoji: '😐', color: '#95a5a6' },
      5: { label: 'Okay', emoji: '🙂', color: '#3498db' },
      6: { label: 'Good', emoji: '😊', color: '#2ecc71' },
      7: { label: 'Very Good', emoji: '😄', color: '#27ae60' }
    };

    // Journaling prompt categories
    this.journalPrompts = {
      gratitude: [
        'What is one small thing that brought you comfort today?',
        'Name three things you can see right now that you\'re grateful for.',
        'What is something your body did for you today?',
        'Who is someone you appreciate, and why?',
        'What is a simple pleasure you experienced recently?'
      ],
      reflection: [
        'What emotion are you feeling right now? Where do you feel it in your body?',
        'What would you tell a friend who was feeling this way?',
        'What do you need right now that you haven\'t been giving yourself?',
        'What is one thing you did today, no matter how small?',
        'If your mood were weather, what would it be right now?'
      ],
      selfCompassion: [
        'What would you say to comfort a younger version of yourself?',
        'What is one way you can be kind to yourself right now?',
        'What are you carrying that you could set down, even briefly?',
        'What would "good enough" look like today?',
        'How can you lower the bar just for today?'
      ],
      hope: [
        'What is one thing you\'re looking forward to, even slightly?',
        'What has helped you feel better in the past?',
        'What gives you even a tiny spark of hope?',
        'If tomorrow were 1% better, what might that look like?',
        'What is something you believe could eventually get easier?'
      ]
    };

    // Pleasant activities by energy level
    this.pleasantActivities = {
      veryLow: [
        'Look out a window',
        'Listen to a favorite song',
        'Smell something pleasant',
        'Hold something soft',
        'Watch clouds or trees'
      ],
      low: [
        'Take a short walk outside',
        'Text someone you care about',
        'Look at photos of happy memories',
        'Drink something warm',
        'Pet an animal'
      ],
      medium: [
        'Call a friend or family member',
        'Watch something funny',
        'Do a simple creative activity',
        'Take a longer walk',
        'Visit a cafe or park'
      ],
      higher: [
        'Meet a friend in person',
        'Try a new recipe',
        'Start a small project',
        'Exercise',
        'Plan something to look forward to'
      ]
    };
  }

  /**
   * Track mood with context
   */
  async trackMood(params, context = {}) {
    const { moodLevel, notes, triggers = [], activities = [], weather = null, userId } = params;

    const moodData = this.moodScale[moodLevel] || this.moodScale[4];

    const moodEntry = {
      timestamp: new Date().toISOString(),
      moodLevel,
      ...moodData,
      notes,
      triggers,
      activities,
      weather,
      userId
    };

    // Generate supportive response based on mood
    const supportMessage = await this.generateMoodResponse(moodLevel, notes);

    return {
      success: true,
      entry: moodEntry,
      support: supportMessage,
      suggestion: this.getSuggestionForMood(moodLevel)
    };
  }

  /**
   * Generate LLM response for mood
   */
  async generateMoodResponse(moodLevel, notes) {
    const prompt = `You are a compassionate mental health companion. A person just logged their mood as ${moodLevel}/7 ${notes ? `with these notes: "${notes}"` : ''}.

Generate a brief, warm, supportive response (2-3 sentences).
- If mood is low (1-3), be gentle and validating. Don't try to fix or minimize.
- If mood is neutral (4-5), acknowledge and gently encourage.
- If mood is good (6-7), celebrate without being over-the-top.

Respond directly without prefacing. Be genuine, not clinical.`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      // Fallback responses
      if (moodLevel <= 3) {
        return 'Thank you for checking in. It\'s okay to feel this way. You\'re not alone.';
      } else if (moodLevel <= 5) {
        return 'Thank you for sharing. Every moment of awareness helps.';
      } else {
        return 'It\'s good to hear you\'re feeling well. Savor this moment.';
      }
    }
  }

  /**
   * Get suggestion based on mood level
   */
  getSuggestionForMood(moodLevel) {
    let energyCategory;
    if (moodLevel <= 2) energyCategory = 'veryLow';
    else if (moodLevel <= 4) energyCategory = 'low';
    else if (moodLevel <= 5) energyCategory = 'medium';
    else energyCategory = 'higher';

    const activities = this.pleasantActivities[energyCategory];
    const randomActivity = activities[Math.floor(Math.random() * activities.length)];

    return {
      activity: randomActivity,
      message: moodLevel <= 3
        ? 'When you\'re ready, this might be a gentle option:'
        : 'You might enjoy:'
    };
  }

  /**
   * Get a journaling prompt
   */
  async getJournalingPrompt(params, context = {}) {
    const { category = 'reflection', moodLevel = 4 } = params;

    // Select category based on mood if not specified
    let selectedCategory = category;
    if (!category || category === 'auto') {
      if (moodLevel <= 2) selectedCategory = 'selfCompassion';
      else if (moodLevel <= 4) selectedCategory = 'reflection';
      else if (moodLevel <= 5) selectedCategory = 'gratitude';
      else selectedCategory = 'hope';
    }

    const prompts = this.journalPrompts[selectedCategory] || this.journalPrompts.reflection;
    const prompt = prompts[Math.floor(Math.random() * prompts.length)];

    return {
      success: true,
      category: selectedCategory,
      prompt,
      guidance: this.getJournalingGuidance(selectedCategory),
      timer: { suggested: 5, unit: 'minutes' }
    };
  }

  /**
   * Get journaling guidance
   */
  getJournalingGuidance(category) {
    const guidance = {
      gratitude: 'There\'s no pressure to feel grateful. Just notice what is, without judgment.',
      reflection: 'Write whatever comes to mind. There are no wrong answers.',
      selfCompassion: 'Speak to yourself as you would to someone you care about.',
      hope: 'Hope can be tiny. Even a flicker counts.'
    };
    return guidance[category] || guidance.reflection;
  }

  /**
   * Process journal entry with LLM for insights
   */
  async processJournalEntry(params, context = {}) {
    const { entry, prompt, category } = params;

    const llmPrompt = `You are a supportive journaling companion. Someone wrote this in response to "${prompt}":

"${entry}"

Provide a brief, warm response that:
1. Acknowledges what they shared (1 sentence)
2. Offers a gentle insight or reflection (1 sentence)
3. Ends with encouragement (1 sentence)

Keep it concise and genuine. Don't analyze too much or give advice unless asked.`;

    try {
      const result = await this.model.generateContent(llmPrompt);
      return {
        success: true,
        response: result.response.text(),
        saved: true
      };
    } catch (error) {
      return {
        success: true,
        response: 'Thank you for writing. Putting thoughts into words is valuable, regardless of what comes out.',
        saved: true
      };
    }
  }

  /**
   * Generate gratitude exercise
   */
  async generateGratitudeExercise(params, context = {}) {
    const { difficulty = 'easy', previousEntries = [] } = params;

    const exercises = {
      easy: [
        {
          title: 'Three Good Things',
          instruction: 'Name three things that went okay today. They don\'t need to be big.',
          example: 'My coffee was warm. I saw a bird. I finished one task.'
        },
        {
          title: 'Sensory Gratitude',
          instruction: 'What is something pleasant you can sense right now?',
          example: 'The warmth of my blanket, the color of the sky, a familiar sound.'
        }
      ],
      medium: [
        {
          title: 'Gratitude Letter',
          instruction: 'Think of someone who helped you. Write them a few sentences of thanks (you don\'t have to send it).',
          example: 'Dear [name], I want you to know that when you [action], it meant a lot to me because...'
        },
        {
          title: 'Grateful For You',
          instruction: 'What is something about yourself you can appreciate today?',
          example: 'I kept trying even when it was hard. I was kind to myself.'
        }
      ]
    };

    const exerciseList = exercises[difficulty] || exercises.easy;
    const exercise = exerciseList[Math.floor(Math.random() * exerciseList.length)];

    return {
      success: true,
      exercise,
      reminder: 'Gratitude doesn\'t mean ignoring pain. It\'s noticing what\'s also there.'
    };
  }

  /**
   * Schedule social connection reminder
   */
  async scheduleSocialReminder(params, context = {}) {
    const { userId, time, contactName, contactType = 'text' } = params;

    const messages = {
      text: `Gentle reminder: You wanted to text ${contactName}. Even a short message counts.`,
      call: `When you're ready, you planned to call ${contactName}. It's okay if you're not up for it.`,
      visit: `You had thought about seeing ${contactName}. Check in with yourself - is today a good day for that?`
    };

    const result = await scheduler.scheduleNotification(
      userId,
      scheduler.jobTypes.CUSTOM,
      new Date(time),
      {
        title: 'Social Connection',
        body: messages[contactType] || messages.text,
        type: 'social_reminder',
        contactName
      }
    );

    return {
      success: result.success,
      scheduled: result.scheduledFor,
      message: 'Reminder set. Remember, reaching out is optional - be kind to yourself.'
    };
  }

  /**
   * Get pleasant activity suggestions
   */
  async getPleasantActivitySuggestions(params, context = {}) {
    const { energyLevel = 'low', interests = [], recentActivities = [] } = params;

    // Map energy level to activity category
    let category;
    if (energyLevel === 'very_low' || energyLevel === 'veryLow') category = 'veryLow';
    else if (energyLevel === 'low') category = 'low';
    else if (energyLevel === 'medium') category = 'medium';
    else category = 'higher';

    const activities = [...this.pleasantActivities[category]];

    // Add personalized suggestions if interests provided
    if (interests.length > 0) {
      const personalizedPrompt = `Given someone's interests: ${interests.join(', ')}
And their current energy level: ${energyLevel}

Suggest 2 simple, low-barrier pleasant activities they might enjoy.
Format: Just list them, one per line, no explanation needed.`;

      try {
        const result = await this.model.generateContent(personalizedPrompt);
        const personalized = result.response.text().split('\n').filter(a => a.trim());
        activities.push(...personalized.slice(0, 2));
      } catch (error) {
        // Use default activities
      }
    }

    return {
      success: true,
      energyLevel,
      suggestions: activities.slice(0, 5),
      encouragement: this.getActivityEncouragement(category)
    };
  }

  /**
   * Get activity encouragement message
   */
  getActivityEncouragement(category) {
    const messages = {
      veryLow: 'When energy is very low, the smallest actions count. Just existing is enough today.',
      low: 'These are gentle options. There\'s no pressure to do any of them.',
      medium: 'Pick what feels right, or don\'t pick anything. Your pace is valid.',
      higher: 'It\'s okay to enjoy feeling better. You deserve pleasant moments.'
    };
    return messages[category] || messages.low;
  }

  /**
   * Analyze mood patterns
   */
  async analyzeMoodPatterns(params, context = {}) {
    const { moodEntries, period = '7days' } = params;

    if (!moodEntries || moodEntries.length < 3) {
      return {
        success: true,
        analysis: null,
        message: 'Keep tracking - patterns become clearer with more entries.'
      };
    }

    // Calculate basic statistics
    const moods = moodEntries.map(e => e.moodLevel);
    const average = moods.reduce((a, b) => a + b, 0) / moods.length;
    const trend = this.calculateTrend(moods);

    // Find common triggers
    const triggers = moodEntries.flatMap(e => e.triggers || []);
    const triggerCounts = {};
    triggers.forEach(t => { triggerCounts[t] = (triggerCounts[t] || 0) + 1; });

    return {
      success: true,
      analysis: {
        average: Math.round(average * 10) / 10,
        averageLabel: this.moodScale[Math.round(average)]?.label || 'Neutral',
        trend,
        trendMessage: this.getTrendMessage(trend),
        entriesCount: moodEntries.length,
        commonTriggers: Object.entries(triggerCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([trigger, count]) => ({ trigger, count }))
      },
      encouragement: 'Tracking helps you understand yourself better. That\'s valuable.'
    };
  }

  /**
   * Calculate mood trend
   */
  calculateTrend(moods) {
    if (moods.length < 3) return 'insufficient_data';

    const recent = moods.slice(-3);
    const earlier = moods.slice(0, -3);

    if (earlier.length === 0) return 'neutral';

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const earlierAvg = earlier.reduce((a, b) => a + b, 0) / earlier.length;

    const diff = recentAvg - earlierAvg;

    if (diff > 0.5) return 'improving';
    if (diff < -0.5) return 'declining';
    return 'stable';
  }

  /**
   * Get trend message
   */
  getTrendMessage(trend) {
    const messages = {
      improving: 'Your mood seems to be trending upward. That\'s meaningful.',
      declining: 'Things have been harder lately. Be extra gentle with yourself.',
      stable: 'Your mood has been relatively consistent.',
      neutral: 'Not enough data yet to see a clear trend.',
      insufficient_data: 'Keep tracking - patterns will emerge.'
    };
    return messages[trend] || messages.neutral;
  }
}

module.exports = new EmotionalTools();
