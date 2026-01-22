/**
 * Activity Cluster Agent
 *
 * Handles SNAM Criteria:
 * - C11: Functioning (Difficulty with daily tasks)
 *
 * This agent focuses on daily functioning, task completion,
 * behavioral activation, and maintaining routines.
 */

const BaseAgent = require('./baseAgent');
const activityTools = require('./tools/activityTools');

class ActivityFunctioningAgent extends BaseAgent {
  constructor() {
    super(
      'ActivityFunctioningAgent',
      [11],  // C11: Functioning
      'activity and functioning specialist focusing on daily tasks and routines'
    );

    this.cluster = 'Activity';
    this.tools = activityTools;

    // Interventions for functioning/daily tasks
    this.interventions = [
      // Light interventions (score 1)
      {
        level: 'light',
        title: 'One Thing Today',
        description: 'Pick ONE small task to complete today. It can be as simple as making your bed, washing a dish, or sending a text. Celebrate completing it.',
        duration: '5-10 minutes',
        criteria: [11]
      },
      {
        level: 'light',
        title: 'Task Chunking',
        description: 'Take one task that feels overwhelming. Break it into 3 tiny steps. Do just the first step today. That\'s enough.',
        duration: '10 minutes',
        criteria: [11]
      },

      // Moderate interventions (score 2)
      {
        level: 'moderate',
        title: 'Minimum Viable Day',
        description: 'Define your "minimum viable day" - the absolute basics: Get out of bed, eat something, do one self-care task. Everything else is a bonus.',
        duration: 'Daily mindset',
        criteria: [11]
      },
      {
        level: 'moderate',
        title: 'Behavioral Activation Schedule',
        description: 'Plan 3 activities for tomorrow: 1 necessary task, 1 pleasurable activity, 1 social interaction (even brief). Write specific times.',
        duration: '15 minutes planning',
        criteria: [11]
      },
      {
        level: 'moderate',
        title: 'Task Pairing',
        description: 'Pair a difficult task with something pleasant. Listen to music while cleaning, call a friend while walking, reward yourself after completing a task.',
        duration: 'Varies',
        criteria: [11]
      },

      // Intensive interventions (score 3)
      {
        level: 'intensive',
        title: 'Structured Daily Routine',
        description: 'Create a simple hourly schedule for tomorrow with built-in flexibility. Include: Wake time, meals, one task block, rest periods, and bedtime. Follow it loosely.',
        duration: '20 minutes planning',
        criteria: [11]
      },
      {
        level: 'intensive',
        title: 'Support System Activation',
        description: 'Identify one person who can help with a specific task this week. Ask for help with ONE thing. Accepting help is a strength, not weakness.',
        duration: '10 minutes',
        criteria: [11]
      },
      {
        level: 'intensive',
        title: 'Functioning Baseline Reset',
        description: 'For this week, focus ONLY on basics: personal hygiene, eating, and sleeping. Let go of other expectations temporarily. Rebuilding starts with foundation.',
        duration: 'Weekly focus',
        criteria: [11]
      }
    ];

    // Check-in questions
    this.checkInQuestions = [
      {
        text: 'How has your ability to get things done been today?',
        quickResponses: ['Very difficult', 'Struggled a lot', 'Managed some things', 'Okay', 'Pretty productive'],
        criteria: [11]
      },
      {
        text: 'What\'s ONE thing you were able to accomplish today, no matter how small?',
        quickResponses: null,  // Open-ended
        criteria: [11]
      },
      {
        text: 'Are there tasks piling up that feel overwhelming?',
        quickResponses: ['Yes, many', 'A few things', 'Not really', 'No'],
        criteria: [11]
      },
      {
        text: 'Have you been able to take care of basic self-care today (eating, hygiene)?',
        quickResponses: ['Not really', 'Partly', 'Mostly', 'Yes'],
        criteria: [11]
      },
      {
        text: 'What\'s the smallest step you could take right now toward something on your mind?',
        quickResponses: null,  // Open-ended
        criteria: [11]
      },
      {
        text: 'Do you have support from anyone with daily tasks?',
        quickResponses: ['No support', 'Could ask but haven\'t', 'Some help', 'Good support'],
        criteria: [11]
      }
    ];

    // Task categories for behavioral activation
    this.taskCategories = {
      selfCare: [
        'Brush teeth',
        'Take a shower',
        'Change clothes',
        'Eat a meal',
        'Drink water',
        'Take medications'
      ],
      household: [
        'Make bed',
        'Wash one dish',
        'Take out trash',
        'Do one load of laundry',
        'Wipe one surface',
        'Open curtains/blinds'
      ],
      social: [
        'Send a text to someone',
        'Reply to a message',
        'Say hi to a neighbor',
        'Call a family member',
        'Join an online community briefly'
      ],
      productive: [
        'Check one email',
        'Pay one bill',
        'Make one appointment',
        'Write a short list',
        'Organize one drawer'
      ],
      pleasurable: [
        'Listen to one song',
        'Step outside for 2 minutes',
        'Watch something funny',
        'Pet an animal',
        'Look at nature/photos'
      ]
    };
  }

