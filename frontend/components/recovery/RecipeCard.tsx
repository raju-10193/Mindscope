'use client'

import { useState } from 'react'
import { Clock, Users, ChevronDown, ChevronUp, Heart, ExternalLink, Check } from 'lucide-react'

interface RecipeStep {
  number: number
  instruction: string
  encouragement?: string
  restBreak?: string
  alternative?: string
  timeEstimate?: string
}

interface EnhancedRecipe {
  title: string
  gentleIntro: string
  prepMessage: string
  simplifiedIngredients: Array<{
    item: string
    amount: string
    tip?: string
  }>
  steps: RecipeStep[]
  completionMessage: string
  storageNotes?: string
  lowEnergyTips?: string[]
  nutritionBenefits?: string
}

interface Recipe {
  id: number
  title: string
  image?: string
  readyInMinutes?: number
  servings?: number
  healthScore?: number
  summary?: string
}

interface RecipeCardProps {
  recipe: Recipe
  enhancedRecipe?: EnhancedRecipe
  onGetEnhanced?: (recipeId: number) => Promise<void>
  loadingEnhanced?: boolean
  energyLevel?: 'low' | 'medium' | 'high'
}

export function RecipeCard({
  recipe,
  enhancedRecipe,
  onGetEnhanced,
  loadingEnhanced = false,
  energyLevel = 'medium'
}: RecipeCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])

  const toggleStep = (stepNumber: number) => {
    if (completedSteps.includes(stepNumber)) {
      setCompletedSteps(completedSteps.filter(s => s !== stepNumber))
    } else {
      setCompletedSteps([...completedSteps, stepNumber])
    }
  }

  const allStepsComplete = enhancedRecipe?.steps?.length
    ? completedSteps.length === enhancedRecipe.steps.length
    : false

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
      {/* Header with image */}
      <div className="relative">
        {recipe.image && (
          <img
            src={recipe.image}
            alt={recipe.title}
            className="w-full h-48 object-cover"
          />
        )}
        {!recipe.image && (
          <div className="w-full h-32 bg-gradient-to-r from-green-100 to-blue-100 flex items-center justify-center">
            <span className="text-4xl">🍽️</span>
          </div>
        )}

        {/* Health score badge */}
        {recipe.healthScore && (
          <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium">
            Health: {recipe.healthScore}%
          </div>
        )}
      </div>

      {/* Recipe info */}
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{recipe.title}</h3>

        <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
          {recipe.readyInMinutes && (
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{recipe.readyInMinutes} min</span>
            </div>
          )}
          {recipe.servings && (
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{recipe.servings} servings</span>
            </div>
          )}
        </div>

        {/* Summary */}
        {recipe.summary && !enhancedRecipe && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{recipe.summary}</p>
        )}

        {/* Enhanced recipe intro */}
        {enhancedRecipe && (
          <div className="bg-blue-50 p-3 rounded-lg mb-4">
            <p className="text-sm text-blue-800">{enhancedRecipe.gentleIntro}</p>
          </div>
        )}

        {/* Get enhanced version button */}
        {!enhancedRecipe && onGetEnhanced && (
          <button
            onClick={() => onGetEnhanced(recipe.id)}
            disabled={loadingEnhanced}
            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            {loadingEnhanced ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Making it easier...
              </>
            ) : (
              <>
                <Heart className="w-4 h-4" />
                Get depression-friendly version
              </>
            )}
          </button>
        )}

        {/* Enhanced recipe content */}
        {enhancedRecipe && (
          <div className="space-y-4">
            {/* Expand/collapse toggle */}
            <button
              onClick={() => setExpanded(!expanded)}
              className="w-full flex items-center justify-between py-2 text-indigo-600 hover:text-indigo-700"
            >
              <span className="font-medium">
                {expanded ? 'Hide details' : 'Show step-by-step guide'}
              </span>
              {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>

            {expanded && (
              <div className="space-y-6">
                {/* Prep message */}
                <div className="bg-yellow-50 p-3 rounded-lg">
                  <p className="text-sm text-yellow-800">{enhancedRecipe.prepMessage}</p>
                </div>

                {/* Ingredients */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Ingredients</h4>
                  <ul className="space-y-2">
                    {enhancedRecipe.simplifiedIngredients.map((ing, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <span className="text-gray-600">{ing.amount}</span>
                        <span className="text-gray-900">{ing.item}</span>
                        {ing.tip && (
                          <span className="text-green-600 text-xs">({ing.tip})</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Steps */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Steps</h4>
                  <div className="space-y-3">
                    {enhancedRecipe.steps.map((step) => (
                      <div
                        key={step.number}
                        className={`p-3 rounded-lg border ${
                          completedSteps.includes(step.number)
                            ? 'bg-green-50 border-green-200'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() => toggleStep(step.number)}
                            className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                              completedSteps.includes(step.number)
                                ? 'bg-green-500 text-white'
                                : 'bg-white border-2 border-gray-300 text-gray-400'
                            }`}
                          >
                            {completedSteps.includes(step.number) ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <span className="text-xs">{step.number}</span>
                            )}
                          </button>
                          <div className="flex-1">
                            <p className={`text-sm ${
                              completedSteps.includes(step.number)
                                ? 'text-green-800 line-through'
                                : 'text-gray-900'
                            }`}>
                              {step.instruction}
                            </p>

                            {step.encouragement && !completedSteps.includes(step.number) && (
                              <p className="text-xs text-indigo-600 mt-1 italic">
                                {step.encouragement}
                              </p>
                            )}

                            {step.alternative && (
                              <p className="text-xs text-orange-600 mt-1">
                                Easier option: {step.alternative}
                              </p>
                            )}

                            {step.restBreak && (
                              <p className="text-xs text-blue-600 mt-1">
                                Take a break: {step.restBreak}
                              </p>
                            )}

                            {step.timeEstimate && (
                              <span className="text-xs text-gray-500 mt-1 block">
                                ~{step.timeEstimate}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Completion message */}
                {allStepsComplete && (
                  <div className="bg-green-100 p-4 rounded-lg text-center">
                    <span className="text-2xl mb-2 block">🎉</span>
                    <p className="text-green-800 font-medium">{enhancedRecipe.completionMessage}</p>
                  </div>
                )}

                {/* Low energy tips */}
                {enhancedRecipe.lowEnergyTips && enhancedRecipe.lowEnergyTips.length > 0 && (
                  <div className="bg-purple-50 p-3 rounded-lg">
                    <h5 className="text-sm font-medium text-purple-800 mb-2">If energy is very low:</h5>
                    <ul className="text-sm text-purple-700 space-y-1">
                      {enhancedRecipe.lowEnergyTips.map((tip, index) => (
                        <li key={index}>• {tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Nutrition benefits */}
                {enhancedRecipe.nutritionBenefits && (
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-green-800">
                      <strong>How this helps:</strong> {enhancedRecipe.nutritionBenefits}
                    </p>
                  </div>
                )}

                {/* Storage notes */}
                {enhancedRecipe.storageNotes && (
                  <p className="text-sm text-gray-600">
                    <strong>Leftovers:</strong> {enhancedRecipe.storageNotes}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default RecipeCard
