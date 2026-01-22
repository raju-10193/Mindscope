/**
 * Spoonacular Tool
 *
 * Provides recipe search and meal planning capabilities:
 * - Search recipes by ingredients user has available
 * - Get nutritional information
 * - Find mood-boosting foods
 * - Generate meal plans
 * - Consider dietary restrictions
 *
 * Uses Spoonacular API (https://spoonacular.com/food-api)
 */

const axios = require('axios');

class SpoonacularTool {
  constructor() {
    this.name = 'spoonacular';
    this.apiKey = process.env.SPOONACULAR_API_KEY;
    this.baseUrl = 'https://api.spoonacular.com';

    // Cache for reducing API calls
    this.cache = new Map();
    this.cacheTimeout = 30 * 60 * 1000; // 30 minutes

    // Mood-boosting ingredients
    this.moodBoosters = {
      omega3: ['salmon', 'sardines', 'mackerel', 'walnuts', 'flaxseed', 'chia seeds'],
      bVitamins: ['eggs', 'chicken', 'turkey', 'spinach', 'bananas', 'avocado'],
      magnesium: ['dark chocolate', 'almonds', 'spinach', 'pumpkin seeds', 'black beans'],
      probiotics: ['yogurt', 'kefir', 'kimchi', 'sauerkraut', 'miso'],
      antioxidants: ['blueberries', 'strawberries', 'dark chocolate', 'green tea', 'tomatoes'],
      tryptophan: ['turkey', 'chicken', 'bananas', 'oats', 'nuts', 'cheese']
    };

    // Energy-level appropriate meals
    this.energyMeals = {
      low: {
        maxReadyTime: 15,
        types: ['snack', 'smoothie', 'sandwich'],
        keywords: ['easy', 'quick', 'simple', 'no-cook']
      },
      medium: {
        maxReadyTime: 30,
        types: ['main course', 'salad', 'soup'],
        keywords: ['healthy', 'balanced', 'comfort']
      },
      high: {
        maxReadyTime: 60,
        types: ['main course', 'dessert'],
        keywords: ['homemade', 'cooking', 'baking']
      }
    };
  }