  /**
   * Override for cluster-aware task generation
   */
  async getInitialTask(userId, severityScore, criterion) {
    const intervention = this.selectIntervention(severityScore);

    return {
      type: 'initial',
      cluster: this.cluster,
      title: intervention.title,
      description: intervention.description,
      priority: this.getPriority(severityScore),
      estimatedDuration: intervention.duration,
      criterion: criterion,
      criterionName: 'Functioning',
      suggestedTasks: this.getSuggestedMicroTasks(severityScore)
    };
  }

  /**
   * Get micro-task suggestions based on severity
   */
  getSuggestedMicroTasks(severityScore) {
    if (severityScore >= 3) {
      // Very small, basic tasks
      return {
        category: 'basics',
        tasks: [
          this.taskCategories.selfCare[0],  // Brush teeth
          this.taskCategories.selfCare[3],  // Eat a meal
          this.taskCategories.household[5]  // Open curtains
        ]
      };
    } else if (severityScore >= 2) {
      // Small, achievable tasks
      return {
        category: 'small_wins',
        tasks: [
          this.taskCategories.selfCare[Math.floor(Math.random() * this.taskCategories.selfCare.length)],
          this.taskCategories.household[Math.floor(Math.random() * this.taskCategories.household.length)],
          this.taskCategories.pleasurable[Math.floor(Math.random() * this.taskCategories.pleasurable.length)]
        ]
      };
    } else {
      // Mix of task types
      return {
        category: 'balanced',
        tasks: [
          this.taskCategories.productive[Math.floor(Math.random() * this.taskCategories.productive.length)],
          this.taskCategories.social[Math.floor(Math.random() * this.taskCategories.social.length)],
          this.taskCategories.pleasurable[Math.floor(Math.random() * this.taskCategories.pleasurable.length)]
        ]
      };
    }
  }

  /**
   * Generate behavioral activation plan
   */
  async generateActivationPlan(userId, functioningScore) {
    const plan = {
      cluster: this.cluster,
      score: functioningScore,
      approach: '',
      dailyGoals: [],
      microTasks: [],
      rewards: []
    };

    if (functioningScore >= 3) {
      plan.approach = 'Baseline recovery - focus only on essentials';
      plan.dailyGoals = [
        'Complete basic self-care (any form)',
        'Eat at least one meal',
        'Rest when needed without guilt'
      ];
      plan.microTasks = this.taskCategories.selfCare.slice(0, 3);
      plan.rewards = ['Acknowledge any effort as success', 'Rest is productive'];
    } else if (functioningScore >= 2) {
      plan.approach = 'Gentle activation - small steps with support';
      plan.dailyGoals = [
        'Complete self-care routine',
        'Accomplish one household task',
        'Include one pleasant activity'
      ];
      plan.microTasks = [
        ...this.taskCategories.selfCare.slice(0, 2),
        ...this.taskCategories.household.slice(0, 2),
        this.taskCategories.pleasurable[0]
      ];
      plan.rewards = ['Small treat after tasks', 'Break time earned'];
    } else {
      plan.approach = 'Maintenance and growth';
      plan.dailyGoals = [
        'Maintain routines',
        'Complete necessary tasks',
        'Include social and pleasurable activities'
      ];
      plan.microTasks = [
        ...this.taskCategories.productive.slice(0, 2),
        ...this.taskCategories.social.slice(0, 2)
      ];
      plan.rewards = ['Celebrate completing your list', 'Plan something enjoyable'];
    }

    return plan;
  }

