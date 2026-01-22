/**
 * Activity Cluster Tools
 *
 * Real functional tools for the Activity/Functioning cluster agent:
 * - C11: Daily functioning support
 *
 * Features:
 * - Task breakdown assistant
 * - Behavioral activation scheduler
 * - Calendar event creation
 * - Progress celebration notifications
 * - Routine building
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { notificationService, scheduler } = require('../../notifications');

class ActivityTools {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Task difficulty levels
    this.difficultyLevels = {
      minimal: {
        description: 'Barely takes effort',
        examples: ['Drink water', 'Take a breath', 'Open curtains'],
        maxSteps: 1
      },
      easy: {
        description: 'Simple, short tasks',
        examples: ['Brush teeth', 'Send a text', 'Eat a snack'],
        maxSteps: 2
      },
      moderate: {
        description: 'Requires some effort',
        examples: ['Take a shower', 'Prepare a meal', 'Short walk'],
        maxSteps: 4
      },
      challenging: {
        description: 'Takes more energy',
        examples: ['Clean a room', 'Exercise', 'Work task'],
        maxSteps: 6
      }
    };

    // Routine templates
    this.routineTemplates = {
      morning: {
        minimal: ['Open eyes', 'Drink water', 'Acknowledge day started'],
        basic: ['Get out of bed', 'Use bathroom', 'Have breakfast', 'Get dressed'],
        full: ['Wake at set time', 'Stretch', 'Hygiene routine', 'Healthy breakfast', 'Review day\'s intentions']
      },
      evening: {
        minimal: ['Change clothes', 'Get in bed', 'Lights off'],
        basic: ['Wind down activity', 'Brush teeth', 'Prepare for bed', 'Set alarm'],
        full: ['Screen-free hour', 'Light stretching', 'Hygiene routine', 'Gratitude reflection', 'Consistent bedtime']
      },
      selfCare: {
        minimal: ['One minute of rest'],
        basic: ['Drink water', 'Step outside briefly', 'Check in with yourself'],
        full: ['Healthy meal', 'Physical activity', 'Social connection', 'Relaxation']
      }
    };

    // Celebration messages for accomplishments
    this.celebrations = {
      minimal: [
        'You did something. That counts.',
        'A small step is still a step.',
        'You showed up. That\'s meaningful.'
      ],
      small: [
        'Way to go! You completed something.',
        'Every task finished is progress.',
        'You\'re building momentum.'
      ],
      medium: [
        'That\'s a real accomplishment!',
        'Look at you getting things done!',
        'You should feel good about this.'
      ],
      large: [
        'Wow, that was significant! Well done!',
        'You tackled something challenging. Be proud.',
        'This is real progress. Celebrate it.'
      ]
    };
  }

  /**
   * Break down a task into manageable micro-steps
   */
  async breakdownTask(params, context = {}) {
    const { task, energyLevel = 'low', currentMood = 4 } = params;

    // Determine breakdown level based on energy and mood
    let targetSteps = 5;
    let stepSize = 'small';

    if (energyLevel === 'very_low' || energyLevel === 'veryLow' || currentMood <= 2) {
      targetSteps = 3;
      stepSize = 'tiny';
    } else if (energyLevel === 'low' || currentMood <= 4) {
      targetSteps = 4;
      stepSize = 'small';
    } else {
      targetSteps = 6;
      stepSize = 'moderate';
    }

    const prompt = `Break down this task into ${targetSteps} ${stepSize} steps for someone with ${energyLevel} energy:

Task: "${task}"

Requirements:
- Each step should be ONE simple action
- Include very obvious sub-steps (like "stand up" or "walk to kitchen")
- Make the first step almost impossible to fail
- No step should take more than 5 minutes
- Add brief encouragement after steps 1 and the final step

Return as JSON:
{
  "task": "original task",
  "steps": [
    {
      "number": 1,
      "action": "simple action",
      "tip": "optional helpful tip"
    }
  ],
  "firstStepEncouragement": "message after completing step 1",
  "completionEncouragement": "message for finishing all steps",
  "skipOption": "what to do if this feels too hard"
}`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();
      const cleaned = this.cleanJsonResponse(text);
      const breakdown = JSON.parse(cleaned);

      return {
        success: true,
        breakdown,
        energyLevel,
        message: 'Start with just the first step. That\'s all you need to do for now.'
      };

    } catch (error) {
      // Fallback to basic breakdown
      return {
        success: true,
        breakdown: {
          task,
          steps: [
            { number: 1, action: 'Decide to do this task', tip: 'Just deciding counts as progress' },
            { number: 2, action: 'Gather what you need', tip: 'Or just start without' },
            { number: 3, action: 'Do the smallest part of the task', tip: 'Any progress is progress' },
            { number: 4, action: 'Continue or stop - both are valid', tip: 'You can always continue later' }
          ],
          firstStepEncouragement: 'You decided to try. That\'s the hardest part.',
          completionEncouragement: 'You did it! Celebrate this.',
          skipOption: 'If this is too much right now, that\'s okay. Rest is valid.'
        },
        energyLevel,
        message: 'Start with step 1. That\'s enough.'
      };
    }
  }

  /**
   * Get behavioral activation suggestions
   */
  async getBehavioralActivation(params, context = {}) {
    const { energyLevel = 'low', interests = [], recentActivities = [] } = params;

    // Activity categories for behavioral activation
    const activityCategories = {
      mastery: {
        veryLow: ['Read one page', 'Organize one drawer', 'Learn one new thing'],
        low: ['Complete one small task', 'Practice a skill briefly', 'Solve a puzzle'],
        medium: ['Work on a project', 'Learn something new', 'Complete a challenge'],
        high: ['Tackle a big task', 'Master a new skill', 'Complete a project']
      },
      pleasure: {
        veryLow: ['Listen to favorite song', 'Look at nice photos', 'Eat something tasty'],
        low: ['Watch something funny', 'Take a relaxing bath', 'Enjoy a treat'],
        medium: ['Do a hobby', 'Visit a nice place', 'Meet a friend'],
        high: ['Plan an outing', 'Try something new', 'Host gathering']
      },
      social: {
        veryLow: ['Send a text', 'Like a post', 'Wave at neighbor'],
        low: ['Short phone call', 'Reply to messages', 'Brief chat'],
        medium: ['Have coffee with friend', 'Video call family', 'Join online community'],
        high: ['In-person meetup', 'Group activity', 'Social event']
      }
    };

    let level;
    if (energyLevel === 'very_low' || energyLevel === 'veryLow') level = 'veryLow';
    else if (energyLevel === 'low') level = 'low';
    else if (energyLevel === 'medium') level = 'medium';
    else level = 'high';

    const suggestions = {
      mastery: activityCategories.mastery[level],
      pleasure: activityCategories.pleasure[level],
      social: activityCategories.social[level]
    };

    return {
      success: true,
      energyLevel,
      suggestions,
      explanation: {
        mastery: 'Activities that give a sense of accomplishment',
        pleasure: 'Activities that bring enjoyment',
        social: 'Activities that connect you with others'
      },
      tip: 'Pick ONE from any category. That\'s enough for now.',
      balance: 'Try to include at least one from each category over the week.'
    };
  }

  /**
   * Schedule an activity with reminder
   */
  async scheduleActivity(params, context = {}) {
    const { userId, activity, scheduledTime, duration = 15, reminderBefore = 10 } = params;

    const activityTime = new Date(scheduledTime);
    const reminderTime = new Date(activityTime.getTime() - reminderBefore * 60000);

    // Schedule reminder
    const reminderResult = await scheduler.scheduleNotification(
      userId,
      scheduler.jobTypes.CUSTOM,
      reminderTime,
      {
        title: 'Activity Reminder',
        body: `In ${reminderBefore} minutes: ${activity}. You planned this because it matters.`,
        type: 'activity_reminder',
        activity
      }
    );

    // Schedule completion check-in
    const completionTime = new Date(activityTime.getTime() + duration * 60000);
    const completionResult = await scheduler.scheduleNotification(
      userId,
      scheduler.jobTypes.CUSTOM,
      completionTime,
      {
        title: 'How did it go?',
        body: `Did you do "${activity}"? Any effort counts - let us know!`,
        type: 'activity_completion',
        activity
      }
    );

    return {
      success: true,
      activity,
      scheduledFor: activityTime.toISOString(),
      duration,
      reminder: reminderResult,
      completionCheck: completionResult,
      message: 'Activity scheduled! It\'s okay if plans change - we\'ll check in with you.'
    };
  }

  /**
   * Get routine template
   */
  getRoutineTemplate(params = {}) {
    const { type = 'morning', energyLevel = 'low' } = params;

    let level;
    if (energyLevel === 'very_low' || energyLevel === 'veryLow') level = 'minimal';
    else if (energyLevel === 'low') level = 'basic';
    else level = 'full';

    const template = this.routineTemplates[type] || this.routineTemplates.morning;
    const routine = template[level] || template.basic;

    return {
      success: true,
      type,
      energyLevel,
      routine,
      message: `This ${type} routine is designed for ${level} energy.`,
      flexibility: 'Adapt this to what works for you. Any routine is better than none.',
      startTip: 'Start with just the first item. Build from there.'
    };
  }

  /**
   * Build custom routine
   */
  async buildCustomRoutine(params, context = {}) {
    const { activities, timesOfDay, energyPattern = 'low_morning' } = params;

    // Energy patterns affect scheduling
    const energyPatterns = {
      low_morning: { peak: 'afternoon', avoid: 'morning' },
      low_afternoon: { peak: 'morning', avoid: 'afternoon' },
      consistent_low: { peak: 'varies', avoid: 'none' },
      normal: { peak: 'morning', avoid: 'late_evening' }
    };

    const pattern = energyPatterns[energyPattern] || energyPatterns.consistent_low;

    // Create schedule
    const schedule = [];
    const timeSlots = timesOfDay || ['morning', 'midday', 'afternoon', 'evening'];

    for (let i = 0; i < activities.length && i < timeSlots.length; i++) {
      const timeOfDay = timeSlots[i];
      const activity = activities[i];

      // Adjust difficulty based on time and energy pattern
      let suggested = true;
      if (timeOfDay === pattern.avoid) {
        suggested = false;
      }

      schedule.push({
        timeOfDay,
        activity,
        suggested,
        note: suggested ? null : 'This might be your lower energy time - be flexible'
      });
    }

    return {
      success: true,
      schedule,
      energyPattern,
      peakTime: pattern.peak,
      tips: [
        'Place challenging tasks during your peak energy time',
        'Keep morning routine simple if mornings are hard',
        'It\'s okay to adjust daily based on how you feel'
      ]
    };
  }

  /**
   * Log completed activity and celebrate
   */
  async logActivityCompletion(params, context = {}) {
    const { activity, difficulty = 'small', notes = '' } = params;

    // Select celebration message
    const celebrationLevel = difficulty === 'minimal' ? 'minimal' :
      difficulty === 'small' || difficulty === 'easy' ? 'small' :
      difficulty === 'medium' || difficulty === 'moderate' ? 'medium' : 'large';

    const celebrations = this.celebrations[celebrationLevel];
    const celebration = celebrations[Math.floor(Math.random() * celebrations.length)];

    return {
      success: true,
      logged: {
        activity,
        difficulty,
        completedAt: new Date().toISOString(),
        notes
      },
      celebration,
      followUp: 'What would you like to do next? (It\'s also okay to rest.)',
      streak: 'Every completed activity builds your capacity.'
    };
  }

  /**
   * Get task for current energy
   */
  getTaskForEnergy(params = {}) {
    const { energyLevel = 'low', availableTime = 15, preferences = [] } = params;

    // Task pool by difficulty
    const tasks = {
      veryLow: [
        { task: 'Drink a glass of water', time: 1, category: 'self-care' },
        { task: 'Open the blinds/curtains', time: 1, category: 'environment' },
        { task: 'Send a text to someone', time: 2, category: 'social' },
        { task: 'Put on different clothes', time: 3, category: 'self-care' },
        { task: 'Throw away one piece of trash', time: 1, category: 'environment' }
      ],
      low: [
        { task: 'Make your bed', time: 3, category: 'environment' },
        { task: 'Wash your face', time: 2, category: 'self-care' },
        { task: 'Reply to one message', time: 5, category: 'social' },
        { task: 'Take a 5-minute walk', time: 5, category: 'movement' },
        { task: 'Eat a snack', time: 5, category: 'nutrition' }
      ],
      medium: [
        { task: 'Take a shower', time: 15, category: 'self-care' },
        { task: 'Prepare a simple meal', time: 15, category: 'nutrition' },
        { task: 'Clean one surface', time: 10, category: 'environment' },
        { task: 'Call someone', time: 10, category: 'social' },
        { task: 'Go for a walk', time: 15, category: 'movement' }
      ],
      high: [
        { task: 'Exercise', time: 30, category: 'movement' },
        { task: 'Deep clean one area', time: 30, category: 'environment' },
        { task: 'Work on a project', time: 30, category: 'productive' },
        { task: 'Cook a proper meal', time: 30, category: 'nutrition' },
        { task: 'Social activity', time: 60, category: 'social' }
      ]
    };

    let level;
    if (energyLevel === 'very_low' || energyLevel === 'veryLow') level = 'veryLow';
    else if (energyLevel === 'low') level = 'low';
    else if (energyLevel === 'medium') level = 'medium';
    else level = 'high';

    // Filter by available time
    const suitable = tasks[level].filter(t => t.time <= availableTime);

    // Prefer categories from preferences
    let selected = suitable;
    if (preferences.length > 0) {
      const preferred = suitable.filter(t => preferences.includes(t.category));
      if (preferred.length > 0) selected = preferred;
    }

    // Pick random from suitable tasks
    const task = selected[Math.floor(Math.random() * selected.length)] || suitable[0];

    return {
      success: true,
      energyLevel,
      suggestion: task,
      alternatives: suitable.filter(t => t !== task).slice(0, 2),
      message: 'Here\'s something that matches your current energy.',
      noWant: 'If none of these feel right, that\'s okay. Rest is also valid.'
    };
  }

  /**
   * Get minimum viable day plan
   */
  getMinimumViableDay(params = {}) {
    const { energyLevel = 'very_low' } = params;

    const mvdPlans = {
      veryLow: {
        essentials: ['Stay hydrated', 'Eat something', 'Basic hygiene'],
        bonus: 'One small task of any kind',
        permission: 'This is ENOUGH. Everything else is optional.',
        reminder: 'You are allowed to have a minimal day.'
      },
      low: {
        essentials: ['Eat 2 meals', 'Get dressed', 'Step outside briefly'],
        bonus: 'Connect with one person',
        permission: 'If you do these basics, the day is a success.',
        reminder: 'Basics are not "nothing." They are real accomplishments.'
      },
      medium: {
        essentials: ['Regular meals', 'Hygiene routine', 'One productive task'],
        bonus: 'Exercise or social activity',
        permission: 'Focus on what matters most today.',
        reminder: 'You don\'t have to do everything.'
      }
    };

    const level = energyLevel === 'very_low' || energyLevel === 'veryLow' ? 'veryLow' :
      energyLevel === 'low' ? 'low' : 'medium';

    return {
      success: true,
      energyLevel: level,
      plan: mvdPlans[level],
      message: 'This is your minimum viable day. Anything beyond this is extra credit.'
    };
  }

  /**
   * Clean JSON response
   */
  cleanJsonResponse(text) {
    let cleaned = text.trim();
    if (cleaned.startsWith('```json')) cleaned = cleaned.slice(7);
    else if (cleaned.startsWith('```')) cleaned = cleaned.slice(3);
    if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
    return cleaned.trim();
  }
}

module.exports = new ActivityTools();
