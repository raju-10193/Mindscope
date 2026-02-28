'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { useRouter } from 'next/navigation'
import {
  Brain, Heart, Zap, Activity, ArrowLeft, Shield,
  Pause, Play, Bell, Settings, ChevronRight, Sparkles, BarChart3
} from 'lucide-react'
import { recoveryAPI } from '../../../lib/api'
import toast from 'react-hot-toast'

// Import agent panels
import EmotionalAgentPanel from '../../../components/recovery/EmotionalAgentPanel'
import CognitiveAgentPanel from '../../../components/recovery/CognitiveAgentPanel'
import PhysicalAgentPanel from '../../../components/recovery/PhysicalAgentPanel'
import ActivityAgentPanel from '../../../components/recovery/ActivityAgentPanel'
import NotificationSettings from '../../../components/recovery/NotificationSettings'
import AnalyticsDashboard from '../../../components/recovery/AnalyticsDashboard'

// Agent/Cluster interface
interface ClusterAgent {
  name: string
  displayName?: string
  cluster?: string
  agentName?: string
  isActive: boolean
  priority: string
  checkInStreak: number
  totalCheckIns: number
  lastCheckIn: string | null
  criteria?: { criterion: number; name: string; score: number }[]
}

interface RecoveryStatus {
  hasActiveRecovery: boolean
  recovery?: {
    id: string
    status: string
    planStartDate: string
    plannedDurationDays: number
    activeAgents: ClusterAgent[]
    activatedClusters?: string[]
    clusterScores?: Record<string, { criteria: any[]; totalScore: number }>
    initialSeverity: {
      level: string
      totalScore: number
    }
    totalCheckIns: number
    daysActive: number
    criticalAlert?: {
      isCritical: boolean
      criterion: number
      message: string
      resources: {
        lifeline: string
        textLine: string
        emergency: string
      }
    }
  }
  message?: string
}

// Agent card data
const agentCards = [
  {
    id: 'emotional',
    name: 'Emotional/Mental',
    description: 'Mood tracking, journaling, gratitude exercises, and social connection',
    icon: Heart,
    color: 'from-pink-500 to-rose-600',
    bgColor: 'bg-pink-50',
    criteria: ['Mood (C1)', 'Interest/Enjoyment (C2)']
  },
  {
    id: 'cognitive',
    name: 'Cognitive/Behaviour',
    description: 'Thought reframing, grounding exercises, worry management, and self-worth',
    icon: Brain,
    color: 'from-purple-500 to-indigo-600',
    bgColor: 'bg-purple-50',
    criteria: ['Self-worth (C3)', 'Concentration (C4)', 'Worry (C5)', 'Scary Thoughts (C6)']
  },
  {
    id: 'physical',
    name: 'Physical',
    description: 'Sleep tracking, meal planning, energy management, and hydration',
    icon: Zap,
    color: 'from-green-500 to-emerald-600',
    bgColor: 'bg-green-50',
    criteria: ['Sleep (C7)', 'Appetite (C8)', 'Movement (C9)', 'Energy (C10)']
  },
  {
    id: 'activity',
    name: 'Activity',
    description: 'Daily planning, task breakdown, micro goals, and routine building',
    icon: Activity,
    color: 'from-amber-500 to-orange-600',
    bgColor: 'bg-amber-50',
    criteria: ['Functioning (C11)']
  }
]