  /**
   * Generate functioning wellness plan
   */
  async generateWellnessPlan(userId, scores) {
    const functioningScore = scores[11] || 0;

    const plan = {
      cluster: this.cluster,
      criteria: {
        Functioning: {
          score: functioningScore,
          intervention: this.selectIntervention(functioningScore)
        }
      },
      activationPlan: await this.generateActivationPlan(userId, functioningScore),
      dailyPractices: [],
      weeklyGoals: []
    };

    // Daily practices based on severity
    if (functioningScore >= 2) {
      plan.dailyPractices = [
        'Identify ONE must-do task each morning',
        'Break tasks into tiny steps',
        'Celebrate any completion',
        'Accept help when offered',
        'Include one pleasant activity'
      ];
    } else {
      plan.dailyPractices = [
        'Maintain your routine',
        'Plan tasks the night before',
        'Balance work with rest'
      ];
    }

    plan.weeklyGoals = [
      'Track tasks completed (not tasks remaining)',
      'Ask for help with one thing',
      'Identify patterns in productive times'
    ];

    return plan;
  }

  /**
   * Connect functioning to other clusters
   * Poor functioning often results from issues in other clusters
   */
  analyzeRootCauses(allScores) {
    const causes = [];

    // Low energy (C10) affects functioning
    if (allScores[10] >= 2) {
      causes.push({
        source: 'Physical (Energy)',
        impact: 'Low energy makes tasks feel impossible',
        suggestion: 'Coordinate with Physical cluster for energy management'
      });
    }

    // Poor concentration (C4) affects task completion
    if (allScores[4] >= 2) {
      causes.push({
        source: 'Cognitive (Concentration)',
        impact: 'Difficulty focusing makes tasks take longer',
        suggestion: 'Use shorter task blocks, reduce cognitive load'
      });
    }

    // Low mood (C1) reduces motivation
    if (allScores[1] >= 2) {
      causes.push({
        source: 'Emotional (Mood)',
        impact: 'Low mood reduces motivation to do anything',
        suggestion: 'Start with pleasurable tasks to build momentum'
      });
    }

    // Sleep issues (C7) affect daytime functioning
    if (allScores[7] >= 2) {
      causes.push({
        source: 'Physical (Sleep)',
        impact: 'Poor sleep impairs daytime functioning',
        suggestion: 'Prioritize sleep improvements, adjust task expectations'
      });
    }

    return causes;
  }

  // ============ Tool Integration Methods ============

  /**
   * Break down a task into manageable micro-steps
   */
  async breakdownTask(params, context = {}) {
    return this.tools.breakdownTask(params, context);
  }

  /**
   * Get behavioral activation suggestions
   */
  async getBehavioralActivation(params, context = {}) {
    return this.tools.getBehavioralActivation(params, context);
  }

  /**
   * Schedule an activity with reminder
   */
  async scheduleActivity(params, context = {}) {
    return this.tools.scheduleActivity(params, context);
  }

  /**
   * Get routine template
   */
  getRoutineTemplate(params = {}) {
    return this.tools.getRoutineTemplate(params);
  }

  /**
   * Build custom routine
   */
  async buildCustomRoutine(params, context = {}) {
    return this.tools.buildCustomRoutine(params, context);
  }

  /**
   * Log completed activity and celebrate
   */
  async logActivityCompletion(params, context = {}) {
    return this.tools.logActivityCompletion(params, context);
  }

  /**
   * Get task for current energy
   */
  getTaskForEnergy(params = {}) {
    return this.tools.getTaskForEnergy(params);
  }

  /**
   * Get minimum viable day plan
   */
  getMinimumViableDay(params = {}) {
    return this.tools.getMinimumViableDay(params);
  }
}

module.exports = new ActivityFunctioningAgent();