  /**
   * Get Gemini function declaration schema
   */
  static getSchema() {
    return {
      description: 'Recipe search and meal planning using Spoonacular API',
      functions: [
        {
          name: 'searchByIngredients',
          description: 'Find recipes using ingredients the user already has',
          parameters: {
            type: 'object',
            properties: {
              ingredients: {
                type: 'array',
                items: { type: 'string' },
                description: 'List of ingredients to search with'
              },
              number: {
                type: 'number',
                description: 'Number of recipes to return (1-10)'
              },
              ranking: {
                type: 'number',
                enum: [1, 2],
                description: '1 = maximize used ingredients, 2 = minimize missing ingredients'
              },
              ignorePantry: {
                type: 'boolean',
                description: 'Whether to ignore pantry staples'
              }
            },
            required: ['ingredients']
          }
        },
        {
          name: 'searchRecipes',
          description: 'Search for recipes with various filters',
          parameters: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query (e.g., "chicken soup", "healthy breakfast")'
              },
              diet: {
                type: 'string',
                enum: ['vegetarian', 'vegan', 'gluten free', 'ketogenic', 'paleo'],
                description: 'Diet type filter'
              },
              intolerances: {
                type: 'array',
                items: { type: 'string' },
                description: 'Food intolerances (dairy, egg, gluten, peanut, etc.)'
              },
              maxReadyTime: {
                type: 'number',
                description: 'Maximum preparation time in minutes'
              },
              type: {
                type: 'string',
                enum: ['main course', 'side dish', 'dessert', 'appetizer', 'salad', 'bread', 'breakfast', 'soup', 'snack', 'drink'],
                description: 'Type of dish'
              }
            },
            required: ['query']
          }
        },
        {
          name: 'getRecipeDetails',
          description: 'Get detailed information about a specific recipe',
          parameters: {
            type: 'object',
            properties: {
              recipeId: {
                type: 'number',
                description: 'Spoonacular recipe ID'
              },
              includeNutrition: {
                type: 'boolean',
                description: 'Include nutritional information'
              }
            },
            required: ['recipeId']
          }
        },
        {
          name: 'getMoodBoostingRecipes',
          description: 'Find recipes with ingredients that support mental health',
          parameters: {
            type: 'object',
            properties: {
              moodTarget: {
                type: 'string',
                enum: ['energy', 'calm', 'focus', 'happiness', 'sleep'],
                description: 'What mood aspect to target'
              },
              maxReadyTime: {
                type: 'number',
                description: 'Maximum preparation time in minutes'
              }
            },
            required: ['moodTarget']
          }
        },
        {
          name: 'getEnergyAppropriateRecipe',
          description: 'Get recipe based on user current energy level',
          parameters: {
            type: 'object',
            properties: {
              energyLevel: {
                type: 'string',
                enum: ['low', 'medium', 'high'],
                description: 'User current energy level'
              },
              mealType: {
                type: 'string',
                enum: ['breakfast', 'lunch', 'dinner', 'snack'],
                description: 'Type of meal'
              }
            },
            required: ['energyLevel']
          }
        }
      ]
    };
  }

  /**
   * Check if Spoonacular is available
   */
  async isAvailable() {
    return !!this.apiKey;
  }

  /**
   * Make API request with caching
   */
  async makeRequest(endpoint, params = {}) {
    const cacheKey = `${endpoint}_${JSON.stringify(params)}`;

    // Check cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseUrl}${endpoint}`, {
        params: {
          ...params,
          apiKey: this.apiKey
        }
      });

      // Cache response
      this.cache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now()
      });

      return response.data;
    } catch (error) {
      console.error(`Spoonacular API error (${endpoint}):`, error.message);
      throw error;
    }
  }

  /**
   * Search recipes by ingredients
   */
  async searchByIngredients(params, context = {}) {
    const { ingredients, number = 5, ranking = 1, ignorePantry = true } = params;

    if (!ingredients || ingredients.length === 0) {
      throw new Error('At least one ingredient is required');
    }

    const data = await this.makeRequest('/recipes/findByIngredients', {
      ingredients: ingredients.join(','),
      number: Math.min(number, 10),
      ranking,
      ignorePantry
    });

    // Enhance results with mood-boosting info
    const enhancedRecipes = data.map(recipe => ({
      id: recipe.id,
      title: recipe.title,
      image: recipe.image,
      usedIngredients: recipe.usedIngredients.map(i => i.name),
      usedIngredientCount: recipe.usedIngredientCount,
      missedIngredients: recipe.missedIngredients.map(i => i.name),
      missedIngredientCount: recipe.missedIngredientCount,
      likes: recipe.likes,
      hasMoodBoosters: this.checkMoodBoosters(
        recipe.usedIngredients.map(i => i.name.toLowerCase())
      )
    }));

    return {
      success: true,
      recipes: enhancedRecipes,
      searchedIngredients: ingredients,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Search recipes with filters
   */
  async searchRecipes(params, context = {}) {
    const {
      query,
      diet,
      intolerances,
      maxReadyTime,
      type,
      number = 5
    } = params;

    const searchParams = {
      query,
      number: Math.min(number, 10),
      addRecipeInformation: true
    };

    if (diet) searchParams.diet = diet;
    if (intolerances) searchParams.intolerances = intolerances.join(',');
    if (maxReadyTime) searchParams.maxReadyTime = maxReadyTime;
    if (type) searchParams.type = type;

    const data = await this.makeRequest('/recipes/complexSearch', searchParams);

    const recipes = data.results.map(recipe => ({
      id: recipe.id,
      title: recipe.title,
      image: recipe.image,
      readyInMinutes: recipe.readyInMinutes,
      servings: recipe.servings,
      healthScore: recipe.healthScore,
      vegetarian: recipe.vegetarian,
      vegan: recipe.vegan,
      glutenFree: recipe.glutenFree,
      dairyFree: recipe.dairyFree,
      summary: this.cleanSummary(recipe.summary)
    }));

    return {
      success: true,
      recipes,
      totalResults: data.totalResults,
      query,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get detailed recipe information
   */
  async getRecipeDetails(params, context = {}) {
    const { recipeId, includeNutrition = true } = params;

    const data = await this.makeRequest(`/recipes/${recipeId}/information`, {
      includeNutrition
    });

    const recipe = {
      id: data.id,
      title: data.title,
      image: data.image,
      readyInMinutes: data.readyInMinutes,
      servings: data.servings,
      summary: this.cleanSummary(data.summary),
      instructions: data.instructions,
      analyzedInstructions: data.analyzedInstructions?.[0]?.steps?.map(step => ({
        number: step.number,
        step: step.step,
        ingredients: step.ingredients?.map(i => i.name) || [],
        equipment: step.equipment?.map(e => e.name) || []
      })) || [],
      ingredients: data.extendedIngredients?.map(ing => ({
        name: ing.name,
        amount: ing.amount,
        unit: ing.unit,
        original: ing.original
      })) || [],
      diets: data.diets || [],
      healthScore: data.healthScore,
      sourceUrl: data.sourceUrl,
      creditsText: data.creditsText
    };

    // Add nutrition if available
    if (includeNutrition && data.nutrition) {
      recipe.nutrition = {
        calories: this.findNutrient(data.nutrition.nutrients, 'Calories'),
        protein: this.findNutrient(data.nutrition.nutrients, 'Protein'),
        carbs: this.findNutrient(data.nutrition.nutrients, 'Carbohydrates'),
        fat: this.findNutrient(data.nutrition.nutrients, 'Fat'),
        fiber: this.findNutrient(data.nutrition.nutrients, 'Fiber'),
        sugar: this.findNutrient(data.nutrition.nutrients, 'Sugar')
      };
    }

    // Check for mood-boosting ingredients
    recipe.moodBoosters = this.checkMoodBoosters(
      data.extendedIngredients?.map(i => i.name.toLowerCase()) || []
    );

    return {
      success: true,
      recipe,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get mood-boosting recipes
   */
  async getMoodBoostingRecipes(params, context = {}) {
    const { moodTarget, maxReadyTime = 45 } = params;

    // Map mood targets to beneficial nutrients/ingredients
    const moodNutrients = {
      energy: {
        query: 'energy boosting breakfast',
        ingredients: [...this.moodBoosters.bVitamins, 'oats', 'quinoa'],
        types: ['breakfast', 'snack']
      },
      calm: {
        query: 'calming comfort food',
        ingredients: [...this.moodBoosters.magnesium, 'chamomile', 'lavender'],
        types: ['soup', 'tea']
      },
      focus: {
        query: 'brain food healthy',
        ingredients: [...this.moodBoosters.omega3, 'blueberries', 'green tea'],
        types: ['salad', 'main course']
      },
      happiness: {
        query: 'mood boosting healthy',
        ingredients: [...this.moodBoosters.tryptophan, 'dark chocolate'],
        types: ['main course', 'snack']
      },
      sleep: {
        query: 'sleep promoting dinner',
        ingredients: [...this.moodBoosters.tryptophan, ...this.moodBoosters.magnesium],
        types: ['main course', 'drink']
      }
    };

    const target = moodNutrients[moodTarget] || moodNutrients.happiness;

    // Search with mood-specific query
    const searchResult = await this.searchRecipes({
      query: target.query,
      maxReadyTime,
      number: 5
    });

    // Also search by ingredients
    const ingredientSearch = await this.searchByIngredients({
      ingredients: target.ingredients.slice(0, 5),
      number: 3
    });

    return {
      success: true,
      moodTarget,
      explanation: this.getMoodExplanation(moodTarget),
      recipesByQuery: searchResult.recipes,
      recipesByIngredients: ingredientSearch.recipes,
      beneficialIngredients: target.ingredients,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get recipe based on energy level
   */
  async getEnergyAppropriateRecipe(params, context = {}) {
    const { energyLevel, mealType = 'snack' } = params;
    const config = this.energyMeals[energyLevel] || this.energyMeals.medium;

    // Build search query based on energy level
    const queryParts = [mealType];
    if (energyLevel === 'low') {
      queryParts.push('easy', 'quick', 'simple');
    } else if (energyLevel === 'medium') {
      queryParts.push('healthy', 'balanced');
    } else {
      queryParts.push('homemade', 'satisfying');
    }

    const result = await this.searchRecipes({
      query: queryParts.join(' '),
      maxReadyTime: config.maxReadyTime,
      number: 3
    });

    // Filter by ready time
    const appropriate = result.recipes.filter(
      r => r.readyInMinutes <= config.maxReadyTime
    );

    return {
      success: true,
      energyLevel,
      maxPrepTime: config.maxReadyTime,
      message: this.getEnergyMessage(energyLevel),
      recipes: appropriate.length > 0 ? appropriate : result.recipes,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Generate a simple meal plan
   */
  async generateMealPlan(params, context = {}) {
    const { diet, calories = 2000, exclude = [] } = params;

    const planParams = {
      timeFrame: 'day',
      targetCalories: calories
    };

    if (diet) planParams.diet = diet;
    if (exclude.length > 0) planParams.exclude = exclude.join(',');

    const data = await this.makeRequest('/mealplanner/generate', planParams);

    return {
      success: true,
      meals: data.meals?.map(meal => ({
        id: meal.id,
        title: meal.title,
        readyInMinutes: meal.readyInMinutes,
        servings: meal.servings,
        image: `https://spoonacular.com/recipeImages/${meal.id}-312x231.${meal.imageType}`
      })) || [],
      nutrients: data.nutrients,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Check if ingredients contain mood boosters
   */
  checkMoodBoosters(ingredients) {
    const found = {
      omega3: [],
      bVitamins: [],
      magnesium: [],
      probiotics: [],
      antioxidants: [],
      tryptophan: []
    };

    for (const [category, boosters] of Object.entries(this.moodBoosters)) {
      for (const booster of boosters) {
        if (ingredients.some(ing => ing.includes(booster.toLowerCase()))) {
          found[category].push(booster);
        }
      }
    }

    const total = Object.values(found).flat().length;

    return {
      count: total,
      categories: found,
      hasMoodBoosters: total > 0
    };
  }

  /**
   * Get mood explanation
   */
  getMoodExplanation(target) {
    const explanations = {
      energy: 'These recipes contain B vitamins and complex carbs to help sustain your energy throughout the day.',
      calm: 'Foods rich in magnesium can help promote relaxation and reduce stress.',
      focus: 'Omega-3 fatty acids and antioxidants support brain function and concentration.',
      happiness: 'Tryptophan and dark chocolate can help boost serotonin, your natural mood elevator.',
      sleep: 'These ingredients contain compounds that may help promote better sleep quality.'
    };
    return explanations[target] || 'A balanced meal supports overall wellbeing.';
  }

  /**
   * Get energy-appropriate message
   */
  getEnergyMessage(level) {
    const messages = {
      low: 'When energy is low, simple no-cook or minimal-prep meals are perfect. No pressure to cook elaborately.',
      medium: 'A moderate cooking session can be grounding. These recipes are manageable and nutritious.',
      high: 'Great energy! These recipes are satisfying to make and can be a form of self-care.'
    };
    return messages[level] || 'Choose what feels right for you today.';
  }

  /**
   * Find nutrient value from nutrition data
   */
  findNutrient(nutrients, name) {
    const nutrient = nutrients?.find(n => n.name === name);
    return nutrient ? { amount: nutrient.amount, unit: nutrient.unit } : null;
  }

  /**
   * Clean HTML from summary
   */
  cleanSummary(summary) {
    if (!summary) return '';
    return summary
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 300) + '...';
  }
}

module.exports = SpoonacularTool;
