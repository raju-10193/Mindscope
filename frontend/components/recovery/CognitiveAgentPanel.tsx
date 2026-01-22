'use client'

import { useState } from 'react'
import {
  Brain, RefreshCw, Shield, Clock, AlertTriangle, Eye,
  ArrowLeft, ChevronRight, Phone
} from 'lucide-react'
import toast from 'react-hot-toast'
import { recoveryAPI } from '../../lib/api'

interface CognitiveAgentPanelProps {
  onBack: () => void
}

export default function CognitiveAgentPanel({ onBack }: CognitiveAgentPanelProps) {
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toolResult, setToolResult] = useState<any>(null)

  // Input states
  const [thought, setThought] = useState('')
  const [worry, setWorry] = useState('')
  const [groundingStep, setGroundingStep] = useState(0)

  const tools = [
    {
      id: 'thought-reframe',
      name: 'Thought Reframing',
      description: 'Examine and reframe difficult thoughts',
      icon: RefreshCw,
      color: 'from-purple-500 to-indigo-600'
    },
    {
      id: 'grounding',
      name: '5-4-3-2-1 Grounding',
      description: 'Come back to the present moment',
      icon: Eye,
      color: 'from-teal-500 to-cyan-600'
    },
    {
      id: 'worry-processing',
      name: 'Worry Processing',
      description: 'Work through persistent worries',
      icon: Clock,
      color: 'from-amber-500 to-orange-600'
    },
    {
      id: 'self-worth',
      name: 'Self-Worth Exercise',
      description: 'Gentle reminders of your value',
      icon: Shield,
      color: 'from-pink-500 to-rose-600'
    },
    {
      id: 'crisis-resources',
      name: 'Crisis Resources',
      description: 'Always available support',
      icon: Phone,
      color: 'from-red-500 to-rose-600'
    }
  ]

  const groundingSteps = [
    { sense: 'See', count: 5, instruction: 'Name 5 things you can SEE right now' },
    { sense: 'Touch', count: 4, instruction: 'Name 4 things you can TOUCH or feel' },
    { sense: 'Hear', count: 3, instruction: 'Name 3 things you can HEAR' },
    { sense: 'Smell', count: 2, instruction: 'Name 2 things you can SMELL' },
    { sense: 'Taste', count: 1, instruction: 'Name 1 thing you can TASTE' }
  ]

  const handleThoughtReframe = async () => {
    if (!thought.trim()) return
    setLoading(true)
    try {
      const result = await recoveryAPI.submitCheckIn('cognitive', thought, 'Thought reframing')
      setToolResult({
        type: 'reframe',
        originalThought: thought,
        reframe: result.data.followUp || 'Your thought is understandable given how you\'re feeling. Remember that thoughts are not facts, even when they feel very real.',
        followUp: 'How does this alternative perspective feel?'
      })
      setThought('')
    } catch (error) {
      setToolResult({
        type: 'reframe',
        originalThought: thought,
        reframe: 'Your thought is understandable. Remember that thoughts are not facts, even when they feel very real. What evidence do you have for and against this thought?',
        followUp: 'Would it help to write down the evidence?'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleWorryProcess = async () => {
    if (!worry.trim()) return
    setLoading(true)
    try {
      const result = await recoveryAPI.submitCheckIn('cognitive', worry, 'Worry processing')
      setToolResult({
        type: 'worry',
        worry,
        analysis: result.data.followUp || 'This worry is understandable. Ask yourself: Is this something I can control? If yes, what\'s one small step? If no, how can I care for myself while sitting with uncertainty?'
      })
      setWorry('')
    } catch (error) {
      setToolResult({
        type: 'worry',
        worry,
        analysis: 'This worry is understandable. Consider: Is this something you can control? If yes, what\'s one small step you could take? If not, how can you care for yourself while sitting with uncertainty?'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleGroundingStart = () => {
    setGroundingStep(0)
    setToolResult({ type: 'grounding', started: true })
  }

  const handleSelfWorth = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.agents.getAffirmation()
      const exercises = [
        {
          title: 'Facts vs. Feelings',
          instruction: 'List 3 facts about yourself that don\'t depend on mood or opinions',
          example: 'I showed up today. I care about getting better. I am trying.'
        },
        {
          title: 'Past Evidence',
          instruction: 'Recall one time you did something kind or helpful',
          example: 'Remember - your worth isn\'t determined by productivity.'
        },
        {
          title: 'Self-Compassion Letter',
          instruction: 'Write to yourself as you would to a struggling friend',
          example: 'What would you say to comfort them? Say that to yourself.'
        }
      ]
      setToolResult({
        type: 'self-worth',
        exercise: exercises[Math.floor(Math.random() * exercises.length)],
        affirmation: result.data.affirmation
      })
    } catch (error) {
      setToolResult({
        type: 'self-worth',
        exercise: {
          title: 'Facts vs. Feelings',
          instruction: 'List 3 facts about yourself that don\'t depend on mood or opinions',
          example: 'I showed up today. I care about getting better. I am trying.'
        }
      })
    } finally {
      setLoading(false)
    }
  }

  const renderToolContent = () => {
    switch (activeTool) {
      case 'thought-reframe':
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-gray-700">
                Share a difficult thought you're having. We'll gently examine it together.
              </p>
            </div>

            <div>
              <textarea
                value={thought}
                onChange={(e) => setThought(e.target.value)}
                placeholder="I'm thinking that..."
                className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                rows={4}
              />
            </div>

            <button
              onClick={handleThoughtReframe}
              disabled={loading || !thought.trim()}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Explore This Thought'}
            </button>

            {toolResult?.type === 'reframe' && (
              <div className="space-y-4">
                <div className="bg-gray-100 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Your thought:</p>
                  <p className="text-gray-800 italic">"{toolResult.originalThought}"</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-4">
                  <p className="text-gray-800">{toolResult.reframe}</p>
                  <p className="text-sm text-purple-600 mt-3">{toolResult.followUp}</p>
                </div>
              </div>
            )}
          </div>
        )

      case 'grounding':
        return (
          <div className="space-y-6">
            {!toolResult?.started ? (
              <div className="text-center py-8">
                <Eye className="w-12 h-12 text-teal-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">5-4-3-2-1 Grounding</h3>
                <p className="text-gray-600 mb-6">
                  This exercise helps bring you back to the present moment using your senses.
                </p>
                <button
                  onClick={handleGroundingStart}
                  className="px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-600 text-white rounded-lg font-medium hover:opacity-90"
                >
                  Begin Exercise
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Progress */}
                <div className="flex justify-between mb-4">
                  {groundingSteps.map((_, i) => (
                    <div
                      key={i}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        i < groundingStep
                          ? 'bg-teal-500 text-white'
                          : i === groundingStep
                          ? 'bg-teal-100 text-teal-700 border-2 border-teal-500'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {5 - i}
                    </div>
                  ))}
                </div>

                {groundingStep < 5 ? (
                  <div className="bg-teal-50 rounded-lg p-6 text-center">
                    <p className="text-4xl mb-4">{groundingSteps[groundingStep].count}</p>
                    <p className="text-lg text-teal-900 font-medium mb-2">
                      {groundingSteps[groundingStep].sense}
                    </p>
                    <p className="text-gray-700">
                      {groundingSteps[groundingStep].instruction}
                    </p>
                    <button
                      onClick={() => setGroundingStep(groundingStep + 1)}
                      className="mt-6 px-6 py-2 bg-teal-500 text-white rounded-lg font-medium hover:bg-teal-600"
                    >
                      Done - Next
                    </button>
                  </div>
                ) : (
                  <div className="bg-green-50 rounded-lg p-6 text-center">
                    <Shield className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Well Done</h3>
                    <p className="text-gray-700 mb-4">
                      Take a moment. Notice if anything shifted, even slightly.
                    </p>
                    <button
                      onClick={() => {
                        setGroundingStep(0)
                        setToolResult(null)
                      }}
                      className="text-teal-600 hover:underline"
                    >
                      Do it again
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )

      case 'worry-processing':
        return (
          <div className="space-y-6">
            <div className="bg-amber-50 rounded-lg p-4">
              <p className="text-gray-700">
                Write down what's worrying you. We'll explore it together.
              </p>
            </div>

            <div>
              <textarea
                value={worry}
                onChange={(e) => setWorry(e.target.value)}
                placeholder="I'm worried about..."
                className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                rows={4}
              />
            </div>

            <button
              onClick={handleWorryProcess}
              disabled={loading || !worry.trim()}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Process This Worry'}
            </button>

            {toolResult?.type === 'worry' && (
              <div className="space-y-4">
                <div className="bg-amber-50 rounded-lg p-4">
                  <p className="text-gray-800">{toolResult.analysis}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">
                    <strong>Tip:</strong> Consider scheduling "worry time" - 15 minutes daily to process worries, then let them go until the next session.
                  </p>
                </div>
              </div>
            )}
          </div>
        )

      case 'self-worth':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <Shield className="w-12 h-12 text-pink-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">A gentle reminder of your inherent worth</p>
              <button
                onClick={handleSelfWorth}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                {loading ? 'Loading...' : 'Get Exercise'}
              </button>
            </div>

            {toolResult?.type === 'self-worth' && (
              <div className="space-y-4">
                <div className="bg-pink-50 rounded-lg p-4">
                  <h4 className="font-semibold text-pink-900 mb-2">{toolResult.exercise.title}</h4>
                  <p className="text-gray-800 mb-2">{toolResult.exercise.instruction}</p>
                  <p className="text-sm text-gray-600 italic">Example: {toolResult.exercise.example}</p>
                </div>
                {toolResult.affirmation && (
                  <div className="bg-purple-50 rounded-lg p-4">
                    <p className="text-gray-800 italic">"{toolResult.affirmation}"</p>
                  </div>
                )}
                <p className="text-sm text-gray-500 text-center">
                  Your worth is inherent. It doesn't depend on achievements or others' approval.
                </p>
              </div>
            )}
          </div>
        )

      case 'crisis-resources':
        return (
          <div className="space-y-6">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertTriangle className="w-6 h-6 text-red-600 mr-3 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-red-900 mb-1">
                    Your life matters
                  </h3>
                  <p className="text-red-800 text-sm">
                    If you're in crisis, please reach out. Support is available 24/7.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href="tel:988"
                className="block p-4 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">988 Suicide & Crisis Lifeline</p>
                    <p className="text-sm opacity-90">Call or text 988</p>
                  </div>
                  <Phone className="w-6 h-6" />
                </div>
              </a>

              <a
                href="sms:741741&body=HOME"
                className="block p-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Crisis Text Line</p>
                    <p className="text-sm opacity-90">Text HOME to 741741</p>
                  </div>
                  <Phone className="w-6 h-6" />
                </div>
              </a>

              <a
                href="tel:911"
                className="block p-4 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Emergency Services</p>
                    <p className="text-sm opacity-90">Call 911</p>
                  </div>
                  <Phone className="w-6 h-6" />
                </div>
              </a>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Safety Plan Reminder</h4>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>1. Remove access to means if possible</li>
                <li>2. Call a crisis line or go to emergency room</li>
                <li>3. Stay with someone you trust</li>
                <li>4. Remember: this moment will pass</li>
              </ul>
            </div>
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
          <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div className="ml-3">
            <h2 className="text-xl font-bold text-gray-900">Cognitive/Behaviour</h2>
            <p className="text-sm text-gray-600">Self-worth, concentration & worry management</p>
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
