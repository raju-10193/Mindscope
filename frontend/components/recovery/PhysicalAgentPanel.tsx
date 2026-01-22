'use client'

import { useState } from 'react'
import {
  Zap, Moon, Utensils, Droplets, Activity,
  ArrowLeft, ChevronRight, Check, Clock, Sun
} from 'lucide-react'
import toast from 'react-hot-toast'
import { recoveryAPI, foodAPI } from '../../lib/api'
import MealPlanner from './MealPlanner'

interface PhysicalAgentPanelProps {
  onBack: () => void
}

export default function PhysicalAgentPanel({ onBack }: PhysicalAgentPanelProps) {
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toolResult, setToolResult] = useState<any>(null)

  // Sleep tracking states
  const [sleepHours, setSleepHours] = useState<number>(7)
  const [sleepQuality, setSleepQuality] = useState<number>(3)
  const [sleepNotes, setSleepNotes] = useState('')

  // Energy tracking
  const [energyLevel, setEnergyLevel] = useState<number>(3)

  const tools = [
    {
      id: 'sleep-diary',
      name: 'Sleep Check-in',
      description: 'Track your sleep patterns',
      icon: Moon,
      color: 'from-indigo-500 to-purple-600'
    },
    {
      id: 'meal-planner',
      name: 'Meal Planning',
      description: 'Get recipe ideas based on ingredients',
      icon: Utensils,
      color: 'from-green-500 to-emerald-600'
    },
    {
      id: 'energy-tracking',
      name: 'Energy Check-in',
      description: 'Track and manage your energy',
      icon: Zap,
      color: 'from-amber-500 to-orange-600'
    },
    {
      id: 'hydration',
      name: 'Hydration Reminder',
      description: 'Stay hydrated throughout the day',
      icon: Droplets,
      color: 'from-cyan-500 to-blue-600'
    },
    {
      id: 'movement',
      name: 'Gentle Movement',
      description: 'Low-energy physical activities',
      icon: Activity,
      color: 'from-rose-500 to-pink-600'
    }
  ]

  const sleepQualityLabels = ['Very Poor', 'Poor', 'Fair', 'Good', 'Excellent']
  const energyLabels = ['Very Low', 'Low', 'Moderate', 'Good', 'High']

  const handleSleepCheckIn = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.submitCheckIn(
        'physical',
        `Sleep: ${sleepHours}h, Quality: ${sleepQualityLabels[sleepQuality - 1]}`,
        sleepNotes
      )

      let feedback = 'Thank you for logging your sleep.'
      if (sleepHours < 6) {
        feedback = 'Getting less than 6 hours can be tough. Try to prioritize rest when you can.'
      } else if (sleepHours >= 7 && sleepHours <= 9) {
        feedback = 'You\'re in a good sleep range. Consistency helps too.'
      }

      setToolResult({
        type: 'sleep',
        feedback,
        tips: getSleepTips(sleepQuality, sleepHours)
      })
      toast.success('Sleep logged!')
      setSleepNotes('')
    } catch (error) {
      toast.error('Failed to log sleep')
    } finally {
      setLoading(false)
    }
  }

  const getSleepTips = (quality: number, hours: number) => {
    const tips = []
    if (quality <= 2) {
      tips.push('Try to keep a consistent bedtime')
      tips.push('Avoid screens 30 minutes before bed')
    }
    if (hours < 6) {
      tips.push('Even 15 extra minutes of sleep can help')
      tips.push('A short afternoon rest might help (under 20 min)')
    }
    if (quality >= 4 && hours >= 7) {
      tips.push('Great sleep hygiene! Keep it up')
    }
    return tips.length > 0 ? tips : ['Track a few more nights to see patterns']
  }

  const handleEnergyCheckIn = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.submitCheckIn(
        'physical',
        `Energy: ${energyLabels[energyLevel - 1]}`,
        'Energy check-in'
      )

      const activities = getEnergyActivities(energyLevel)

      setToolResult({
        type: 'energy',
        level: energyLevel,
        label: energyLabels[energyLevel - 1],
        activities,
        message: energyLevel <= 2
          ? 'It\'s okay to have low energy. Be gentle with yourself.'
          : 'Here are some activities matched to your energy level:'
      })
      toast.success('Energy logged!')
    } catch (error) {
      toast.error('Failed to log energy')
    } finally {
      setLoading(false)
    }
  }

  const getEnergyActivities = (level: number) => {
    if (level <= 2) {
      return [
        'Rest without guilt',
        'Light stretching in bed',
        'Listen to calming music',
        'Sit by a window'
      ]
    } else if (level === 3) {
      return [
        'Short walk around the block',
        'Gentle yoga or stretching',
        'Light household task',
        'Slow-paced breathing exercises'
      ]
    } else {
      return [
        'Longer walk or light exercise',
        'Dance to a favorite song',
        'Complete a project task',
        'Social activity'
      ]
    }
  }

  const handleHydrationReminder = async () => {
    setLoading(true)
    try {
      setToolResult({
        type: 'hydration',
        reminder: 'Time to drink some water!',
        tips: [
          'Keep a water bottle nearby',
          'Set hourly reminders if needed',
          'Herbal tea counts too',
          'Aim for 8 glasses a day'
        ],
        tracking: {
          suggested: 8,
          unit: 'glasses'
        }
      })
    } finally {
      setLoading(false)
    }
  }

  const handleMovementSuggestion = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.agents.getActivitySuggestion('low')
      setToolResult({
        type: 'movement',
        ...result.data,
        exercises: [
          { name: 'Gentle Stretching', duration: '5 min', description: 'Stretch arms, neck, and back' },
          { name: 'Walking in Place', duration: '2 min', description: 'Just gentle movement' },
          { name: 'Shoulder Rolls', duration: '1 min', description: 'Release tension' },
          { name: 'Deep Breathing', duration: '3 min', description: 'With gentle arm movements' }
        ]
      })
    } catch (error) {
      setToolResult({
        type: 'movement',
        exercises: [
          { name: 'Gentle Stretching', duration: '5 min', description: 'Stretch arms, neck, and back' },
          { name: 'Walking in Place', duration: '2 min', description: 'Just gentle movement' }
        ],
        message: 'Any movement counts. Start small.'
      })
    } finally {
      setLoading(false)
    }
  }

  const renderToolContent = () => {
    switch (activeTool) {
      case 'sleep-diary':
        return (
          <div className="space-y-6">
            <div className="bg-indigo-50 rounded-lg p-4">
              <p className="text-gray-700">
                Track your sleep to identify patterns and improve rest.
              </p>
            </div>

            {/* Sleep Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How many hours did you sleep?
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="0"
                  max="12"
                  step="0.5"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(parseFloat(e.target.value))}
                  className="flex-1"
                />
                <span className="text-2xl font-bold text-indigo-600 w-16 text-center">
                  {sleepHours}h
                </span>
              </div>
            </div>

            {/* Sleep Quality */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How was your sleep quality?
              </label>
              <div className="flex justify-between">
                {sleepQualityLabels.map((label, i) => (
                  <button
                    key={i}
                    onClick={() => setSleepQuality(i + 1)}
                    className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                      sleepQuality === i + 1
                        ? 'bg-indigo-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes (optional)
              </label>
              <textarea
                value={sleepNotes}
                onChange={(e) => setSleepNotes(e.target.value)}
                placeholder="Anything that affected your sleep..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                rows={2}
              />
            </div>

            <button
              onClick={handleSleepCheckIn}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Logging...' : 'Log Sleep'}
            </button>

            {toolResult?.type === 'sleep' && (
              <div className="space-y-3">
                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-gray-800">{toolResult.feedback}</p>
                </div>
                {toolResult.tips.length > 0 && (
                  <div className="bg-indigo-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Tips:</h4>
                    <ul className="space-y-1">
                      {toolResult.tips.map((tip: string, i: number) => (
                        <li key={i} className="flex items-start text-sm text-gray-700">
                          <Check className="w-4 h-4 text-indigo-500 mr-2 flex-shrink-0 mt-0.5" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )

      case 'meal-planner':
        return (
          <MealPlanner
            onSearchRecipes={async (ingredients) => {
              const res = await foodAPI.searchByIngredients(ingredients, 'medium', 'any', 3)
              return res.data
            }}
            onGetEnhancedRecipe={async (recipeName, ingredients, steps) => {
              const res = await foodAPI.getEnhancedRecipe(recipeName, ingredients, steps, 'medium')
              return res.data
            }}
            onFindRestaurants={async (lat, lng, moodNeed) => {
              const res = await foodAPI.findRestaurantsByMood(lat, lng, moodNeed)
              return res.data
            }}
          />
        )

      case 'energy-tracking':
        return (
          <div className="space-y-6">
            <div className="bg-amber-50 rounded-lg p-4">
              <p className="text-gray-700">
                Track your energy to find patterns and plan activities accordingly.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                How's your energy level right now?
              </label>
              <div className="flex justify-between mb-2">
                {energyLabels.map((label, i) => (
                  <button
                    key={i}
                    onClick={() => setEnergyLevel(i + 1)}
                    className={`flex-1 mx-1 py-3 rounded-lg text-sm font-medium transition-colors ${
                      energyLevel === i + 1
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleEnergyCheckIn}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Logging...' : 'Log Energy'}
            </button>

            {toolResult?.type === 'energy' && (
              <div className="space-y-3">
                <div className="bg-amber-50 rounded-lg p-4">
                  <p className="text-gray-800">{toolResult.message}</p>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">Suggested Activities:</h4>
                  <ul className="space-y-2">
                    {toolResult.activities.map((activity: string, i: number) => (
                      <li key={i} className="flex items-center text-gray-700">
                        <Zap className="w-4 h-4 text-amber-500 mr-2" />
                        {activity}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )

      case 'hydration':
        return (
          <div className="space-y-6">
            <div className="text-center py-6">
              <Droplets className="w-16 h-16 text-cyan-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Stay Hydrated</h3>
              <p className="text-gray-600 mb-6">
                Proper hydration affects mood, energy, and concentration.
              </p>
              <button
                onClick={handleHydrationReminder}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                Get Hydration Tips
              </button>
            </div>

            {toolResult?.type === 'hydration' && (
              <div className="space-y-4">
                <div className="bg-cyan-50 rounded-lg p-4 text-center">
                  <Droplets className="w-8 h-8 text-cyan-500 mx-auto mb-2" />
                  <p className="text-lg font-medium text-cyan-900">{toolResult.reminder}</p>
                </div>
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">Hydration Tips:</h4>
                  <ul className="space-y-2">
                    {toolResult.tips.map((tip: string, i: number) => (
                      <li key={i} className="flex items-start text-gray-700">
                        <Check className="w-4 h-4 text-cyan-500 mr-2 flex-shrink-0 mt-0.5" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )

      case 'movement':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <Activity className="w-12 h-12 text-rose-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Gentle movement can help even when energy is low.
              </p>
              <button
                onClick={handleMovementSuggestion}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                {loading ? 'Loading...' : 'Get Movement Ideas'}
              </button>
            </div>

            {toolResult?.type === 'movement' && (
              <div className="space-y-4">
                <div className="grid gap-3">
                  {toolResult.exercises.map((exercise: any, i: number) => (
                    <div key={i} className="bg-rose-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-medium text-gray-900">{exercise.name}</h4>
                        <span className="text-sm text-rose-600 flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {exercise.duration}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{exercise.description}</p>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-gray-500 text-center">
                  Any movement counts. Start small and be kind to yourself.
                </p>
              </div>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center mb-6">
        <button
          onClick={onBack}
          className="p-2 hover:bg-gray-100 rounded-lg mr-3"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center">
          <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div className="ml-3">
            <h2 className="text-xl font-bold text-gray-900">Physical</h2>
            <p className="text-sm text-gray-600">Sleep, appetite, movement & energy</p>
          </div>
        </div>
      </div>

      {/* Tool Selection or Active Tool */}
      {!activeTool ? (
        <div className="grid gap-4">
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => {
                setActiveTool(tool.id)
                setToolResult(null)
              }}
              className="card p-4 text-left hover:shadow-md transition-shadow flex items-center"
            >
              <div className={`p-3 rounded-xl bg-gradient-to-br ${tool.color}`}>
                <tool.icon className="w-6 h-6 text-white" />
              </div>
              <div className="ml-4 flex-1">
                <h3 className="font-semibold text-gray-900">{tool.name}</h3>
                <p className="text-sm text-gray-600">{tool.description}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          ))}
        </div>
      ) : (
        <div className="card p-6">
          <button
            onClick={() => {
              setActiveTool(null)
              setToolResult(null)
            }}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to tools
          </button>
          {renderToolContent()}
        </div>
      )}
    </div>
  )
}
