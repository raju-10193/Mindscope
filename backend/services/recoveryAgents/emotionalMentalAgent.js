/**
 * Emotional/Mental Cluster Agent
 *
 * Handles SNAM Criteria:
 * - C1: Mood (Feeling sad or empty)
 * - C2: Interest/Enjoyment (Loss of interest in activities)
 *
 * This agent focuses on emotional well-being, mood regulation,
 * and re-engaging with pleasurable activities.
 */

const BaseAgent = require('./baseAgent');
const emotionalTools = require('./tools/emotionalTools');

class EmotionalMentalAgent extends BaseAgent {
  constructor() {
    super(
      'EmotionalMentalAgent',
      [1, 2],  // C1: Mood, C2: Interest/Enjoyment
      'emotional wellness specialist focusing on mood and engagement'
    );

    this.cluster = 'Emotional/Mental';
    this.tools = emotionalTools;

    // Interventions for mood and interest issues
    this.interventions = [
      // Light interventions (score 1)
      {
        level: 'light',
        title: 'Mood Awareness Practice',
        description: 'Take a moment to notice your current mood without judgment. Rate it on a scale of 1-10 and write one word to describe it.',
        duration: '2 minutes',
        criteria: [1]
      },
      {
        level: 'light',
        title: 'Micro-Joy Activity',
        description: 'Do one small thing that used to bring you joy, even for just 5 minutes. It could be listening to a favorite song, looking at photos, or stepping outside.',
        duration: '5 minutes',
        criteria: [2]
      },
      // Moderate interventions (score 2)
      {
        level: 'moderate',
        title: 'Gratitude Reflection',
        description: 'Write down three things you\'re grateful for today, no matter how small. This helps shift focus from negative to positive aspects of life.',
        duration: '5-10 minutes',
        criteria: [1]
      },
      {
        level: 'moderate',
        title: 'Behavioral Activation',
        description: 'Plan one activity for today that involves some form of engagement - a short walk, calling a friend, or working on a hobby. Schedule a specific time.',
        duration: '15-30 minutes',
        criteria: [2]
      },
      {
        level: 'moderate',
        title: 'Mood Tracking Journal',
        description: 'Record your mood at three different times today (morning, afternoon, evening). Note what you were doing and any patterns you notice.',
        duration: '10 minutes total',
        criteria: [1, 2]
      },
      // Intensive interventions (score 3)
      {
        level: 'intensive',
        title: 'Structured Daily Mood Log',
        description: 'Use a structured mood diary: Record time, mood (1-10), situation, thoughts, and one positive action you can take. Do this every 2-3 hours.',
        duration: 'Throughout the day',
        criteria: [1]
      },
      {
        level: 'intensive',
        title: 'Activity Scheduling',
        description: 'Create a schedule for tomorrow with at least 3 planned activities: one for self-care, one social (even brief), and one accomplishment (any size). Commit to following through.',
        duration: '20 minutes planning',
        criteria: [2]
      },
      {
        level: 'intensive',
        title: 'Emotion Regulation Practice',
        description: 'Practice the TIPP skill: Temperature (cold water on face), Intense exercise (60 seconds), Paced breathing, and Progressive muscle relaxation.',
        duration: '15 minutes',
        criteria: [1]
      }
    ];

    // Check-in questions for emotional/mental wellness
    this.checkInQuestions = [
      {
        text: 'How would you describe your mood right now, in one or two words?',
        quickResponses: ['Heavy', 'Low', 'Okay', 'Better', 'Good'],
        criteria: [1]
      },
      {
        text: 'On a scale of 1-10, how motivated do you feel to do activities today?',
        quickResponses: ['1-3 (Very low)', '4-5 (Low)', '6-7 (Moderate)', '8-10 (Good)'],
        criteria: [2]
      },
      {
        text: 'Have you been able to enjoy anything today, even briefly?',
        quickResponses: ['Not really', 'A little bit', 'Yes, somewhat', 'Yes, definitely'],
        criteria: [2]
      },
      {
        text: 'What\'s one thing that brought you even a small moment of calm or peace recently?',
        quickResponses: null,  // Open-ended
        criteria: [1, 2]
      },
      {
        text: 'How long have you felt this way today?',
        quickResponses: ['All day', 'Most of the day', 'On and off', 'Just now'],
        criteria: [1]
      },
      {
        text: 'Is there something you used to enjoy that you\'d be willing to try, even for a few minutes?',
        quickResponses: ['Music', 'Walking', 'Reading', 'Talking to someone', 'Something else'],
        criteria: [2]
      }
    ];
  }

