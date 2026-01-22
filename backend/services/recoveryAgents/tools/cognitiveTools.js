/**
 * Cognitive/Behaviour Cluster Tools
 *
 * Real functional tools for the Cognitive/Behaviour cluster agent:
 * - C3: Self-worth support
 * - C4: Concentration assistance
 * - C5: Worry/Anxiety management
 * - C6: Scary thoughts (CRITICAL - includes crisis resources)
 *
 * Features:
 * - Thought reframing with LLM
 * - Worry time scheduling
 * - Grounding exercises (5-4-3-2-1)
 * - Crisis resource quick access
 * - Cognitive distortion identification
 * - Concentration timers and breaks
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { scheduler } = require('../../notifications');

class CognitiveTools {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Crisis resources (CRITICAL - always available)
    this.crisisResources = {
      US: {
        lifeline: { name: '988 Suicide & Crisis Lifeline', number: '988', type: 'call/text' },
        textLine: { name: 'Crisis Text Line', number: 'Text HOME to 741741', type: 'text' },
        emergency: { name: 'Emergency Services', number: '911', type: 'call' },
        veterans: { name: 'Veterans Crisis Line', number: '988, Press 1', type: 'call' }
      },
      International: {
        befrienders: { name: 'Befrienders Worldwide', url: 'https://www.befrienders.org/find-a-helpline', type: 'directory' }
      }
    };

    // Cognitive distortion types
    this.cognitiveDistortions = {
      all_or_nothing: {
        name: 'All-or-Nothing Thinking',
        description: 'Seeing things in black and white categories',
        reframe: 'What would the middle ground look like?'
      },
      catastrophizing: {
        name: 'Catastrophizing',
        description: 'Expecting the worst possible outcome',
        reframe: 'What is a more realistic outcome? What would you tell a friend?'
      },
      mind_reading: {
        name: 'Mind Reading',
        description: 'Assuming you know what others think',
        reframe: 'What evidence do you actually have? Could there be other explanations?'
      },
      emotional_reasoning: {
        name: 'Emotional Reasoning',
        description: 'Believing feelings are facts',
        reframe: 'Just because you feel it doesn\'t make it true. What are the facts?'
      },
      should_statements: {
        name: 'Should Statements',
        description: 'Rigid rules about how you or others should behave',
        reframe: 'What if you replaced "should" with "could" or "might"?'
      },
      labeling: {
        name: 'Labeling',
        description: 'Attaching a negative label to yourself or others',
        reframe: 'One action doesn\'t define a person. What else is true?'
      },
      personalization: {
        name: 'Personalization',
        description: 'Blaming yourself for things outside your control',
        reframe: 'What factors were outside of your control?'
      }
    };

    // Grounding techniques
    this.groundingTechniques = {
      '5_4_3_2_1': {
        name: '5-4-3-2-1 Grounding',
        steps: [
          { sense: 'See', count: 5, instruction: 'Name 5 things you can SEE right now' },
          { sense: 'Touch', count: 4, instruction: 'Name 4 things you can TOUCH or feel' },
          { sense: 'Hear', count: 3, instruction: 'Name 3 things you can HEAR' },
          { sense: 'Smell', count: 2, instruction: 'Name 2 things you can SMELL' },
          { sense: 'Taste', count: 1, instruction: 'Name 1 thing you can TASTE' }
        ]
      },
      body_scan: {
        name: 'Quick Body Scan',
        steps: [
          'Notice your feet on the ground',
          'Feel where your body touches the chair or surface',
          'Notice your hands - are they tense or relaxed?',
          'Relax your shoulders away from your ears',
          'Unclench your jaw',
          'Take one deep breath'
        ]
      },
      anchor: {
        name: 'Physical Anchor',
        steps: [
          'Press your feet firmly into the ground',
          'Hold something cold (ice, cold water)',
          'Squeeze your fists tight, then release',
          'Splash cold water on your face',
          'Name where you are: "I am [name] in [place] on [date]"'
        ]
      }
    };

    // Self-worth affirmations (evidence-based, not toxic positivity)
    this.selfWorthExercises = [
      {
        title: 'Facts vs. Feelings',
        instruction: 'List 3 facts about yourself that don\'t depend on mood or opinions',
        example: 'I showed up today. I care about getting better. I am trying.'
      },
      {
        title: 'Past Evidence',
        instruction: 'Recall one time you did something kind or helpful',
        example: 'Remember - your worth isn\'t determined by productivity or others\' opinions'
      },
      {
        title: 'Self-Compassion Letter',
        instruction: 'Write to yourself as you would to a struggling friend',
        example: 'What would you say to comfort them? Say that to yourself.'
      }
    ];
  }

  /**
   * CRITICAL: Get crisis resources immediately
   */
  getCrisisResources(params = {}) {
    const { country = 'US' } = params;

    return {
      success: true,
      critical: true,
      message: 'Your life matters. If you\'re in crisis, please reach out:',
      resources: this.crisisResources[country] || this.crisisResources.US,
      international: this.crisisResources.International,
      reminder: 'These feelings can pass. Support is available 24/7.',
      safetyPlan: {
        step1: 'Remove access to means if possible',
        step2: 'Call a crisis line or go to emergency room',
        step3: 'Stay with someone you trust',
        step4: 'Remember: this moment will pass'
      }
    };
  }

  /**
   * Reframe a negative thought using LLM
   */
  async reframeThought(params, context = {}) {
    const { thought, intensity = 5 } = params;

    if (!thought) {
      return { success: false, error: 'Please share the thought you\'d like to explore' };
    }

    const prompt = `You are a compassionate cognitive behavioral therapy companion. Someone shared this thought:

"${thought}"

Help them gently examine this thought. Do NOT dismiss their feelings or offer toxic positivity.

Respond with:
1. Validation (1 sentence acknowledging how hard this feels)
2. Identify any cognitive distortion WITHOUT being preachy (1 sentence)
3. A gentle reframe or alternative perspective (2 sentences)
4. A grounding question they could ask themselves (1 question)

Keep the total response under 100 words. Be warm and genuine.`;

    try {
      const result = await this.model.generateContent(prompt);
      const reframe = result.response.text();

      // Try to identify the distortion
      const distortion = this.identifyDistortion(thought);

      return {
        success: true,
        originalThought: thought,
        reframe,
        distortion: distortion ? {
          type: distortion,
          info: this.cognitiveDistortions[distortion]
        } : null,
        followUp: 'How does this alternative perspective feel?'
      };

    } catch (error) {
      return {
        success: true,
        originalThought: thought,
        reframe: 'Your thought is understandable given how you\'re feeling. Remember that thoughts are not facts, even when they feel very real. What evidence do you have for and against this thought?',
        followUp: 'Would it help to write down the evidence for and against this thought?'
      };
    }
  }

  /**
   * Identify potential cognitive distortion
   */
  identifyDistortion(thought) {
    const lowerThought = thought.toLowerCase();

    if (lowerThought.includes('always') || lowerThought.includes('never') || lowerThought.includes('everyone') || lowerThought.includes('no one')) {
      return 'all_or_nothing';
    }
    if (lowerThought.includes('worst') || lowerThought.includes('disaster') || lowerThought.includes('terrible')) {
      return 'catastrophizing';
    }
    if (lowerThought.includes('they think') || lowerThought.includes('they must') || lowerThought.includes('they probably')) {
      return 'mind_reading';
    }
    if (lowerThought.includes('i feel like') || lowerThought.includes('i feel that')) {
      return 'emotional_reasoning';
    }
    if (lowerThought.includes('should') || lowerThought.includes('must') || lowerThought.includes('have to')) {
      return 'should_statements';
    }
    if (lowerThought.includes('i am a') || lowerThought.includes('i\'m a') || lowerThought.includes('such a')) {
      return 'labeling';
    }
    if (lowerThought.includes('my fault') || lowerThought.includes('because of me')) {
      return 'personalization';
    }

    return null;
  }

  /**
   * Get grounding exercise
   */
  getGroundingExercise(params = {}) {
    const { intensity = 'moderate', type = '5_4_3_2_1' } = params;

    const technique = this.groundingTechniques[type] || this.groundingTechniques['5_4_3_2_1'];

    return {
      success: true,
      technique,
      intro: intensity === 'high'
        ? 'Let\'s ground you right now. Focus only on this.'
        : 'This grounding exercise can help bring you to the present moment.',
      aftercare: 'Take a moment. Notice if anything shifted, even slightly.'
    };
  }

  /**
   * Process a worry with structured approach
   */
  async processWorry(params, context = {}) {
    const { worry, isPersistent = false } = params;

    const prompt = `Someone is worried about: "${worry}"

Help them examine this worry using a supportive, CBT-informed approach:

1. Acknowledge the worry without dismissing it (1 sentence)
2. Help them categorize: Is this something they can control or not? (1 sentence)
3. If controllable: Suggest one small action they could take
4. If not controllable: Offer a coping strategy for uncertainty
5. End with a grounding statement

Be concise and warm. Under 100 words total.`;

    try {
      const result = await this.model.generateContent(prompt);

      return {
        success: true,
        worry,
        analysis: result.response.text(),
        isControllable: this.assessControllability(worry),
        worryTimeReminder: isPersistent
          ? 'Consider scheduling "worry time" - 15 minutes daily to process worries'
          : null
      };

    } catch (error) {
      return {
        success: true,
        worry,
        analysis: 'This worry is understandable. Ask yourself: Is this something I can control? If yes, what\'s one small step? If no, how can I care for myself while sitting with uncertainty?',
        isControllable: this.assessControllability(worry)
      };
    }
  }

  /**
   * Assess if worry is about something controllable
   */
  assessControllability(worry) {
    const lowerWorry = worry.toLowerCase();

    const uncontrollableIndicators = ['weather', 'economy', 'other people', 'past', 'world', 'they will', 'they might'];
    const controllableIndicators = ['i can', 'my', 'i will', 'i need to', 'i should'];

    const hasUncontrollable = uncontrollableIndicators.some(indicator => lowerWorry.includes(indicator));
    const hasControllable = controllableIndicators.some(indicator => lowerWorry.includes(indicator));

    if (hasUncontrollable && !hasControllable) return 'likely_uncontrollable';
    if (hasControllable && !hasUncontrollable) return 'likely_controllable';
    return 'mixed';
  }

  /**
   * Schedule worry time
   */
  async scheduleWorryTime(params, context = {}) {
    const { userId, time, duration = 15 } = params;

    const scheduledTime = new Date(time);

    const result = await scheduler.scheduleRecurring(
      userId,
      scheduler.jobTypes.CUSTOM,
      `${scheduledTime.getMinutes()} ${scheduledTime.getHours()} * * *`,
      {
        title: 'Worry Time',
        body: `Your ${duration}-minute worry time is starting. Give yourself permission to worry now - then let it go when the time is up.`,
        type: 'worry_time'
      }
    );

    return {
      success: result.success,
      scheduled: result.nextRun,
      duration,
      instructions: [
        `Set a timer for ${duration} minutes`,
        'Write down all your worries',
        'For each: Ask "Can I do something about this right now?"',
        'When time is up, close the notebook and do something else',
        'If worries come later, tell yourself "I\'ll address that during worry time"'
      ]
    };
  }

  /**
   * Get self-worth exercise
   */
  async getSelfWorthExercise(params = {}) {
    const { intensity = 'light' } = params;

    const exercise = this.selfWorthExercises[Math.floor(Math.random() * this.selfWorthExercises.length)];

    return {
      success: true,
      exercise,
      reminder: 'Your worth is inherent. It doesn\'t depend on achievements or others\' approval.',
      validation: 'Struggling with self-worth is common, especially during difficult times. Be patient with yourself.'
    };
  }

  /**
   * Concentration timer with breaks
   */
  async startConcentrationTimer(params, context = {}) {
    const { userId, taskDescription, focusMinutes = 15, breakMinutes = 5 } = params;

    // For very low energy, suggest shorter focus periods
    const adjustedFocus = focusMinutes > 25 ? 25 : focusMinutes;

    // Schedule break reminder
    const breakTime = new Date(Date.now() + adjustedFocus * 60 * 1000);

    await scheduler.scheduleNotification(
      userId,
      scheduler.jobTypes.CUSTOM,
      breakTime,
      {
        title: 'Break Time',
        body: `You focused for ${adjustedFocus} minutes. Take a ${breakMinutes}-minute break - you earned it.`,
        type: 'concentration_break'
      }
    );

    return {
      success: true,
      focusPeriod: adjustedFocus,
      breakPeriod: breakMinutes,
      task: taskDescription,
      tips: [
        'Close unnecessary tabs and apps',
        'Put your phone face-down or in another room',
        'It\'s okay if your mind wanders - gently bring it back',
        'Progress over perfection',
        `Just ${adjustedFocus} minutes. You can do this.`
      ],
      breakReminder: `Break scheduled in ${adjustedFocus} minutes`
    };
  }

  /**
   * Process scary/intrusive thoughts (SENSITIVE)
   */
  async processScaryThought(params, context = {}) {
    const { thought, intensity = 5 } = params;

    // Always include crisis resources for C6
    const crisisInfo = this.getCrisisResources();

    // If high intensity, prioritize safety
    if (intensity >= 7) {
      return {
        success: true,
        critical: true,
        response: 'I hear that you\'re having very difficult thoughts. These thoughts can feel overwhelming, but support is available right now.',
        crisisResources: crisisInfo.resources,
        immediateSteps: [
          'If you\'re in immediate danger, please call 911 or go to your nearest emergency room',
          'Call 988 (Suicide & Crisis Lifeline) to talk with someone now',
          'You don\'t have to face this alone'
        ],
        validation: 'Having scary thoughts doesn\'t make you bad or broken. Many people experience them.'
      };
    }

    // For moderate intensity, provide support with resources
    const prompt = `Someone is experiencing difficult, scary thoughts: "${thought}"

Respond with:
1. Normalize that intrusive/scary thoughts are common (1 sentence)
2. Validate without reinforcing the thought (1 sentence)
3. Offer a coping strategy (defusion or grounding) (2 sentences)
4. Remind them support is available

Be gentle and non-alarming. Under 80 words.`;

    try {
      const result = await this.model.generateContent(prompt);

      return {
        success: true,
        thought,
        response: result.response.text(),
        copingStrategy: 'Try this: Instead of "I\'m having this scary thought," say "I notice I\'m having a thought about..." This creates distance.',
        crisisResources: crisisInfo.resources,
        followUp: 'If these thoughts persist or intensify, please reach out to a mental health professional or crisis line.'
      };

    } catch (error) {
      return {
        success: true,
        thought,
        response: 'Scary thoughts can feel very real and frightening, but having them doesn\'t mean you\'re in danger or that something is wrong with you. Many people experience intrusive thoughts. Try to observe the thought without engaging with it - like watching a cloud pass by.',
        crisisResources: crisisInfo.resources
      };
    }
  }

  /**
   * Get all cognitive distortions info
   */
  getCognitiveDistortions() {
    return {
      success: true,
      distortions: this.cognitiveDistortions,
      intro: 'These are common thinking patterns that can affect how we feel. Recognizing them is the first step.'
    };
  }
}

module.exports = new CognitiveTools();