export default function RecoveryPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<RecoveryStatus | null>(null)
  const [activePanel, setActivePanel] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)

  useEffect(() => {
    if (!user) {
      router.push('/auth/login')
      return
    }
    loadRecoveryStatus()
  }, [user, router])

  const loadRecoveryStatus = async () => {
    try {
      setLoading(true)
      const res = await recoveryAPI.getStatus()
      setStatus(res.data)
    } catch (error) {
      console.error('Failed to load recovery status:', error)
      toast.error('Failed to load recovery data')
    } finally {
      setLoading(false)
    }
  }

  const handlePauseResume = async () => {
    try {
      if (status?.recovery?.status === 'active') {
        await recoveryAPI.pause()
        toast.success('Recovery plan paused')
      } else {
        await recoveryAPI.resume()
        toast.success('Recovery plan resumed')
      }
      loadRecoveryStatus()
    } catch (error) {
      toast.error('Failed to update recovery status')
    }
  }

  // Get agent stats from recovery status
  const getAgentStats = (clusterId: string) => {
    const agent = status?.recovery?.activeAgents.find(
      a => a.cluster === clusterId || a.agentName === clusterId || a.name === clusterId
    )
    return agent || null
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 animate-pulse mx-auto mb-4" />
          <p className="text-gray-600">Loading recovery plan...</p>
        </div>
      </div>
    )
  }

  if (!status?.hasActiveRecovery) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-8">
        <div className="max-w-2xl mx-auto text-center">
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-8"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </button>

          <div className="card p-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Brain className="w-10 h-10 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">No Active Recovery Plan</h1>
            <p className="text-gray-600 mb-6">
              Complete an assessment to activate personalized recovery clusters that will help you
              with emotional wellness, cognitive patterns, physical health, and daily functioning.
            </p>
            <button
              onClick={() => router.push('/assessment')}
              className="btn-primary"
            >
              Start Assessment
            </button>
          </div>
        </div>
      </div>
    )
  }

  const recovery = status.recovery!
  const criticalAlert = recovery.criticalAlert

  // Show analytics dashboard if selected
  if (showAnalytics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <AnalyticsDashboard onBack={() => setShowAnalytics(false)} />
        </div>
      </div>
    )
  }

  // Show agent panel if selected
  if (activePanel) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        {/* Critical Alert Banner */}
        {criticalAlert?.isCritical && (
          <div className="bg-red-50 border-b border-red-200 px-4 py-3">
            <div className="max-w-6xl mx-auto flex items-center">
              <Shield className="w-5 h-5 text-red-600 mr-3 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-red-800 font-medium">{criticalAlert.message}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-sm">
                  <a href={`tel:${criticalAlert.resources.lifeline}`} className="text-red-700 underline font-medium">
                    Crisis Line: {criticalAlert.resources.lifeline}
                  </a>
                  <span className="text-red-600">{criticalAlert.resources.textLine}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto px-4 py-8">
          {activePanel === 'emotional' && (
            <EmotionalAgentPanel onBack={() => setActivePanel(null)} />
          )}
          {activePanel === 'cognitive' && (
            <CognitiveAgentPanel onBack={() => setActivePanel(null)} />
          )}
          {activePanel === 'physical' && (
            <PhysicalAgentPanel onBack={() => setActivePanel(null)} />
          )}
          {activePanel === 'activity' && (
            <ActivityAgentPanel onBack={() => setActivePanel(null)} />
          )}
        </div>
      </div>
    )
  }

  // Show settings panel
  if (showSettings) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center mb-6">
            <button
              onClick={() => setShowSettings(false)}
              className="p-2 hover:bg-gray-100 rounded-lg mr-3"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center">
              <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600">
                <Settings className="w-6 h-6 text-white" />
              </div>
              <div className="ml-3">
                <h2 className="text-xl font-bold text-gray-900">Settings</h2>
                <p className="text-sm text-gray-600">Notifications & preferences</p>
              </div>
            </div>
          </div>

          <NotificationSettings />

          <div className="card mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recovery Preferences</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Crisis Support</p>
                  <p className="text-sm text-gray-600">Always available - 988 Lifeline, Crisis Text Line</p>
                </div>
                <a
                  href="tel:988"
                  className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium hover:bg-red-200"
                >
                  Call 988
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Main agent cards view
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Critical Alert Banner */}
      {criticalAlert?.isCritical && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center">
            <Shield className="w-5 h-5 text-red-600 mr-3 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-red-800 font-medium">{criticalAlert.message}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                <a href={`tel:${criticalAlert.resources.lifeline}`} className="text-red-700 underline font-medium">
                  Crisis Line: {criticalAlert.resources.lifeline}
                </a>
                <span className="text-red-600">{criticalAlert.resources.textLine}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={() => router.push('/dashboard')}
                className="mr-4 p-2 hover:bg-gray-100 rounded-lg"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Recovery Agents</h1>
                <p className="text-sm text-gray-600">
                  Day {recovery.daysActive} of {recovery.plannedDurationDays}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAnalytics(true)}
                className="p-2 hover:bg-gray-100 rounded-lg"
                title="View Analytics"
              >
                <BarChart3 className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={() => setShowSettings(true)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <Bell className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={handlePauseResume}
                className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium ${
                  recovery.status === 'active'
                    ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                }`}
              >
                {recovery.status === 'active' ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Resume
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-blue-600">{recovery.daysActive}</div>
            <div className="text-sm text-gray-600">Days Active</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-green-600">{recovery.totalCheckIns}</div>
            <div className="text-sm text-gray-600">Total Check-ins</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-purple-600">
              {recovery.activatedClusters?.length || recovery.activeAgents.length}
            </div>
            <div className="text-sm text-gray-600">Active Agents</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-3xl font-bold text-amber-600">
              {Math.max(...recovery.activeAgents.map(a => a.checkInStreak), 0)}
            </div>
            <div className="text-sm text-gray-600">Best Streak</div>
          </div>
        </div>

        {/* Agent Cards */}
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Recovery Agents</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {agentCards.map((agent) => {
            const stats = getAgentStats(agent.id)
            const isActive = stats?.isActive || recovery.activatedClusters?.includes(agent.id)

            return (
              <button
                key={agent.id}
                onClick={() => setActivePanel(agent.id)}
                className={`card p-6 text-left hover:shadow-lg transition-all ${
                  isActive ? '' : 'opacity-60'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${agent.color}`}>
                    <agent.icon className="w-7 h-7 text-white" />
                  </div>
                  {stats && (
                    <div className="flex items-center text-amber-600">
                      <Sparkles className="w-4 h-4 mr-1" />
                      <span className="text-sm font-medium">{stats.checkInStreak} streak</span>
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-2">{agent.name}</h3>
                <p className="text-sm text-gray-600 mb-4">{agent.description}</p>

                {/* Criteria Tags */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {agent.criteria.map((criterion) => (
                    <span
                      key={criterion}
                      className={`text-xs px-2 py-1 rounded-full ${agent.bgColor} text-gray-700`}
                    >
                      {criterion}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">
                    {stats ? `${stats.totalCheckIns} check-ins` : 'Ready to start'}
                  </span>
                  <span className="flex items-center text-blue-600 font-medium">
                    Open Tools
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <button
              onClick={() => setActivePanel('emotional')}
              className="p-4 bg-pink-50 rounded-lg hover:bg-pink-100 transition-colors"
            >
              <Heart className="w-6 h-6 text-pink-500 mb-2" />
              <p className="text-sm font-medium text-gray-900">Log Mood</p>
            </button>
            <button
              onClick={() => setActivePanel('cognitive')}
              className="p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <Brain className="w-6 h-6 text-purple-500 mb-2" />
              <p className="text-sm font-medium text-gray-900">Grounding</p>
            </button>
            <button
              onClick={() => setActivePanel('physical')}
              className="p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <Zap className="w-6 h-6 text-green-500 mb-2" />
              <p className="text-sm font-medium text-gray-900">Meal Ideas</p>
            </button>
            <button
              onClick={() => setActivePanel('activity')}
              className="p-4 bg-amber-50 rounded-lg hover:bg-amber-100 transition-colors"
            >
              <Activity className="w-6 h-6 text-amber-500 mb-2" />
              <p className="text-sm font-medium text-gray-900">Plan Day</p>
            </button>
            <button
              onClick={() => setShowAnalytics(true)}
              className="p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <BarChart3 className="w-6 h-6 text-blue-500 mb-2" />
              <p className="text-sm font-medium text-gray-900">Analytics</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
