/**
 * Physical Cluster Tools
 *
 * Real functional tools for the Physical cluster agent:
 * - C7: Sleep support
 * - C8: Appetite/Nutrition support
 * - C9: Psychomotor support
 * - C10: Energy support
 *
 * Features:
 * - Sleep diary and schedule optimizer
 * - Meal planning with Spoonacular integration
 * - Energy-appropriate activity suggestions
 * - Hydration/medication reminders
 * - Wind-down routines
 */

const LLMMealTool = require('../../externalTools/llmMealTool');
const RestaurantTool = require('../../externalTools/restaurantTool');
const { notificationService, scheduler } = require('../../notifications');

class PhysicalTools {
  constructor() {
    this.llmMealTool = new LLMMealTool();
    this.restaurantTool = new RestaurantTool();

    // Sleep quality factors
    this.sleepFactors = {
      positive: ['exercise', 'consistent bedtime', 'dark room', 'cool temperature', 'no screens', 'relaxation'],
      negative: ['caffeine', 'alcohol', 'late meals', 'screens', 'stress', 'irregular schedule', 'naps']
    };

    // Energy level activities
    this.energyActivities = {
      veryLow: [
        { activity: 'Gentle stretching in bed', duration: '2 min', benefit: 'Blood flow without effort' },
        { activity: 'Deep breathing', duration: '1 min', benefit: 'Oxygen and relaxation' },
        { activity: 'Look out window', duration: '5 min', benefit: 'Light exposure' },
        { activity: 'Drink water', duration: '1 min', benefit: 'Hydration' }
      ],
      low: [
        { activity: 'Short walk (any distance)', duration: '5-10 min', benefit: 'Mood and energy boost' },
        { activity: 'Simple yoga poses', duration: '5 min', benefit: 'Gentle movement' },
        { activity: 'Light housework (one small task)', duration: '10 min', benefit: 'Accomplishment' },
        { activity: 'Stand outside', duration: '5 min', benefit: 'Fresh air and light' }
      ],
      medium: [
        { activity: 'Brisk walk', duration: '15-20 min', benefit: 'Cardio and mood' },
        { activity: 'Beginner exercise video', duration: '15 min', benefit: 'Structured movement' },
        { activity: 'Dancing to music', duration: '10 min', benefit: 'Fun and cardio' },
        { activity: 'Gardening or outdoor activity', duration: '20 min', benefit: 'Nature and movement' }
      ],
      high: [
        { activity: 'Full workout', duration: '30+ min', benefit: 'Fitness and endorphins' },
        { activity: 'Sports or active hobby', duration: '30+ min', benefit: 'Social and physical' },
        { activity: 'Running or cycling', duration: '20-30 min', benefit: 'Cardio health' }
      ]
    };

    // Wind-down routine steps
    this.windDownRoutine = [
      { time: '2 hours before', action: 'Dim lights throughout home', reason: 'Signals body to produce melatonin' },
      { time: '1.5 hours before', action: 'Stop eating', reason: 'Allows digestion before sleep' },
      { time: '1 hour before', action: 'Put away screens or use night mode', reason: 'Blue light blocks melatonin' },
      { time: '45 min before', action: 'Light stretching or gentle yoga', reason: 'Releases physical tension' },
      { time: '30 min before', action: 'Relaxation activity (reading, bath, calm music)', reason: 'Mental transition' },
      { time: '15 min before', action: 'Get ready for bed, brush teeth', reason: 'Physical routine signals sleep' },
      { time: 'Bedtime', action: 'In bed, lights off', reason: 'Consistent timing helps sleep quality' }
    ];

    // Hydration reminders based on activity
    this.hydrationGuidelines = {
      sedentary: { glasses: 8, interval: 2 }, // hours
      lightActivity: { glasses: 10, interval: 1.5 },
      active: { glasses: 12, interval: 1 }
    };
  }

