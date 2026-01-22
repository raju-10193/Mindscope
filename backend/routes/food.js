/**
 * Food Routes
 *
 * API endpoints for food and nutrition features:
 * - LLM-powered recipe suggestions by ingredients
 * - Depression-friendly recipe enhancement
 * - Mood-boosting food suggestions
 * - Nearby healthy restaurants
 * - Quick meal ideas
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

// Import food tools
const LLMMealTool = require('../services/externalTools/llmMealTool');
const RestaurantTool = require('../services/externalTools/restaurantTool');

// Create tool instances
const llmMealTool = new LLMMealTool();
const restaurantTool = new RestaurantTool();

/**
 * GET /api/food/status
 * Check food API availability
 */
router.get('/status', async (req, res) => {
  res.json({
    success: true,
    services: {
      llmMeals: llmMealTool.isAvailable(),
      restaurants: await restaurantTool.isAvailable()
    }
  });
});

// ============ Recipe Endpoints ============

/**
 * POST /api/food/recipes/search-by-ingredients
 * Get LLM-generated recipes based on available ingredients
 */
router.post('/recipes/search-by-ingredients', authenticateToken, async (req, res) => {
  try {
    const { ingredients, energyLevel = 'medium', mealType = 'any', number = 3 } = req.body;

    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of ingredients'
      });
    }

    const result = await llmMealTool.getRecipesFromIngredients({
      ingredients,
      energyLevel,
      mealType,
      count: number
    });

    res.json(result);

  } catch (error) {
    console.error('Recipe search error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate recipes',
      error: error.message
    });
  }
});

/**
 * POST /api/food/recipes/quick-ideas
 * Get quick meal ideas based on energy level
 */
router.post('/recipes/quick-ideas', authenticateToken, async (req, res) => {
  try {
    const { energyLevel = 'low', preferences = [] } = req.body;

    const result = await llmMealTool.getQuickMealIdeas({
      energyLevel,
      preferences
    });

    res.json(result);

  } catch (error) {
    console.error('Quick ideas error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get meal ideas',
      error: error.message
    });
  }
});

/**
 * POST /api/food/recipes/mood-boost
 * Get mood-boosting food suggestions
 */
router.post('/recipes/mood-boost', authenticateToken, async (req, res) => {
  try {
    const { moodTarget, currentMood } = req.body;

    if (!moodTarget) {
      return res.status(400).json({
        success: false,
        message: 'moodTarget is required (energy, calm, focus, happiness, sleep)'
      });
    }

    const result = await llmMealTool.getMoodBoostingFoods({
      moodTarget,
      currentMood
    });

    res.json(result);

  } catch (error) {
    console.error('Mood boost foods error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get mood-boosting foods',
      error: error.message
    });
  }
});

/**
 * POST /api/food/recipes/:id/enhance
 * Get depression-friendly enhanced version of recipe
 */
router.post('/recipes/:id/enhance', authenticateToken, async (req, res) => {
  try {
    const { recipeName, ingredients = [], steps = [], energyLevel = 'medium' } = req.body;

    if (!recipeName) {
      return res.status(400).json({
        success: false,
        message: 'Recipe name is required'
      });
    }

    const enhanced = await llmMealTool.enhanceRecipe({
      recipeName,
      ingredients,
      steps,
      energyLevel
    });

    res.json({
      success: true,
      recipeName,
      enhancedRecipe: enhanced.enhanced
    });

  } catch (error) {
    console.error('Recipe enhancement error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to enhance recipe',
      error: error.message
    });
  }
});

// ============ Restaurant Endpoints ============

/**
 * POST /api/food/restaurants/nearby
 * Find healthy restaurants nearby
 */
router.post('/restaurants/nearby', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude, radius = 3000, preferences = [] } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Location (latitude and longitude) is required'
      });
    }

    const result = await restaurantTool.findHealthyRestaurants({
      latitude,
      longitude,
      radius,
      preferences
    });

    res.json(result);

  } catch (error) {
    console.error('Restaurant search error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search restaurants',
      error: error.message
    });
  }
});

/**
 * POST /api/food/restaurants/by-mood
 * Find restaurants based on emotional needs
 */
router.post('/restaurants/by-mood', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude, moodNeed, energyLevel = 'medium' } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Location (latitude and longitude) is required'
      });
    }

    if (!moodNeed) {
      return res.status(400).json({
        success: false,
        message: 'moodNeed is required (comfort, energy, social, quiet, healthy)'
      });
    }

    const result = await restaurantTool.findByMoodNeed({
      latitude,
      longitude,
      moodNeed,
      energyLevel
    });

    res.json(result);

  } catch (error) {
    console.error('Mood-based restaurant search error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search restaurants',
      error: error.message
    });
  }
});

/**
 * GET /api/food/restaurants/:placeId
 * Get restaurant details
 */
router.get('/restaurants/:placeId', authenticateToken, async (req, res) => {
  try {
    const result = await restaurantTool.getRestaurantDetails({
      placeId: req.params.placeId
    });

    res.json(result);

  } catch (error) {
    console.error('Restaurant details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get restaurant details',
      error: error.message
    });
  }
});

module.exports = router;
