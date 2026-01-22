'use client'

import { useState } from 'react'
import {
  Heart, BookOpen, Smile, Users, Sun, ArrowLeft,
  Check, Clock, Sparkles, ChevronRight
} from 'lucide-react'
import toast from 'react-hot-toast'
import { recoveryAPI } from '../../lib/api'

interface EmotionalAgentPanelProps {
  onBack: () => void
}

export default function EmotionalAgentPanel({ onBack }: EmotionalAgentPanelProps) {
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toolResult, setToolResult] = useState<any>(null)

  // Check-in states
  const [moodLevel, setMoodLevel] = useState<number>(4)
  const [moodNotes, setMoodNotes] = useState('')
  const [journalEntry, setJournalEntry] = useState('')
  const [journalPrompt, setJournalPrompt] = useState<string | null>(null)

  const tools = [
    {
      id: 'mood-tracking',
      name: 'Mood Check-in',
      description: 'Track how you\'re feeling right now',
      icon: Heart,
      color: 'from-pink-500 to-rose-600'
    },
    {
      id: 'journaling',
      name: 'Guided Journaling',
      description: 'Write with supportive prompts',
      icon: BookOpen,
      color: 'from-purple-500 to-indigo-600'
    },
    {
      id: 'gratitude',
      name: 'Gratitude Exercise',
      description: 'Notice the small positives',
      icon: Sparkles,
      color: 'from-amber-500 to-orange-600'
    },
    {
      id: 'pleasant-activities',
      name: 'Pleasant Activities',
      description: 'Find gentle activities for your energy',
      icon: Smile,
      color: 'from-green-500 to-emerald-600'
    },
    {
      id: 'social-connection',
      name: 'Social Connection',
      description: 'Plan to reach out to someone',
      icon: Users,
      color: 'from-blue-500 to-cyan-600'
    }
  ]

  const moodEmojis = ['😢', '😔', '😕', '😐', '🙂', '😊', '😄']
  const moodLabels = ['Very Low', 'Low', 'Below Avg', 'Neutral', 'Okay', 'Good', 'Very Good']

  const handleMoodCheckIn = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.submitCheckIn('emotional', moodLevel.toString(), moodNotes)
      setToolResult({
        type: 'mood',
        ...result.data
      })
      toast.success('Mood logged!')
      setMoodNotes('')
    } catch (error) {
      toast.error('Failed to log mood')
    } finally {
      setLoading(false)
    }
  }

  const handleGetJournalPrompt = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.agents.getExercises('emotional')
      const prompts = [
        'What emotion are you feeling right now? Where do you feel it in your body?',
        'What would you tell a friend who was feeling this way?',
        'What is one thing you did today, no matter how small?',
        'What do you need right now that you haven\'t been giving yourself?',
        'If your mood were weather, what would it be right now?'
      ]
      setJournalPrompt(prompts[Math.floor(Math.random() * prompts.length)])
      setToolResult(null)
    } catch (error) {
      setJournalPrompt('What emotion are you feeling right now? Where do you feel it in your body?')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitJournal = async () => {
    if (!journalEntry.trim()) return
    setLoading(true)
    try {
      const result = await recoveryAPI.submitCheckIn('emotional', journalEntry, `Journal: ${journalPrompt}`)
      setToolResult({
        type: 'journal',
        response: result.data.followUp || 'Thank you for writing. Putting thoughts into words is valuable.',
        saved: true
      })
      toast.success('Journal entry saved!')
      setJournalEntry('')
    } catch (error) {
      toast.error('Failed to save entry')
    } finally {
      setLoading(false)
    }
  }

  const handleGratitudeExercise = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.agents.getAffirmation()
      setToolResult({
        type: 'gratitude',
        exercise: {
          title: 'Three Good Things',
          instruction: 'Name three things that went okay today. They don\'t need to be big.',
          example: 'My coffee was warm. I saw a bird. I finished one task.'
        },
        affirmation: result.data.affirmation
      })
    } catch (error) {
      setToolResult({
        type: 'gratitude',
        exercise: {
          title: 'Sensory Gratitude',
          instruction: 'What is something pleasant you can sense right now?',
          example: 'The warmth of my blanket, the color of the sky, a familiar sound.'
        }
      })
    } finally {
      setLoading(false)
    }
  }

  const handlePleasantActivities = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.agents.getActivitySuggestion('low')
      setToolResult({
        type: 'activities',
        ...result.data,
        suggestions: [
          'Look out a window',
          'Listen to a favorite song',
          'Hold something soft',
          'Take a short walk',
          'Text someone you care about'
        ]
      })
    } catch (error) {
      setToolResult({
        type: 'activities',
        suggestions: [
          'Look out a window',
          'Listen to a favorite song',
          'Hold something soft'
        ],
        encouragement: 'When energy is low, the smallest actions count.'
      })
    } finally {
      setLoading(false)
    }
  }

  const renderToolContent = () => {
    switch (activeTool) {
      case 'mood-tracking':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                How are you feeling right now?
              </label>
              <div className="flex justify-between items-center mb-2">
                {moodEmojis.map((emoji, index) => (
                  <button
                    key={index}
                    onClick={() => setMoodLevel(index + 1)}
                    className={`text-3xl p-2 rounded-full transition-all ${
                      moodLevel === index + 1
                        ? 'bg-pink-100 scale-125'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <p className="text-center text-sm text-gray-600">
                {moodLabels[moodLevel - 1]}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Anything you want to note? (optional)
              </label>
              <textarea
                value={moodNotes}
                onChange={(e) => setMoodNotes(e.target.value)}
                placeholder="What's on your mind..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                rows={3}
              />
            </div>

            <button
              onClick={handleMoodCheckIn}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Logging...' : 'Log Mood'}
            </button>

            {toolResult?.type === 'mood' && (
              <div className="bg-pink-50 rounded-lg p-4">
                <p className="text-gray-800">{toolResult.followUp || 'Thank you for checking in.'}</p>
                {toolResult.support && (
                  <p className="text-sm text-gray-600 mt-2">{toolResult.support}</p>
                )}
              </div>
            )}
          </div>
        )

      case 'journaling':
        return (
          <div className="space-y-6">
            {!journalPrompt ? (
              <div className="text-center py-8">
                <BookOpen className="w-12 h-12 text-purple-500 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">Get a journaling prompt to guide your writing</p>
                <button
                  onClick={handleGetJournalPrompt}
                  disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg font-medium hover:opacity-90"
                >
                  {loading ? 'Getting prompt...' : 'Get a Prompt'}
                </button>
              </div>
            ) : (
              <>
                <div className="bg-purple-50 rounded-lg p-4">
                  <p className="text-lg text-purple-900 font-medium">{journalPrompt}</p>
                  <p className="text-sm text-purple-600 mt-2">
                    Write whatever comes to mind. There are no wrong answers.
                  </p>
                </div>

                <textarea
                  value={journalEntry}
                  onChange={(e) => setJournalEntry(e.target.value)}
                  placeholder="Start writing..."
                  className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent min-h-[200px]"
                />

                <div className="flex gap-3">
                  <button
                    onClick={handleGetJournalPrompt}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    New Prompt
                  </button>
                  <button
                    onClick={handleSubmitJournal}
                    disabled={loading || !journalEntry.trim()}
                    className="flex-1 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Entry'}
                  </button>
                </div>

                {toolResult?.type === 'journal' && (
                  <div className="bg-green-50 rounded-lg p-4 flex items-start">
                    <Check className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                    <p className="text-gray-800">{toolResult.response}</p>
                  </div>
                )}
              </>
            )}
          </div>
        )

      case 'gratitude':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <Sparkles className="w-12 h-12 text-amber-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">A gentle gratitude practice</p>
              <button
                onClick={handleGratitudeExercise}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                {loading ? 'Loading...' : 'Get Exercise'}
              </button>
            </div>

            {toolResult?.type === 'gratitude' && (
              <div className="space-y-4">
                <div className="bg-amber-50 rounded-lg p-4">
                  <h4 className="font-semibold text-amber-900 mb-2">{toolResult.exercise.title}</h4>
                  <p className="text-gray-800 mb-2">{toolResult.exercise.instruction}</p>
                  <p className="text-sm text-gray-600 italic">Example: {toolResult.exercise.example}</p>
                </div>
                {toolResult.affirmation && (
                  <div className="bg-pink-50 rounded-lg p-4">
                    <p className="text-gray-800 italic">"{toolResult.affirmation}"</p>
                  </div>
                )}
                <p className="text-sm text-gray-500 text-center">
                  Gratitude doesn't mean ignoring pain. It's noticing what's also there.
                </p>
              </div>
            )}
          </div>
        )

      case 'pleasant-activities':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <Smile className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Find gentle activities matched to your energy</p>
              <button
                onClick={handlePleasantActivities}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                {loading ? 'Finding...' : 'Get Suggestions'}
              </button>
            </div>

            {toolResult?.type === 'activities' && (
              <div className="space-y-4">
                <div className="bg-green-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">Here are some gentle options:</h4>
                  <ul className="space-y-2">
                    {toolResult.suggestions.map((activity: string, i: number) => (
                      <li key={i} className="flex items-center text-gray-700">
                        <span className="w-6 h-6 rounded-full bg-green-200 text-green-800 text-sm flex items-center justify-center mr-3">
                          {i + 1}
                        </span>
                        {activity}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-sm text-gray-500 text-center">
                  {toolResult.encouragement || 'There\'s no pressure to do any of these.'}
                </p>
              </div>
            )}
          </div>
        )

      case 'social-connection':
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <Users className="w-8 h-8 text-blue-500 mb-3" />
              <h4 className="font-medium text-gray-900 mb-2">Social Connection</h4>
              <p className="text-gray-600 text-sm">
                Connection can help, but it's okay if you're not ready. Here are some low-pressure ideas:
              </p>
            </div>

            <div className="space-y-3">
              {[
                { action: 'Send a text', description: 'Even "Hi, thinking of you" counts' },
                { action: 'Like/react to a post', description: 'Minimal effort, still connection' },
                { action: 'Write a message', description: 'You don\'t have to send it right away' },
                { action: 'Schedule a call', description: 'For when you have more energy' }
              ].map((item, i) => (
                <div key={i} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                  <p className="font-medium text-gray-900">{item.action}</p>
                  <p className="text-sm text-gray-500">{item.description}</p>
                </div>
              ))}
            </div>

            <p className="text-sm text-gray-500 text-center">
              Remember, reaching out is optional. Be kind to yourself.
            </p>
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
          <div className="p-2 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600">
            <Heart className="w-6 h-6 text-white" />
          </div>
          <div className="ml-3">
            <h2 className="text-xl font-bold text-gray-900">Emotional/Mental</h2>
            <p className="text-sm text-gray-600">Mood regulation & emotional wellness</p>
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
              setJournalPrompt(null)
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
