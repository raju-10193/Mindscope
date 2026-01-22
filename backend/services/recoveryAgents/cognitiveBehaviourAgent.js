/**
 * Knowing/Understanding and Behaviour Cluster Agent
 *
 * Handles SNAM Criteria:
 * - C3: Self-worth (Feelings of worthlessness or guilt)
 * - C4: Concentration (Difficulty focusing or making decisions)
 * - C5: Worry/Anxiety (Excessive worry or nervousness)
 * - C6: Scary Thoughts (Thoughts of self-harm - CRITICAL)
 *
 * This agent focuses on cognitive patterns, self-perception,
 * anxiety management, and safety monitoring.
 */

const BaseAgent = require('./baseAgent');
const cognitiveTools = require('./tools/cognitiveTools');

class CognitiveBehaviourAgent extends BaseAgent {
  constructor() {
    super(
      'CognitiveBehaviourAgent',
      [3, 4, 5, 6],  // C3-C6
      'cognitive wellness specialist focusing on thoughts, beliefs, and coping strategies'
    );

    this.cluster = 'Knowing/Understanding and Behaviour';
    this.tools = cognitiveTools;

    // Interventions organized by criterion
    this.interventions = [
      // C3: Self-worth interventions
      {
        level: 'light',
        title: 'Self-Compassion Moment',
        description: 'Place your hand on your heart and say to yourself: "This is a moment of difficulty. Difficulty is part of life. May I be kind to myself."',
        duration: '2 minutes',
        criteria: [3]
      },
      {
        level: 'moderate',
        title: 'Cognitive Restructuring',
        description: 'Write down one negative thought about yourself. Now ask: "What evidence supports this? What evidence contradicts it? What would I tell a friend thinking this?"',
        duration: '10 minutes',
        criteria: [3]
      },
      {
        level: 'intensive',
        title: 'Self-Worth Inventory',
        description: 'List 5 qualities you have, 3 things you\'ve accomplished (any size), and 2 ways you\'ve helped others. Read this list every morning and evening.',
        duration: '15 minutes initial, 2 minutes daily',
        criteria: [3]
      },

      // C4: Concentration interventions
      {
        level: 'light',
        title: 'Focus Reset',
        description: 'Take 3 deep breaths, then focus on one small task for just 5 minutes. Use a timer. When your mind wanders, gently return to the task.',
        duration: '5-7 minutes',
        criteria: [4]
      },
      {
        level: 'moderate',
        title: 'Pomodoro Technique',
        description: 'Work in 15-minute focused blocks followed by 5-minute breaks. Start with just 2-3 blocks today. Remove distractions during focus time.',
        duration: '1 hour total',
        criteria: [4]
      },
      {
        level: 'intensive',
        title: 'Cognitive Load Reduction',
        description: 'Break down any decisions into yes/no choices. Write everything down instead of holding it in memory. Create a simple daily checklist with only 3 must-do items.',
        duration: '20 minutes planning',
        criteria: [4]
      },

      // C5: Worry/Anxiety interventions
      {
        level: 'light',
        title: 'Grounding Exercise (5-4-3-2-1)',
        description: 'Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, and 1 you can taste. This anchors you to the present.',
        duration: '3-5 minutes',
        criteria: [5]
      },
      {
        level: 'moderate',
        title: 'Worry Time',
        description: 'Schedule 15 minutes today as "worry time." Write down all worries during this time. Outside worry time, remind yourself "I\'ll think about this during worry time."',
        duration: '15 minutes scheduled',
        criteria: [5]
      },
      {
        level: 'intensive',
        title: 'Anxiety Action Plan',
        description: 'Create a worry ladder: List your worries from least to most distressing. For the smallest worry, write one small action you can take. Focus only on actionable worries.',
        duration: '25 minutes',
        criteria: [5]
      },

      // C6: Scary Thoughts interventions (CRITICAL - Safety focused)
      {
        level: 'light',
        title: 'Safety Check-In',
        description: 'Remind yourself: These thoughts don\'t define you. Reach out to someone you trust today, even just to say hello. You are not alone.',
        duration: '5 minutes',
        criteria: [6],
        isCritical: true
      },
      {
        level: 'moderate',
        title: 'Safety Planning',
        description: 'Write down: 1) Warning signs that a crisis may be developing, 2) Coping strategies that work for you, 3) People and places that provide distraction, 4) People you can call for help.',
        duration: '20 minutes',
        criteria: [6],
        isCritical: true
      },
      {
        level: 'intensive',
        title: 'Crisis Resource Connection',
        description: 'IMPORTANT: Please reach out to a mental health professional or crisis line. Save these numbers: 988 (Suicide Prevention), Text HOME to 741741 (Crisis Text Line). You deserve support.',
        duration: 'Immediate',
        criteria: [6],
        isCritical: true,
        requiresEscalation: true
      }
    ];

    // Check-in questions
    this.checkInQuestions = [
      // Self-worth
      {
        text: 'How have you been feeling about yourself today?',
        quickResponses: ['Very critical', 'Somewhat negative', 'Neutral', 'Okay', 'Good'],
        criteria: [3]
      },
      {
        text: 'Have you noticed any harsh self-talk today? What did you say to yourself?',
        quickResponses: null,
        criteria: [3]
      },
      // Concentration
      {
        text: 'How has your ability to focus been today?',
        quickResponses: ['Very difficult', 'Challenging', 'Okay', 'Pretty good'],
        criteria: [4]
      },
      {
        text: 'Have you been able to make decisions easily today?',
        quickResponses: ['No, very hard', 'Struggled some', 'Mostly okay', 'Yes, fine'],
        criteria: [4]
      },
      // Worry/Anxiety
      {
        text: 'How would you rate your anxiety level right now (1-10)?',
        quickResponses: ['1-3 (Low)', '4-5 (Mild)', '6-7 (Moderate)', '8-10 (High)'],
        criteria: [5]
      },
      {
        text: 'What\'s been on your mind the most today?',
        quickResponses: null,
        criteria: [5]
      },
      // Scary thoughts (handled carefully)
      {
        text: 'How are you feeling in terms of safety and hope today?',
        quickResponses: ['Struggling', 'Having some hard moments', 'Okay', 'Feeling safer'],
        criteria: [6],
        isSensitive: true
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
      3: 'Self-worth',
      4: 'Concentration',
      5: 'Worry/Anxiety',
      6: 'Scary Thoughts'
    };

    const task = {
      type: 'initial',
      cluster: this.cluster,
      title: intervention.title,
      description: intervention.description,
      priority: criterion === 6 ? 'critical' : this.getPriority(severityScore),
      estimatedDuration: intervention.duration,
      criterion: criterion,
      criterionName: criterionNames[criterion] || 'Cognitive',
      isCritical: intervention.isCritical || false,
      requiresEscalation: intervention.requiresEscalation || false
    };

    // Add crisis resources for C6
    if (criterion === 6 && severityScore >= 2) {
      task.crisisResources = {
        lifeline: '988',
        textLine: 'Text HOME to 741741',
        emergency: '911'
      };
    }

    return task;
  }

  /**
   * Check if any criteria require immediate attention
   */
  checkForCriticalState(criteriaScores) {
    // C6 (Scary Thoughts) with score >= 2 is critical
    if (criteriaScores[6] >= 2) {
      return {
        isCritical: true,
        criterion: 6,
        message: 'We notice you may be having difficult thoughts. Your safety matters. Please consider reaching out to a crisis line: 988',
        resources: {
          lifeline: '988',
          textLine: 'Text HOME to 741741'
        }
      };
    }
    return { isCritical: false };
  }

  /**
   * Generate cognitive wellness plan
   */
  async generateWellnessPlan(userId, scores) {
    const plan = {
      cluster: this.cluster,
      criteria: {},
      dailyPractices: [],
      weeklyGoals: [],
      criticalAlert: null
    };

    const criterionNames = {
      3: 'Self-worth',
      4: 'Concentration',
      5: 'Worry/Anxiety',
      6: 'Scary Thoughts'
    };

    // Check for critical state first
    const criticalCheck = this.checkForCriticalState(scores);
    if (criticalCheck.isCritical) {
      plan.criticalAlert = criticalCheck;
    }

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

    // Daily practices
    const maxScore = Math.max(...Object.values(scores).filter((_, i) => this.criteria.includes(parseInt(Object.keys(scores)[i]))));

    if (maxScore >= 2) {
      plan.dailyPractices = [
        'Morning grounding exercise (5-4-3-2-1)',
        'One self-compassion moment',
        'Scheduled worry time (15 min)',
        'Evening reflection: one thing you handled well'
      ];
    } else {
      plan.dailyPractices = [
        'Notice and challenge one negative thought',
        'Practice one focus exercise'
      ];
    }

    plan.weeklyGoals = [
      'Identify recurring thought patterns',
      'Practice at least 3 grounding exercises',
      'Reach out to someone supportive'
    ];

    return plan;
  }

  // ============ Tool Integration Methods ============

  /**
   * Get crisis resources (CRITICAL - always available)
   */
  getCrisisResources(params = {}) {
    return this.tools.getCrisisResources(params);
  }

  /**
   * Reframe a negative thought using LLM
   */
  async reframeThought(params, context = {}) {
    return this.tools.reframeThought(params, context);
  }

  /**
   * Get grounding exercise
   */
  getGroundingExercise(params = {}) {
    return this.tools.getGroundingExercise(params);
  }

  /**
   * Process a worry with structured approach
   */
  async processWorry(params, context = {}) {
    return this.tools.processWorry(params, context);
  }

  /**
   * Schedule worry time
   */
  async scheduleWorryTime(params, context = {}) {
    return this.tools.scheduleWorryTime(params, context);
  }

  /**
   * Get self-worth exercise
   */
  async getSelfWorthExercise(params = {}) {
    return this.tools.getSelfWorthExercise(params);
  }

  /**
   * Start concentration timer with breaks
   */
  async startConcentrationTimer(params, context = {}) {
    return this.tools.startConcentrationTimer(params, context);
  }

  /**
   * Process scary/intrusive thoughts (SENSITIVE)
   */
  async processScaryThought(params, context = {}) {
    return this.tools.processScaryThought(params, context);
  }

  /**
   * Get all cognitive distortions info
   */
  getCognitiveDistortions() {
    return this.tools.getCognitiveDistortions();
  }
}

module.exports = new CognitiveBehaviourAgent();
