/**
 * LLM Meal Tool
 *
 * Uses Gemini LLM directly for depression-friendly meal suggestions.
 * No external API needed - just ingredients + context = personalized recipes.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

class LLMMealTool {
  constructor() {
    this.genAI = null;
    this.model = null;
    this.initialize();
  }

  initialize() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    }
  }

  isAvailable() {
    return !!this.model;
  }

  /**
   * Generate recipes from ingredients
   */
  async getRecipesFromIngredients({ ingredients, energyLevel = 'medium', mealType = 'any', count = 3 }) {
    if (!this.model) {
      return this.getFallbackRecipes(ingredients, energyLevel);
    }

    const energyContext = {
      low: 'User has very low energy. Suggest extremely simple recipes (5-10 min, minimal steps, no cooking if possible).',
      medium: 'User has moderate energy. Suggest simple recipes (15-20 min, basic cooking).',
      high: 'User has good energy. Can suggest slightly more involved recipes (up to 30 min).'
    };

    const prompt = `You are a compassionate nutritionist helping someone with depression find meals they can actually make.

INGREDIENTS AVAILABLE: ${ingredients.join(', ')}

CONTEXT:
- ${energyContext[energyLevel] || energyContext.medium}
- Meal type preference: ${mealType}
- Person may struggle with motivation and executive function

Generate ${count} recipe suggestions. For EACH recipe, provide:
1. A simple, appetizing name
2. Estimated time (be realistic for low energy)
3. Difficulty: "effortless" / "easy" / "moderate"
4. Brief encouragement message
5. Ingredients needed (only from what they have)
6. Steps (numbered, very short sentences, max 5-6 steps)
7. A gentle tip for making it even easier

Format as JSON array:
[{
  "name": "Recipe Name",
  "time": "X minutes",
  "difficulty": "effortless|easy|moderate",
  "encouragement": "Brief warm message",
  "ingredients": ["ingredient1", "ingredient2"],
  "steps": ["Step 1", "Step 2"],
  "easyTip": "How to make it even simpler",
  "moodBenefit": "Why this helps (e.g., protein for energy)"
}]

IMPORTANT:
- Only use ingredients they have (can assume basic pantry: salt, pepper, oil, butter)
- Keep steps SHORT and clear
- For low energy: prioritize no-cook or microwave options
- Be warm and non-judgmental
- Eating anything is a win`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();

      // Extract JSON from response
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const recipes = JSON.parse(jsonMatch[0]);
        return {
          success: true,
          recipes: recipes.map((r, i) => ({
            id: `llm-${Date.now()}-${i}`,
            ...r
          })),
          source: 'llm'
        };
      }
    } catch (error) {
      console.error('LLM meal suggestion error:', error);
    }

    return this.getFallbackRecipes(ingredients, energyLevel);
  }

  /**
   * Get quick meal ideas based on energy level
   */
  async getQuickMealIdeas({ energyLevel = 'low', preferences = [] }) {
    if (!this.model) {
      return this.getFallbackQuickMeals(energyLevel);
    }

    const prompt = `Generate 5 ultra-simple meal/snack ideas for someone with ${energyLevel} energy who is struggling with depression.

${preferences.length > 0 ? `Preferences: ${preferences.join(', ')}` : ''}

Requirements:
- ${energyLevel === 'low' ? 'NO cooking required. Grab-and-eat or microwave only.' : energyLevel === 'medium' ? 'Minimal cooking (under 10 min)' : 'Simple cooking okay (under 20 min)'}
- Common ingredients most people have
- Actually nourishing (not just junk food)

For each idea provide:
- name: Simple name
- time: Realistic prep time
- effort: "minimal" / "low" / "medium"
- why: One sentence on why it helps
- howTo: One sentence instruction

Return as JSON array:
[{"name": "", "time": "", "effort": "", "why": "", "howTo": ""}]`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();

      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return {
          success: true,
          ideas: JSON.parse(jsonMatch[0]),
          source: 'llm'
        };
      }
    } catch (error) {
      console.error('LLM quick meal error:', error);
    }

    return this.getFallbackQuickMeals(energyLevel);
  }

  /**
   * Get mood-boosting food suggestions
   */
  async getMoodBoostingFoods({ moodTarget, currentMood }) {
    if (!this.model) {
      return this.getFallbackMoodFoods(moodTarget);
    }

    const prompt = `As a nutrition-aware mental health supporter, suggest foods that may help with: ${moodTarget}

${currentMood ? `Current mood: ${currentMood}` : ''}

Provide 5 specific, accessible food suggestions. For each:
- food: Specific food item
- benefit: How it may help (mention nutrients if relevant)
- easyWay: Simplest way to eat it
- encouragement: Brief supportive message

Format as JSON array:
[{"food": "", "benefit": "", "easyWay": "", "encouragement": ""}]

Keep suggestions practical - things available at regular grocery stores.
Be scientifically grounded but warm in tone.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();

      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return {
          success: true,
          suggestions: JSON.parse(jsonMatch[0]),
          moodTarget,
          source: 'llm'
        };
      }
    } catch (error) {
      console.error('LLM mood food error:', error);
    }

    return this.getFallbackMoodFoods(moodTarget);
  }

  /**
   * Enhance a recipe for depression-friendliness
   */
  async enhanceRecipe({ recipeName, ingredients, steps, energyLevel = 'medium' }) {
    if (!this.model) {
      return this.getFallbackEnhancement(recipeName, steps);
    }

    const prompt = `Adapt this recipe to be depression-friendly for someone with ${energyLevel} energy:

RECIPE: ${recipeName}
INGREDIENTS: ${ingredients.join(', ')}
ORIGINAL STEPS: ${steps.join('. ')}

Provide:
1. simplifiedSteps: Rewrite steps to be shorter, clearer, with rest breaks built in
2. encouragements: Array of 3 brief encouraging messages to show during cooking
3. checkpoints: After which steps to pause and acknowledge progress
4. shortcuts: Ways to make it even easier
5. gentleReminder: A compassionate message about it being okay if it's not perfect

Format as JSON:
{
  "simplifiedSteps": ["Step 1", "Step 2"],
  "encouragements": ["msg1", "msg2", "msg3"],
  "checkpoints": [1, 3],
  "shortcuts": ["shortcut1", "shortcut2"],
  "gentleReminder": "message"
}`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text();

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return {
          success: true,
          enhanced: JSON.parse(jsonMatch[0]),
          source: 'llm'
        };
      }
    } catch (error) {
      console.error('LLM recipe enhance error:', error);
    }

    return this.getFallbackEnhancement(recipeName, steps);
  }

  // Fallback methods when LLM is unavailable
  getFallbackRecipes(ingredients, energyLevel) {
    const hasEggs = ingredients.some(i => i.toLowerCase().includes('egg'));
    const hasBread = ingredients.some(i => i.toLowerCase().includes('bread'));
    const hasCheese = ingredients.some(i => i.toLowerCase().includes('cheese'));

    const recipes = [];

    if (hasEggs && hasBread) {
      recipes.push({
        id: 'fallback-1',
        name: 'Simple Egg Toast',
        time: '5 minutes',
        difficulty: 'effortless',
        encouragement: 'You\'re taking care of yourself by eating. That matters.',
        ingredients: ['eggs', 'bread', 'butter or oil'],
        steps: [
          'Toast the bread',
          'While it toasts, scramble or fry an egg',
          'Put egg on toast',
          'Add salt if you want'
        ],
        easyTip: 'Microwave the egg for 1 min instead of cooking on stove',
        moodBenefit: 'Protein from eggs helps stabilize energy'
      });
    }

    if (hasBread && hasCheese) {
      recipes.push({
        id: 'fallback-2',
        name: 'Cheese Toast',
        time: '3 minutes',
        difficulty: 'effortless',
        encouragement: 'Simple food is still good food.',
        ingredients: ['bread', 'cheese'],
        steps: [
          'Put cheese on bread',
          'Microwave 30 seconds or toast until melty'
        ],
        easyTip: 'Eat it cold if heating feels like too much',
        moodBenefit: 'Comfort food that provides calcium and protein'
      });
    }

    if (recipes.length === 0) {
      recipes.push({
        id: 'fallback-3',
        name: 'Simple Combination',
        time: '2 minutes',
        difficulty: 'effortless',
        encouragement: 'Any food is better than no food.',
        ingredients: ingredients.slice(0, 3),
        steps: [
          'Combine what you have',
          'Eat it however feels right'
        ],
        easyTip: 'There\'s no wrong way to nourish yourself',
        moodBenefit: 'Eating regularly helps stabilize mood'
      });
    }

    return { success: true, recipes, source: 'fallback' };
  }

  getFallbackQuickMeals(energyLevel) {
    const ideas = [
      { name: 'Peanut butter on anything', time: '1 min', effort: 'minimal', why: 'Protein and healthy fats', howTo: 'Spread on bread, crackers, or eat with a spoon' },
      { name: 'Cheese and crackers', time: '1 min', effort: 'minimal', why: 'Quick protein and carbs', howTo: 'Stack them or eat separately' },
      { name: 'Banana', time: '30 sec', effort: 'minimal', why: 'Natural energy and potassium', howTo: 'Peel and eat' },
      { name: 'Yogurt', time: '1 min', effort: 'minimal', why: 'Probiotics and protein', howTo: 'Open and eat, add anything if you want' },
      { name: 'Handful of nuts', time: '10 sec', effort: 'minimal', why: 'Sustained energy', howTo: 'Grab and eat' }
    ];

    return { success: true, ideas, source: 'fallback' };
  }

  getFallbackMoodFoods(moodTarget) {
    const suggestions = [
      { food: 'Dark chocolate', benefit: 'Contains compounds that may boost mood', easyWay: 'Keep small pieces accessible', encouragement: 'A small treat is self-care' },
      { food: 'Bananas', benefit: 'Natural sugars and B6 for energy', easyWay: 'No prep needed', encouragement: 'Easy wins count' },
      { food: 'Nuts', benefit: 'Omega-3s and protein for brain health', easyWay: 'Keep a jar nearby', encouragement: 'Snacking is valid eating' },
      { food: 'Oatmeal', benefit: 'Complex carbs for steady energy', easyWay: 'Instant packets work great', encouragement: 'Warm food can be comforting' },
      { food: 'Eggs', benefit: 'Complete protein and choline', easyWay: 'Microwave scrambled in 1 min', encouragement: 'Quick protein is still protein' }
    ];

    return { success: true, suggestions, moodTarget, source: 'fallback' };
  }

  getFallbackEnhancement(recipeName, steps) {
    return {
      success: true,
      enhanced: {
        simplifiedSteps: steps.map(s => s.length > 50 ? s.substring(0, 50) + '...' : s),
        encouragements: [
          'You started - that\'s the hardest part',
          'Take your time, there\'s no rush',
          'You\'re doing great'
        ],
        checkpoints: [Math.floor(steps.length / 2)],
        shortcuts: ['Use pre-cut ingredients if available', 'Skip optional garnishes'],
        gentleReminder: 'It doesn\'t have to be perfect. Nourishing yourself is what matters.'
      },
      source: 'fallback'
    };
  }
}

module.exports = LLMMealTool;
