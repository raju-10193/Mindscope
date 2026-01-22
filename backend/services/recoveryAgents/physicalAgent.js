/**
 * Physical Cluster Agent
 *
 * Handles SNAM Criteria:
 * - C7: Sleep (Sleep disturbances)
 * - C8: Appetite (Changes in eating patterns)
 * - C9: Psychomotor (Slowed movement or restlessness)
 * - C10: Energy (Fatigue or low energy)
 *
 * This agent focuses on physical wellness, sleep hygiene,
 * nutrition, movement, and energy management.
 */

const BaseAgent = require('./baseAgent');
const physicalTools = require('./tools/physicalTools');

class PhysicalAgent extends BaseAgent {
  constructor() {
    super(
      'PhysicalAgent',
      [7, 8, 9, 10],  // C7-C10
      'physical wellness specialist focusing on sleep, nutrition, movement, and energy'
    );

    this.cluster = 'Physical';
    this.tools = physicalTools;

    // Interventions organized by criterion
    this.interventions = [
      // C7: Sleep interventions
      {
        level: 'light',
        title: 'Sleep Wind-Down Routine',
        description: 'Start a 30-minute wind-down routine before bed: dim lights, avoid screens, do something calming like reading or gentle stretching.',
        duration: '30 minutes before bed',
        criteria: [7]
      },
      {
        level: 'moderate',
        title: 'Sleep Hygiene Reset',
        description: 'Set a consistent wake time (even weekends). Limit caffeine after 2pm. Keep bedroom cool and dark. Use bed only for sleep.',
        duration: 'Daily practice',
        criteria: [7]
      },
      {
        level: 'intensive',
        title: 'Sleep Diary & Restriction',
        description: 'Track sleep for a week: bedtime, wake time, time asleep. If you can\'t sleep within 20 minutes, get up and do something calming, then return when sleepy.',
        duration: 'Ongoing tracking',
        criteria: [7]
      },

      // C8: Appetite interventions
      {
        level: 'light',
        title: 'Mindful Eating Moment',
        description: 'For one meal today, eat without distractions. Notice the colors, textures, and flavors. Take small bites and chew slowly.',
        duration: '15-20 minutes',
        criteria: [8]
      },
      {
        level: 'moderate',
        title: 'Regular Meal Structure',
        description: 'Plan 3 small meals and 2 snacks at set times today. Even if you\'re not hungry, have something small. Focus on easy, nutritious foods.',
        duration: 'Throughout day',
        criteria: [8]
      },
      {
        level: 'intensive',
        title: 'Nutrition Support Plan',
        description: 'Create a simple meal plan for the week. Stock easy-to-prepare foods. Set phone reminders for meals. Consider meal prep for difficult days.',
        duration: '30 minutes planning',
        criteria: [8]
      },

      // C9: Psychomotor interventions
      {
        level: 'light',
        title: 'Gentle Movement',
        description: 'Do 5 minutes of gentle stretching or slow walking. Focus on how your body feels, not on intensity. Any movement counts.',
        duration: '5 minutes',
        criteria: [9]
      },
      {
        level: 'moderate',
        title: 'Paced Activity',
        description: 'If you feel slowed down: Set small movement goals (walk to another room). If restless: Try progressive muscle relaxation or slow yoga.',
        duration: '10-15 minutes',
        criteria: [9]
      },
      {
        level: 'intensive',
        title: 'Movement Rhythm Restoration',
        description: 'Create a gentle daily movement routine: morning stretch (5 min), midday walk (10 min), evening relaxation (10 min). Start small and be consistent.',
        duration: '25 minutes total daily',
        criteria: [9]
      },

      // C10: Energy interventions
      {
        level: 'light',
        title: 'Energy Conservation',
        description: 'Identify your highest energy time today. Schedule your most important task then. Rest without guilt during low energy times.',
        duration: '5 minutes planning',
        criteria: [10]
      },
      {
        level: 'moderate',
        title: 'Energy Pacing Strategy',
        description: 'Use the "spoon theory": You have limited energy (spoons). Budget them wisely. Alternate activity with rest. Don\'t spend all spoons at once.',
        duration: 'Daily awareness',
        criteria: [10]
      },
      {
        level: 'intensive',
        title: 'Energy Restoration Protocol',
        description: 'Track energy levels every 2 hours today. Identify patterns and energy drains. Plan rest breaks before exhaustion. Celebrate small accomplishments.',
        duration: 'Throughout day',
        criteria: [10]
      },

      // Combined interventions
      {
        level: 'moderate',
        title: 'Physical Self-Care Checklist',
        description: 'Today, check off: Drank water, Ate something, Moved for 5 minutes, Took a rest break. Small steps matter.',
        duration: 'Throughout day',
        criteria: [7, 8, 9, 10]
      }
    ];

    // Check-in questions
    this.checkInQuestions = [
      // Sleep
      {
        text: 'How did you sleep last night?',
        quickResponses: ['Poorly', 'Interrupted', 'Okay', 'Well', 'Great'],
        criteria: [7]
      },
      {
        text: 'Did you have trouble falling asleep or staying asleep?',
        quickResponses: ['Both', 'Falling asleep', 'Staying asleep', 'Neither'],
        criteria: [7]
      },
      // Appetite
      {
        text: 'How has your appetite been today?',
        quickResponses: ['No appetite', 'Eating less', 'Normal', 'Eating more'],
        criteria: [8]
      },
      {
        text: 'Have you eaten any meals today?',
        quickResponses: ['Not yet', 'One small meal', 'A couple meals', 'Regular meals'],
        criteria: [8]
      },
      // Psychomotor
      {
        text: 'How does your body feel today - slowed down or restless?',
        quickResponses: ['Very slow', 'A bit sluggish', 'Normal', 'Restless', 'Very agitated'],
        criteria: [9]
      },
      // Energy
      {
        text: 'What\'s your energy level right now (1-10)?',
        quickResponses: ['1-2 (Exhausted)', '3-4 (Low)', '5-6 (Moderate)', '7-8 (Good)', '9-10 (High)'],
        criteria: [10]
      },
      {
        text: 'Have you been able to do what you needed to do today, energy-wise?',
        quickResponses: ['Not at all', 'Struggled a lot', 'Somewhat', 'Mostly yes'],
        criteria: [10]
      }
    ];
  }

