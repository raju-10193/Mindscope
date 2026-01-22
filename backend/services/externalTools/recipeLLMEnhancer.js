/**
 * Recipe LLM Enhancer
 *
 * Uses Gemini to enhance recipes for users experiencing depression:
 * - Simplifies complex instructions into manageable steps
 * - Adjusts tone to be gentle and encouraging
 * - Suggests easier alternatives when steps feel overwhelming
 * - Adds emotional support and encouragement
 * - Breaks tasks into smaller, achievable micro-steps
 *
 * Flow: Spoonacular Recipe → LLM Enhancement → Depression-Friendly Recipe
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class RecipeLLMEnhancer {
  constructor() {
    this.name = 'recipeLLMEnhancer';
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Energy level configurations
    this.energyConfigs = {
      low: {
        maxSteps: 5,
        simplifyLevel: 'maximum',
        encouragementFrequency: 'high',
        includeRestBreaks: true,
        suggestAlternatives: true
      },
      medium: {
        maxSteps: 8,
        simplifyLevel: 'moderate',
        encouragementFrequency: 'medium',
        includeRestBreaks: false,
        suggestAlternatives: true
      },
      high: {
        maxSteps: 12,
        simplifyLevel: 'light',
        encouragementFrequency: 'low',
        includeRestBreaks: false,
        suggestAlternatives: false
      }
    };

    // Supportive phrases to include
    this.encouragements = [
      "You're doing great.",
      "Take your time with this.",
      "It's okay to take breaks.",
      "Any effort counts.",
      "You deserve this nourishment.",
      "Be gentle with yourself.",
      "Progress, not perfection.",
      "You've got this.",
      "One step at a time.",
      "Caring for yourself matters."
    ];
  }

  /**
   * Get Gemini function declaration schema
   */
  static getSchema() {
    return {
      description: 'LLM-powered recipe enhancement for depression-friendly cooking',
      functions: [
        {
          name: 'enhanceRecipe',
          description: 'Transform a recipe into a depression-friendly, supportive format',
          parameters: {
            type: 'object',
            properties: {
              recipe: {
                type: 'object',
                description: 'Recipe object from Spoonacular'
              },
              userContext: {
                type: 'object',
                properties: {
                  energyLevel: {
                    type: 'string',
                    enum: ['low', 'medium', 'high']
                  },
                  hasSupport: {
                    type: 'boolean',
                    description: 'Whether user has someone to help'
                  },
                  dietaryRestrictions: {
                    type: 'array',
                    items: { type: 'string' }
                  }
                }
              }
            },
            required: ['recipe']
          }
        },
        {
          name: 'simplifyInstructions',
          description: 'Break down cooking instructions into smaller, manageable steps',
          parameters: {
            type: 'object',
            properties: {
              instructions: {
                type: 'string',
                description: 'Original recipe instructions'
              },
              energyLevel: {
                type: 'string',
                enum: ['low', 'medium', 'high']
              }
            },
            required: ['instructions']
          }
        },
        {
          name: 'suggestAlternatives',
          description: 'Suggest easier alternatives for complex recipe steps',
          parameters: {
            type: 'object',
            properties: {
              step: {
                type: 'string',
                description: 'A cooking step that might be overwhelming'
              },
              ingredients: {
                type: 'array',
                items: { type: 'string' }
              }
            },
            required: ['step']
          }
        }
      ]
    };
  }

  /**
   * Check if enhancer is available
   */
  async isAvailable() {
    return !!process.env.GEMINI_API_KEY;
  }

  /**
   * Enhance a full recipe for depression-friendly cooking
   */
  async enhanceRecipe(params, context = {}) {
    const { recipe, userContext = {} } = params;
    const energyLevel = userContext.energyLevel || 'medium';
    const config = this.energyConfigs[energyLevel];

    const prompt = `You are a compassionate cooking assistant helping someone who may be experiencing depression or low energy. Transform this recipe into a supportive, gentle format.

RECIPE TO ENHANCE:
Title: ${recipe.title}
Ready in: ${recipe.readyInMinutes} minutes
Servings: ${recipe.servings}

Ingredients:
${recipe.ingredients?.map(i => `- ${i.original || i.name}`).join('\n') || 'Not provided'}

Original Instructions:
${recipe.instructions || recipe.analyzedInstructions?.map(s => s.step).join('\n') || 'Not provided'}

USER CONTEXT:
- Energy Level: ${energyLevel}
- Has cooking support: ${userContext.hasSupport ? 'Yes' : 'No'}
- Dietary restrictions: ${userContext.dietaryRestrictions?.join(', ') || 'None specified'}

ENHANCEMENT GUIDELINES:
1. Simplification Level: ${config.simplifyLevel}
2. Maximum Steps: ${config.maxSteps}
3. Include rest breaks: ${config.includeRestBreaks ? 'Yes' : 'No'}
4. Suggest alternatives: ${config.suggestAlternatives ? 'Yes' : 'No'}

Please return a JSON object with this structure:
{
  "title": "Recipe title",
  "gentleIntro": "A warm, supportive introduction (2-3 sentences)",
  "prepMessage": "Encouraging message about prep work",
  "simplifiedIngredients": [
    {
      "item": "ingredient name",
      "amount": "amount",
      "tip": "optional helpful tip or substitution"
    }
  ],
  "steps": [
    {
      "number": 1,
      "instruction": "Clear, simple instruction",
      "encouragement": "Supportive message (optional)",
      "restBreak": "Rest suggestion if needed (optional)",
      "alternative": "Easier alternative if available (optional)",
      "timeEstimate": "time in minutes"
    }
  ],
  "completionMessage": "Celebratory message for finishing",
  "storageNotes": "How to store leftovers",
  "lowEnergyTips": ["Tips for when energy is very low"],
  "nutritionBenefits": "Brief note on how this meal supports wellbeing"
}

Remember to:
- Use warm, gentle language
- Break complex steps into smaller parts
- Add encouragement throughout
- Suggest when it's okay to take shortcuts
- Acknowledge that cooking itself is an accomplishment
- Never use harsh or demanding language

IMPORTANT: Respond ONLY with valid JSON, no other text.`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const enhanced = JSON.parse(this.cleanJsonResponse(text));

      // Add metadata
      enhanced.originalRecipeId = recipe.id;
      enhanced.energyLevelOptimizedFor = energyLevel;
      enhanced.enhancedAt = new Date().toISOString();

      return {
        success: true,
        enhancedRecipe: enhanced,
        userContext
      };

    } catch (error) {
      console.error('Recipe enhancement error:', error);

      // Return a basic enhancement as fallback
      return {
        success: false,
        fallbackEnhancement: this.createFallbackEnhancement(recipe, energyLevel),
        error: error.message
      };
    }
  }

  /**
   * Simplify instructions into micro-steps
   */
  async simplifyInstructions(params, context = {}) {
    const { instructions, energyLevel = 'medium' } = params;
    const config = this.energyConfigs[energyLevel];

    const prompt = `You are a gentle cooking assistant. Break down these cooking instructions into ${config.maxSteps} or fewer simple, clear steps. Each step should feel achievable.

ORIGINAL INSTRUCTIONS:
${instructions}

SIMPLIFICATION LEVEL: ${config.simplifyLevel}

Return a JSON object:
{
  "steps": [
    {
      "number": 1,
      "main": "Simple main instruction",
      "detail": "Additional detail if needed",
      "encouragement": "Brief supportive note"
    }
  ],
  "overview": "One sentence summary of what we're making",
  "totalTime": "Estimated total time"
}

Guidelines:
- Use simple, clear language
- One action per step when possible
- Include gentle encouragement
- It's okay to suggest shortcuts
${config.includeRestBreaks ? '- Suggest rest breaks after demanding steps' : ''}

IMPORTANT: Respond ONLY with valid JSON.`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const simplified = JSON.parse(this.cleanJsonResponse(text));

      return {
        success: true,
        simplified,
        energyLevel
      };

    } catch (error) {
      console.error('Simplification error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Suggest easier alternatives for a complex step
   */
  async suggestAlternatives(params, context = {}) {
    const { step, ingredients = [] } = params;

    const prompt = `A person with low energy is cooking and finds this step overwhelming:

STEP: "${step}"

Available ingredients: ${ingredients.join(', ') || 'standard pantry items'}

Suggest 2-3 easier alternatives. Return JSON:
{
  "originalStep": "${step}",
  "alternatives": [
    {
      "option": "Easier alternative",
      "difficulty": "easy/very easy",
      "timeSaved": "minutes saved",
      "tradeoff": "what you might sacrifice"
    }
  ],
  "encouragement": "Supportive message about choosing easier options",
  "skipOption": "Is it okay to skip this entirely? If so, explain."
}

Be supportive and non-judgmental. Easier is perfectly valid.

IMPORTANT: Respond ONLY with valid JSON.`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        ...JSON.parse(this.cleanJsonResponse(text))
      };

    } catch (error) {
      console.error('Alternatives error:', error);
      return {
        success: false,
        error: error.message,
        alternatives: [{
          option: 'Skip this step or simplify as you see fit',
          difficulty: 'easy',
          encouragement: 'Do what feels manageable for you right now.'
        }]
      };
    }
  }

  /**
   * Generate a quick encouragement for cooking
   */
  async generateEncouragement(context = {}) {
    const { taskCompleted, energyLevel = 'medium', cookingStage = 'during' } = context;

    const stagePrompts = {
      before: 'starting to cook',
      during: 'in the middle of cooking',
      after: 'finishing cooking'
    };

    const prompt = `Generate a brief (1-2 sentences), warm, supportive message for someone with ${energyLevel} energy who is ${stagePrompts[cookingStage] || 'cooking'}.
${taskCompleted ? `They just completed: ${taskCompleted}` : ''}

Keep it genuine, not cheesy. Return JSON:
{
  "message": "supportive message",
  "emoji": "single appropriate emoji"
}`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return JSON.parse(this.cleanJsonResponse(text));

    } catch (error) {
      // Return a static encouragement as fallback
      const randomEncouragement = this.encouragements[
        Math.floor(Math.random() * this.encouragements.length)
      ];
      return {
        message: randomEncouragement,
        emoji: '💪'
      };
    }
  }

  /**
   * Create a quick meal suggestion based on available ingredients
   */
  async suggestQuickMeal(params, context = {}) {
    const { ingredients, energyLevel = 'low', mealType = 'any' } = params;

    const prompt = `Someone with ${energyLevel} energy has these ingredients: ${ingredients.join(', ')}

Suggest a very simple ${mealType !== 'any' ? mealType : 'meal'} they could make. Return JSON:
{
  "name": "Simple name",
  "description": "One sentence description",
  "steps": ["Step 1", "Step 2", "Step 3"],
  "prepTime": "minutes",
  "noCookOption": "Alternative if cooking feels hard",
  "encouragement": "Brief supportive message"
}

Keep it VERY simple. Maximum 5 steps. Microwave and no-cook options are great.

IMPORTANT: Respond ONLY with valid JSON.`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        meal: JSON.parse(this.cleanJsonResponse(text))
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
        meal: {
          name: 'Simple snack plate',
          description: 'Arrange available items on a plate',
          steps: ['Put items on a plate', 'That\'s it - you did it!'],
          encouragement: 'Eating anything is taking care of yourself.'
        }
      };
    }
  }

  /**
   * Create fallback enhancement when LLM fails
   */
  createFallbackEnhancement(recipe, energyLevel) {
    return {
      title: recipe.title,
      gentleIntro: `This is ${recipe.title}. Take your time, and remember that any effort you make is worthwhile.`,
      prepMessage: 'Gather what you need. It\'s okay to take breaks.',
      simplifiedIngredients: recipe.ingredients?.map(i => ({
        item: i.name || i.original,
        amount: i.amount ? `${i.amount} ${i.unit || ''}` : 'as needed',
        tip: null
      })) || [],
      steps: [{
        number: 1,
        instruction: 'Follow the original recipe at your own pace.',
        encouragement: 'You\'re doing great by nourishing yourself.',
        alternative: 'If this feels like too much, a simple sandwich or snack is also a valid choice.'
      }],
      completionMessage: 'You did it! Taking care of yourself with food is an accomplishment.',
      lowEnergyTips: [
        'It\'s okay to use pre-cut vegetables',
        'Canned or frozen ingredients are perfectly fine',
        'Eating anything is better than not eating'
      ],
      nutritionBenefits: 'This meal provides nourishment your body needs.',
      originalRecipeId: recipe.id,
      energyLevelOptimizedFor: energyLevel,
      isFallback: true
    };
  }

  /**
   * Clean JSON response from Gemini
   */
  cleanJsonResponse(text) {
    let cleaned = text.trim();

    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.slice(3);
    }

    if (cleaned.endsWith('```')) {
      cleaned = cleaned.slice(0, -3);
    }

    return cleaned.trim();
  }
}

module.exports = RecipeLLMEnhancer;
