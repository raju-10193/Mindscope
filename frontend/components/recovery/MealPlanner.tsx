'use client'

import { useState } from 'react'
import { Search, MapPin, Loader2, UtensilsCrossed, Sun, ChefHat, Clock, Sparkles, ChevronDown, ChevronUp } from 'lucide-react'

interface MealPlannerProps {
  energyLevel?: 'low' | 'medium' | 'high'
  onSearchRecipes?: (ingredients: string[]) => Promise<any>
  onGetEnhancedRecipe?: (recipeName: string, ingredients: string[], steps: string[]) => Promise<any>
  onFindRestaurants?: (lat: number, lng: number, moodNeed: string) => Promise<any>
}

// LLM-generated recipe interface
interface LLMRecipe {
  id: string
  name: string
  time: string
  difficulty: 'effortless' | 'easy' | 'moderate'
  encouragement: string
  ingredients: string[]
  steps: string[]
  easyTip: string
  moodBenefit: string
}

interface Restaurant {
  id: string
  name: string
  address: string
  rating?: number
  priceLevel?: string
  isOpen?: boolean
  whyRecommended?: string
  photo?: string
}

export function MealPlanner({
  energyLevel = 'medium',
  onSearchRecipes,
  onGetEnhancedRecipe,
  onFindRestaurants
}: MealPlannerProps) {
  const [activeTab, setActiveTab] = useState<'ingredients' | 'mood' | 'restaurants'>('ingredients')
  const [ingredients, setIngredients] = useState('')
  const [recipes, setRecipes] = useState<LLMRecipe[]>([])
  const [expandedRecipe, setExpandedRecipe] = useState<string | null>(null)
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(false)
  const [moodNeed, setMoodNeed] = useState<string>('healthy')
  const [error, setError] = useState<string | null>(null)

  // Search recipes by ingredients using LLM
  const handleSearchRecipes = async () => {
    if (!ingredients.trim() || !onSearchRecipes) return

    setLoading(true)
    setError(null)
    setRecipes([])

    try {
      const ingredientList = ingredients.split(',').map(i => i.trim()).filter(i => i)
      const result = await onSearchRecipes(ingredientList)

      if (result.success && result.recipes) {
        setRecipes(result.recipes)
      } else {
        setError(result.message || 'Failed to generate recipes')
      }
    } catch (err) {
      setError('Failed to generate recipes. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Find nearby restaurants
  const handleFindRestaurants = async () => {
    if (!onFindRestaurants) return

    setLoading(true)
    setError(null)

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject)
      })

      const result = await onFindRestaurants(
        position.coords.latitude,
        position.coords.longitude,
        moodNeed
      )

      if (result.success) {
        setRestaurants(result.restaurants || [])
      } else {
        setError(result.message || 'Failed to find restaurants')
      }
    } catch (err: any) {
      if (err.code === 1) {
        setError('Location access denied. Please enable location to find nearby restaurants.')
      } else {
        setError('Failed to find restaurants. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Quick meal suggestions for low energy
  const quickMealSuggestions = [
    { name: 'Toast with nut butter', time: '2 min', energy: 'veryLow', benefit: 'Protein and healthy fats' },
    { name: 'Yogurt with fruit', time: '1 min', energy: 'veryLow', benefit: 'Probiotics and vitamins' },
    { name: 'Cheese and crackers', time: '1 min', energy: 'veryLow', benefit: 'Quick protein and carbs' },
    { name: 'Banana with peanut butter', time: '1 min', energy: 'veryLow', benefit: 'Natural energy boost' },
    { name: 'Smoothie', time: '5 min', energy: 'low', benefit: 'Easy to consume nutrition' },
    { name: 'Sandwich', time: '5 min', energy: 'low', benefit: 'Balanced meal' },
    { name: 'Scrambled eggs', time: '10 min', energy: 'medium', benefit: 'Complete protein' }
  ]

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'effortless': return 'bg-green-100 text-green-700'
      case 'easy': return 'bg-blue-100 text-blue-700'
      case 'moderate': return 'bg-yellow-100 text-yellow-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <UtensilsCrossed className="w-6 h-6 text-green-600" />
        Meal Support
      </h2>

      {/* Energy level indicator */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600">
          Current energy: <span className="font-medium capitalize">{energyLevel}</span>
        </p>
        <p className="text-xs text-gray-500 mt-1">
          {energyLevel === 'low'
            ? 'Simple, quick options are prioritized'
            : energyLevel === 'high'
            ? 'Ready for some cooking!'
            : 'Moderate prep options available'}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-4">
        <button
          onClick={() => setActiveTab('ingredients')}
          className={`flex-1 py-2 px-4 text-sm font-medium ${
            activeTab === 'ingredients'
              ? 'border-b-2 border-indigo-600 text-indigo-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <ChefHat className="w-4 h-4 inline mr-1" />
          By Ingredients
        </button>
        <button
          onClick={() => setActiveTab('mood')}
          className={`flex-1 py-2 px-4 text-sm font-medium ${
            activeTab === 'mood'
              ? 'border-b-2 border-indigo-600 text-indigo-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Sun className="w-4 h-4 inline mr-1" />
          Quick Ideas
        </button>
        <button
          onClick={() => setActiveTab('restaurants')}
          className={`flex-1 py-2 px-4 text-sm font-medium ${
            activeTab === 'restaurants'
              ? 'border-b-2 border-indigo-600 text-indigo-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <MapPin className="w-4 h-4 inline mr-1" />
          Nearby
        </button>
      </div>

      {/* Tab content */}
      <div className="min-h-[300px]">
        {/* Search by ingredients tab */}
        {activeTab === 'ingredients' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                What ingredients do you have?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                  placeholder="e.g., eggs, bread, tomatoes, cheese"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  onKeyDown={(e) => e.key === 'Enter' && handleSearchRecipes()}
                />
                <button
                  onClick={handleSearchRecipes}
                  disabled={loading || !ingredients.trim()}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 flex items-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Generate
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Separate ingredients with commas. AI will suggest depression-friendly recipes.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* LLM Recipe results */}
            {recipes.length > 0 && (
              <div className="space-y-4">
                <p className="text-sm text-gray-600 flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  Generated {recipes.length} recipes for you
                </p>
                <div className="space-y-3">
                  {recipes.map((recipe) => (
                    <div
                      key={recipe.id}
                      className="border border-gray-200 rounded-lg overflow-hidden"
                    >
                      {/* Recipe header */}
                      <button
                        onClick={() => setExpandedRecipe(expandedRecipe === recipe.id ? null : recipe.id)}
                        className="w-full p-4 text-left hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{recipe.name}</h3>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="flex items-center text-sm text-gray-500">
                                <Clock className="w-3 h-3 mr-1" />
                                {recipe.time}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${getDifficultyColor(recipe.difficulty)}`}>
                                {recipe.difficulty}
                              </span>
                            </div>
                            <p className="text-sm text-indigo-600 mt-2 italic">
                              &quot;{recipe.encouragement}&quot;
                            </p>
                          </div>
                          {expandedRecipe === recipe.id ? (
                            <ChevronUp className="w-5 h-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                      </button>

                      {/* Expanded content */}
                      {expandedRecipe === recipe.id && (
                        <div className="px-4 pb-4 border-t border-gray-100 bg-gray-50">
                          {/* Ingredients */}
                          <div className="mt-3">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">Ingredients:</h4>
                            <div className="flex flex-wrap gap-2">
                              {recipe.ingredients.map((ing, i) => (
                                <span key={i} className="px-2 py-1 bg-white rounded text-sm text-gray-600 border">
                                  {ing}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Steps */}
                          <div className="mt-4">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">Steps:</h4>
                            <ol className="space-y-2">
                              {recipe.steps.map((step, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="flex-shrink-0 w-5 h-5 bg-indigo-100 text-indigo-700 rounded-full text-xs flex items-center justify-center font-medium">
                                    {i + 1}
                                  </span>
                                  <span className="text-sm text-gray-600">{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          {/* Easy tip */}
                          {recipe.easyTip && (
                            <div className="mt-4 p-3 bg-green-50 rounded-lg">
                              <p className="text-sm text-green-700">
                                <strong>Even easier:</strong> {recipe.easyTip}
                              </p>
                            </div>
                          )}

                          {/* Mood benefit */}
                          {recipe.moodBenefit && (
                            <p className="mt-3 text-xs text-gray-500">
                              <strong>Why this helps:</strong> {recipe.moodBenefit}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick ideas tab */}
        {activeTab === 'mood' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Quick, low-effort meal ideas when cooking feels hard:
            </p>

            <div className="grid gap-3">
              {quickMealSuggestions
                .filter(meal => {
                  if (energyLevel === 'low') return ['veryLow', 'low'].includes(meal.energy)
                  if (energyLevel === 'medium') return true
                  return true
                })
                .map((meal, index) => (
                  <div
                    key={index}
                    className="p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{meal.name}</p>
                        <p className="text-sm text-gray-500">~{meal.time}</p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        meal.energy === 'veryLow'
                          ? 'bg-green-100 text-green-700'
                          : meal.energy === 'low'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {meal.energy === 'veryLow' ? 'Very easy' : meal.energy === 'low' ? 'Easy' : 'Medium'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{meal.benefit}</p>
                  </div>
                ))}
            </div>

            <div className="p-3 bg-purple-50 rounded-lg">
              <p className="text-sm text-purple-800">
                Remember: Eating anything is better than not eating.
                These suggestions are gentle starting points.
              </p>
            </div>
          </div>
        )}

        {/* Restaurants tab */}
        {activeTab === 'restaurants' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                What kind of food experience are you looking for?
              </label>
              <select
                value={moodNeed}
                onChange={(e) => setMoodNeed(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="healthy">Healthy options</option>
                <option value="comfort">Comfort food</option>
                <option value="energy">Energy boosting</option>
                <option value="quiet">Quiet, calm atmosphere</option>
                <option value="social">Good for being around others</option>
              </select>
            </div>

            <button
              onClick={handleFindRestaurants}
              disabled={loading}
              className="w-full py-2 px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
              Find nearby restaurants
            </button>

            {error && (
              <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Restaurant results */}
            {restaurants.length > 0 && (
              <div className="space-y-3">
                {restaurants.map((restaurant) => (
                  <div
                    key={restaurant.id}
                    className="p-3 border border-gray-200 rounded-lg"
                  >
                    <div className="flex items-start gap-3">
                      {restaurant.photo && (
                        <img
                          src={restaurant.photo}
                          alt={restaurant.name}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{restaurant.name}</h4>
                        <p className="text-sm text-gray-500">{restaurant.address}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {restaurant.rating && (
                            <span className="text-sm text-yellow-600">
                              ★ {restaurant.rating}
                            </span>
                          )}
                          {restaurant.priceLevel && (
                            <span className="text-sm text-gray-500">
                              {restaurant.priceLevel}
                            </span>
                          )}
                          {restaurant.isOpen !== undefined && (
                            <span className={`text-xs ${
                              restaurant.isOpen ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {restaurant.isOpen ? 'Open now' : 'Closed'}
                            </span>
                          )}
                        </div>
                        {restaurant.whyRecommended && (
                          <p className="text-xs text-indigo-600 mt-1">
                            {restaurant.whyRecommended}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                Going out to eat is a valid form of self-care.
                You don&apos;t have to cook every meal.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default MealPlanner