  /**
   * Log sleep entry
   */
  async logSleep(params, context = {}) {
    const {
      bedTime,
      wakeTime,
      sleepQuality, // 1-5
      nightWakings = 0,
      factors = [],
      notes = ''
    } = params;

    // Calculate sleep duration
    const bed = new Date(bedTime);
    const wake = new Date(wakeTime);
    let durationHours = (wake - bed) / (1000 * 60 * 60);
    if (durationHours < 0) durationHours += 24; // Handle overnight

    // Analyze factors
    const positiveFactors = factors.filter(f => this.sleepFactors.positive.includes(f.toLowerCase()));
    const negativeFactors = factors.filter(f => this.sleepFactors.negative.includes(f.toLowerCase()));

    // Generate feedback
    const feedback = this.generateSleepFeedback(durationHours, sleepQuality, positiveFactors, negativeFactors);

    return {
      success: true,
      entry: {
        date: new Date().toISOString().split('T')[0],
        bedTime,
        wakeTime,
        duration: Math.round(durationHours * 10) / 10,
        quality: sleepQuality,
        nightWakings,
        factors,
        notes
      },
      feedback,
      recommendation: this.getSleepRecommendation(durationHours, sleepQuality)
    };
  }

  /**
   * Generate sleep feedback
   */
  generateSleepFeedback(duration, quality, positive, negative) {
    let feedback = [];

    // Duration feedback
    if (duration < 6) {
      feedback.push('You got less than 6 hours of sleep. Try to rest when you can today.');
    } else if (duration >= 7 && duration <= 9) {
      feedback.push('Good sleep duration.');
    } else if (duration > 9) {
      feedback.push('You slept quite a bit. This can sometimes indicate low mood - be gentle with yourself.');
    }

    // Quality feedback
    if (quality <= 2) {
      feedback.push('Sorry the sleep quality wasn\'t great. That\'s frustrating.');
    } else if (quality >= 4) {
      feedback.push('Glad the sleep quality was decent.');
    }

    // Factor feedback
    if (positive.length > 0) {
      feedback.push(`What helped: ${positive.join(', ')}`);
    }
    if (negative.length > 0) {
      feedback.push(`Consider reducing: ${negative.join(', ')}`);
    }

    return feedback.join(' ');
  }

  /**
   * Get sleep recommendation
   */
  getSleepRecommendation(duration, quality) {
    if (duration < 6 || quality <= 2) {
      return {
        suggestion: 'Tonight, try starting your wind-down routine earlier.',
        priority: 'Sleep is important for mood and energy. Consider making it a focus this week.'
      };
    }
    return {
      suggestion: 'Keep maintaining your sleep routine.',
      priority: 'Consistent sleep helps with overall wellbeing.'
    };
  }

  /**
   * Get wind-down routine
   */
  getWindDownRoutine(params = {}) {
    const { bedtime = '22:00' } = params;

    // Calculate times based on bedtime
    const bedtimeDate = new Date();
    const [hours, minutes] = bedtime.split(':').map(Number);
    bedtimeDate.setHours(hours, minutes, 0, 0);

    const routine = this.windDownRoutine.map(step => {
      const timeMatch = step.time.match(/(\d+)\s*(hour|min)/);
      if (timeMatch) {
        const amount = parseInt(timeMatch[1]);
        const unit = timeMatch[2];
        const stepTime = new Date(bedtimeDate);

        if (unit.startsWith('hour')) {
          stepTime.setHours(stepTime.getHours() - amount);
        } else {
          stepTime.setMinutes(stepTime.getMinutes() - amount);
        }

        return {
          ...step,
          scheduledTime: stepTime.toTimeString().slice(0, 5)
        };
      }
      return { ...step, scheduledTime: bedtime };
    });

    return {
      success: true,
      routine,
      bedtime,
      intro: 'A wind-down routine signals your body it\'s time to sleep.',
      flexible: 'Start where you can. Even one or two steps help.'
    };
  }

  /**
   * Schedule sleep reminders
   */
  async scheduleSleepReminders(params, context = {}) {
    const { userId, bedtime = '22:00', remindersBefore = [60, 30] } = params;

    const results = [];
    const [hours, minutes] = bedtime.split(':').map(Number);

    for (const minutesBefore of remindersBefore) {
      let reminderHours = hours;
      let reminderMinutes = minutes - minutesBefore;

      if (reminderMinutes < 0) {
        reminderMinutes += 60;
        reminderHours -= 1;
        if (reminderHours < 0) reminderHours = 23;
      }

      const cron = `${reminderMinutes} ${reminderHours} * * *`;

      const result = await scheduler.scheduleRecurring(
        userId,
        scheduler.jobTypes.SLEEP_WIND_DOWN,
        cron,
        {
          minutesBefore,
          bedtime
        }
      );

      results.push({
        minutesBefore,
        ...result
      });
    }

    return {
      success: true,
      reminders: results,
      message: 'Sleep reminders scheduled. They\'ll help you wind down.'
    };
  }