  /**
   * Get intervention for specific criterion
   */
  getInterventionForCriterion(criterion, severityScore) {
    const criterionInterventions = this.interventions.filter(i => i.criteria.includes(criterion));
    return this.selectFromList(criterionInterventions, severityScore);
  }

  selectFromList(interventions, severityScore) {
    let level = 'light';
    if (severityScore >= 3) level = 'intensive';
    else if (severityScore >= 2) level = 'moderate';

    return interventions.find(i => i.level === level) || interventions[0];
  }

  /**
   * Override for cluster-aware task generation
   */
  async getInitialTask(userId, severityScore, criterion) {
    const intervention = this.getInterventionForCriterion(criterion, severityScore);

    const criterionNames = {
      7: 'Sleep',
      8: 'Appetite',
      9: 'Psychomotor',
      10: 'Energy'
    };

    return {
      type: 'initial',
      cluster: this.cluster,
      title: intervention.title,
      description: intervention.description,
      priority: this.getPriority(severityScore),
      estimatedDuration: intervention.duration,
      criterion: criterion,
      criterionName: criterionNames[criterion] || 'Physical'
    };
  }

  /**
   * Check for interconnected physical symptoms
   * Physical symptoms often affect each other
   */
  analyzePhysicalInterconnections(scores) {
    const interconnections = [];

    // Sleep affects energy
    if (scores[7] >= 2 && scores[10] >= 1) {
      interconnections.push({
        primary: 'Sleep',
        affects: 'Energy',
        note: 'Poor sleep is likely contributing to low energy. Prioritize sleep improvements.'
      });
    }

    // Appetite affects energy
    if (scores[8] >= 2 && scores[10] >= 1) {
      interconnections.push({
        primary: 'Appetite',
        affects: 'Energy',
        note: 'Irregular eating can worsen fatigue. Focus on regular, small meals.'
      });
    }

    // Energy affects psychomotor
    if (scores[10] >= 2 && scores[9] >= 1) {
      interconnections.push({
        primary: 'Energy',
        affects: 'Psychomotor',
        note: 'Low energy can cause slowed movement. Gentle activity may actually help.'
      });
    }

    return interconnections;
  }