  /**
   * Get intervention specifically for mood (C1)
   */
  getMoodIntervention(severityScore) {
    const moodInterventions = this.interventions.filter(i => i.criteria.includes(1));
    return this.selectFromList(moodInterventions, severityScore);
  }

  /**
   * Get intervention specifically for interest/enjoyment (C2)
   */
  getInterestIntervention(severityScore) {
    const interestInterventions = this.interventions.filter(i => i.criteria.includes(2));
    return this.selectFromList(interestInterventions, severityScore);
  }

  /**
   * Select intervention from a filtered list based on severity
   */
  selectFromList(interventions, severityScore) {
    let level = 'light';
    if (severityScore >= 3) level = 'intensive';
    else if (severityScore >= 2) level = 'moderate';

    return interventions.find(i => i.level === level) || interventions[0];
  }

  /**
   * Override to provide cluster-aware initial task
   */
  async getInitialTask(userId, severityScore, criterion) {
    let intervention;

    if (criterion === 1) {
      intervention = this.getMoodIntervention(severityScore);
    } else if (criterion === 2) {
      intervention = this.getInterestIntervention(severityScore);
    } else {
      intervention = this.selectIntervention(severityScore);
    }

    return {
      type: 'initial',
      cluster: this.cluster,
      title: intervention.title,
      description: intervention.description,
      priority: this.getPriority(severityScore),
      estimatedDuration: intervention.duration,
      criterion: criterion,
      criterionName: criterion === 1 ? 'Mood' : 'Interest/Enjoyment'
    };
  }

  /**
   * Generate combined emotional wellness plan
   */
  async generateWellnessPlan(userId, moodScore, interestScore) {
    const plan = {
      cluster: this.cluster,
      criteria: {
        mood: { score: moodScore, interventions: [] },
        interest: { score: interestScore, interventions: [] }
      },
      dailyPractices: [],
      weeklyGoals: []
    };

    // Add mood interventions if needed
    if (moodScore >= 1) {
      plan.criteria.mood.interventions.push(this.getMoodIntervention(moodScore));
    }

    // Add interest interventions if needed
    if (interestScore >= 1) {
      plan.criteria.interest.interventions.push(this.getInterestIntervention(interestScore));
    }

    // Daily practices based on combined severity
    const combinedSeverity = Math.max(moodScore, interestScore);
    if (combinedSeverity >= 2) {
      plan.dailyPractices = [
        'Morning mood check-in (rate 1-10)',
        'One planned enjoyable activity',
        'Evening gratitude reflection (3 things)'
      ];
    } else {
      plan.dailyPractices = [
        'Notice one positive moment each day',
        'Engage in one enjoyable activity'
      ];
    }

    // Weekly goals
    plan.weeklyGoals = [
      'Track mood patterns over the week',
      'Try at least 2 new or previously enjoyed activities',
      'Share feelings with someone you trust'
    ];

    return plan;
  }

  // ============ Tool Integration Methods ============

  /**
   * Track mood with context
   */
  async trackMood(params, context = {}) {
    return this.tools.trackMood(params, context);
  }

  /**
   * Get journaling prompt
   */
  async getJournalingPrompt(params, context = {}) {
    return this.tools.getJournalingPrompt(params, context);
  }

  /**
   * Process journal entry with LLM
   */
  async processJournalEntry(params, context = {}) {
    return this.tools.processJournalEntry(params, context);
  }

  /**
   * Generate gratitude exercise
   */
  async generateGratitudeExercise(params, context = {}) {
    return this.tools.generateGratitudeExercise(params, context);
  }

  /**
   * Schedule social connection reminder
   */
  async scheduleSocialReminder(params, context = {}) {
    return this.tools.scheduleSocialReminder(params, context);
  }

  /**
   * Get pleasant activity suggestions
   */
  async getPleasantActivitySuggestions(params, context = {}) {
    return this.tools.getPleasantActivitySuggestions(params, context);
  }

  /**
   * Analyze mood patterns
   */
  async analyzeMoodPatterns(params, context = {}) {
    return this.tools.analyzeMoodPatterns(params, context);
  }
}

module.exports = new EmotionalMentalAgent();