  /**
   * Get energy-appropriate activity
   */
  getActivityForEnergy(params = {}) {
    const { energyLevel = 'low' } = params;

    let category;
    if (energyLevel === 'very_low' || energyLevel === 'veryLow') category = 'veryLow';
    else if (energyLevel === 'low') category = 'low';
    else if (energyLevel === 'medium') category = 'medium';
    else category = 'high';

    const activities = this.energyActivities[category];

    return {
      success: true,
      energyLevel,
      suggestions: activities,
      message: this.getEnergyMessage(category),
      encouragement: 'Any movement counts. Even tiny efforts matter.'
    };
  }

  /**
   * Get energy message
   */
  getEnergyMessage(category) {
    const messages = {
      veryLow: 'When energy is very low, even the smallest movement is an achievement.',
      low: 'Low energy is hard. These gentle options might help without overwhelming you.',
      medium: 'Some moderate movement could help boost your energy further.',
      high: 'Great energy! Make the most of it with activity you enjoy.'
    };
    return messages[category] || messages.low;
  }

  /**
   * Get meal suggestion based on appetite and energy
   */
  async getMealSuggestion(params, context = {}) {
    const { appetite = 'low', energyLevel = 'low', mealType = 'any', ingredients = [] } = params;

    // For low appetite, suggest smaller, appealing options
    if (appetite === 'low' || appetite === 'none') {
      return {
        success: true,
        appetite,
        suggestions: [
          { name: 'Small smoothie', reason: 'Easy to consume, nutritious' },
          { name: 'Toast with nut butter', reason: 'Protein and carbs, easy to make' },
          { name: 'Yogurt with fruit', reason: 'Probiotics and vitamins' },
          { name: 'Handful of nuts', reason: 'Energy-dense, no prep' },
          { name: 'Cheese and crackers', reason: 'Simple, satisfying' }
        ],
        message: 'Even small amounts of food help. No pressure to eat a full meal.',
        noAppetiteTips: [
          'Try eating at the same times each day',
          'Start with just one bite',
          'Liquids (smoothies, soup) may be easier',
          'Eating something is better than nothing'
        ]
      };
    }

    // For normal appetite with ingredients, use LLM to generate recipes
    if (ingredients.length > 0) {
      const recipeResult = await this.llmMealTool.getRecipesFromIngredients({
        ingredients,
        energyLevel,
        mealType,
        count: 3
      });

      return {
        success: true,
        recipes: recipeResult.recipes,
        message: 'Here are some recipes you could make with what you have.',
        energyNote: energyLevel === 'low'
          ? 'If cooking feels hard, the simplest option is best.'
          : null
      };
    }

    // General quick meal ideas based on energy
    const result = await this.llmMealTool.getQuickMealIdeas({
      energyLevel,
      preferences: [mealType]
    });

    return {
      success: true,
      ideas: result.ideas,
      appetiteNote: 'Listen to your body. Eat what feels manageable.'
    };
  }

  /**
   * Get depression-friendly enhanced recipe
   */
  async getEnhancedRecipe(params, context = {}) {
    const { recipeName, ingredients = [], steps = [], energyLevel = 'medium' } = params;

    // Enhance recipe with LLM
    const enhanced = await this.llmMealTool.enhanceRecipe({
      recipeName,
      ingredients,
      steps,
      energyLevel
    });

    return {
      success: true,
      recipeName,
      enhancedRecipe: enhanced.enhanced
    };
  }

  /**
   * Find healthy restaurants nearby
   */
  async findNearbyFood(params, context = {}) {
    const { latitude, longitude, moodNeed = 'healthy', energyLevel = 'medium' } = params;

    if (!latitude || !longitude) {
      return {
        success: false,
        message: 'Location needed to find nearby restaurants.'
      };
    }

    const result = await this.restaurantTool.findByMoodNeed({
      latitude,
      longitude,
      moodNeed,
      energyLevel
    });

    return result;
  }