  /**
   * Generate physical wellness plan
   */
  async generateWellnessPlan(userId, scores) {
    const plan = {
      cluster: this.cluster,
      criteria: {},
      interconnections: [],
      dailyPractices: [],
      weeklyGoals: []
    };

    const criterionNames = {
      7: 'Sleep',
      8: 'Appetite',
      9: 'Psychomotor',
      10: 'Energy'
    };

    // Analyze interconnections
    plan.interconnections = this.analyzePhysicalInterconnections(scores);

    // Add interventions for each criterion with score >= 1
    for (const [criterion, score] of Object.entries(scores)) {
      const c = parseInt(criterion);
      if (this.criteria.includes(c) && score >= 1) {
        plan.criteria[criterionNames[c]] = {
          score: score,
          intervention: this.getInterventionForCriterion(c, score)
        };
      }
    }

    // Daily practices based on severity
    const maxScore = Math.max(...this.criteria.map(c => scores[c] || 0));

    if (maxScore >= 2) {
      plan.dailyPractices = [
        'Consistent wake time (even if sleep was poor)',
        'Eat something within 2 hours of waking',
        '5 minutes of gentle movement',
        'Hydrate: aim for 6-8 glasses of water',
        'One scheduled rest break'
      ];
    } else {
      plan.dailyPractices = [
        'Maintain regular sleep/wake times',
        'Eat at regular intervals',
        'Include some movement each day'
      ];
    }

    plan.weeklyGoals = [
      'Track sleep patterns for 7 days',
      'Establish one consistent healthy habit',
      'Notice energy patterns and plan accordingly'
    ];

    return plan;
  }

  /**
   * Get combined physical check-in
   */
  async generatePhysicalCheckIn() {
    return {
      type: 'physical_checkin',
      cluster: this.cluster,
      message: 'Let\'s do a quick physical check-in.',
      questions: [
        { area: 'Sleep', question: 'How did you sleep? (1-10)' },
        { area: 'Appetite', question: 'Have you eaten today? (Yes/No/Some)' },
        { area: 'Energy', question: 'Energy level right now? (1-10)' },
        { area: 'Movement', question: 'Have you moved your body today? (Yes/No)' }
      ]
    };
  }

  // ============ Tool Integration Methods ============

  /**
   * Log sleep entry using physicalTools
   */
  async logSleep(params, context = {}) {
    return this.tools.logSleep(params, context);
  }

  /**
   * Get wind-down routine
   */
  getWindDownRoutine(params = {}) {
    return this.tools.getWindDownRoutine(params);
  }

  /**
   * Schedule sleep reminders
   */
  async scheduleSleepReminders(params, context = {}) {
    return this.tools.scheduleSleepReminders(params, context);
  }

  /**
   * Get activity suggestions based on energy level
   */
  getActivityForEnergy(params = {}) {
    return this.tools.getActivityForEnergy(params);
  }

  /**
   * Get meal suggestion based on appetite and energy
   */
  async getMealSuggestion(params, context = {}) {
    return this.tools.getMealSuggestion(params, context);
  }

  /**
   * Get depression-friendly enhanced recipe
   */
  async getEnhancedRecipe(params, context = {}) {
    return this.tools.getEnhancedRecipe(params, context);
  }

  /**
   * Find healthy restaurants nearby
   */
  async findNearbyFood(params, context = {}) {
    return this.tools.findNearbyFood(params, context);
  }

  /**
   * Schedule hydration reminders
   */
  async scheduleHydrationReminders(params, context = {}) {
    return this.tools.scheduleHydrationReminders(params, context);
  }

  /**
   * Schedule medication reminder
   */
  async scheduleMedicationReminder(params, context = {}) {
    return this.tools.scheduleMedicationReminder(params, context);
  }

  /**
   * Get psychomotor support suggestions
   */
  getPsychomotorSupport(params = {}) {
    return this.tools.getPsychomotorSupport(params);
  }

  /**
   * Get daily physical wellness summary
   */
  async getDailySummary(params, context = {}) {
    return this.tools.getDailySummary(params, context);
  }
}

module.exports = new PhysicalAgent();