  /**
   * Schedule hydration reminders
   */
  async scheduleHydrationReminders(params, context = {}) {
    const { userId, startTime = '08:00', endTime = '20:00', activityLevel = 'sedentary' } = params;

    const guidelines = this.hydrationGuidelines[activityLevel] || this.hydrationGuidelines.sedentary;

    const [startHour] = startTime.split(':').map(Number);
    const [endHour] = endTime.split(':').map(Number);

    const results = [];

    // Schedule reminders at intervals
    for (let hour = startHour; hour <= endHour; hour += guidelines.interval) {
      const cron = `0 ${Math.floor(hour)} * * *`;

      const result = await scheduler.scheduleRecurring(
        userId,
        scheduler.jobTypes.HYDRATION,
        cron,
        {
          message: 'Time for water. Even a few sips help.',
          glassNumber: results.length + 1
        }
      );

      results.push(result);
    }

    return {
      success: true,
      reminders: results.length,
      targetGlasses: guidelines.glasses,
      message: `${results.length} hydration reminders scheduled. Staying hydrated helps mood and energy.`
    };
  }

  /**
   * Schedule medication reminder
   */
  async scheduleMedicationReminder(params, context = {}) {
    const { userId, time, medicationName, instructions = '' } = params;

    const [hours, minutes] = time.split(':').map(Number);
    const cron = `${minutes} ${hours} * * *`;

    const result = await scheduler.scheduleRecurring(
      userId,
      scheduler.jobTypes.MEDICATION,
      cron,
      {
        title: 'Medication Reminder',
        body: `Time to take ${medicationName}. ${instructions}`,
        medicationName
      }
    );

    return {
      success: result.success,
      scheduled: result.nextRun,
      message: 'Medication reminder set. Taking medication consistently helps.',
      disclaimer: 'Always follow your healthcare provider\'s instructions.'
    };
  }

  /**
   * Get psychomotor activity suggestions
   * (for people feeling slowed down or restless)
   */
  getPsychomotorSupport(params = {}) {
    const { symptom = 'slowed' } = params;

    if (symptom === 'slowed') {
      return {
        success: true,
        symptom,
        message: 'Feeling slowed down is common with depression. Be patient with yourself.',
        suggestions: [
          { activity: 'Gentle stretching', benefit: 'Increases blood flow' },
          { activity: 'Walk to another room', benefit: 'Small movement helps' },
          { activity: 'Stand up and sit down 3 times', benefit: 'Simple activation' },
          { activity: 'Wash your face with cool water', benefit: 'Refreshing and activating' }
        ],
        validation: 'It\'s okay to move slowly. Any movement is progress.'
      };
    } else {
      // Restless/agitated
      return {
        success: true,
        symptom,
        message: 'Feeling restless can be uncomfortable. Here are ways to channel that energy.',
        suggestions: [
          { activity: 'Brisk walk or run', benefit: 'Burns off restless energy' },
          { activity: 'Deep breathing', benefit: 'Activates calming response' },
          { activity: 'Progressive muscle relaxation', benefit: 'Releases physical tension' },
          { activity: 'Cold water on wrists', benefit: 'Grounding and calming' }
        ],
        validation: 'Restlessness will pass. It\'s okay to feel this way.'
      };
    }
  }

  /**
   * Get daily physical wellness summary
   */
  async getDailySummary(params, context = {}) {
    const { sleepData, mealData, activityData, hydrationData } = params;

    const summary = {
      date: new Date().toISOString().split('T')[0],
      sections: []
    };

    if (sleepData) {
      summary.sections.push({
        category: 'Sleep',
        status: sleepData.duration >= 7 ? 'Good' : 'Could improve',
        detail: `${sleepData.duration} hours, quality ${sleepData.quality}/5`
      });
    }

    if (mealData) {
      summary.sections.push({
        category: 'Nutrition',
        status: mealData.mealsEaten >= 2 ? 'Good' : 'Could improve',
        detail: `${mealData.mealsEaten} meals eaten`
      });
    }

    if (activityData) {
      summary.sections.push({
        category: 'Movement',
        status: activityData.minutesActive > 0 ? 'Good' : 'Any movement helps',
        detail: `${activityData.minutesActive} minutes of activity`
      });
    }

    if (hydrationData) {
      summary.sections.push({
        category: 'Hydration',
        status: hydrationData.glasses >= 6 ? 'Good' : 'Could improve',
        detail: `${hydrationData.glasses} glasses of water`
      });
    }

    summary.encouragement = 'Every bit of self-care matters. You\'re taking care of yourself.';

    return {
      success: true,
      summary
    };
  }
}

module.exports = new PhysicalTools();
