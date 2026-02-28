'use client'

import { useState, useEffect } from 'react'
import {
  ArrowLeft, BarChart3, TrendingUp, Activity, Brain, Heart,
  Zap, Clock, Target, Smile, Frown, Meh
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { recoveryAPI } from '../../lib/api'

interface AnalyticsDashboardProps {
  onBack: () => void
}

const AGENT_COLORS: Record<string, string> = {
  emotional: '#ec4899',
  cognitive: '#8b5cf6',
  physical: '#22c55e',
  activity: '#f59e0b',
  mood: '#ec4899',
  worry: '#8b5cf6',
  sleep: '#22c55e',
  unknown: '#6b7280'
}

const AGENT_LABELS: Record<string, string> = {
  emotional: 'Emotional',
  cognitive: 'Cognitive',
  physical: 'Physical',
  activity: 'Activity',
  mood: 'Mood',
  worry: 'Worry',
  sleep: 'Sleep'
}

const TOOL_LABELS: Record<string, string> = {
  check_in: 'Check-in',
  mood_reframe: 'Mood Reframe',
  mood_log: 'Mood Log',
  affirmation: 'Affirmation',
  worry_process: 'Worry Processing',
  worry_reframe: 'Worry Reframe',
  grounding: 'Grounding',
  panic_support: 'Panic Support',
  worry_time: 'Worry Time',
  anxiety_ladder: 'Anxiety Ladder',
  sleep_diary: 'Sleep Diary',
  relaxation: 'Relaxation',
  activity_suggestion: 'Activity Suggestion',
  activity_challenge: 'Micro-Challenge',
  activity_plan: 'Activity Plan'
}

const SENTIMENT_COLORS = {
  positive: '#22c55e',
  neutral: '#6b7280',
  negative: '#ef4444'
}

export default function AnalyticsDashboard({ onBack }: AnalyticsDashboardProps) {
  const [overview, setOverview] = useState<any>(null)
  const [trends, setTrends] = useState<any>(null)
  const [period, setPeriod] = useState('14d')
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null)
  const [agentData, setAgentData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAnalytics()
  }, [period])

  useEffect(() => {
    if (selectedAgent) {
      loadAgentAnalytics(selectedAgent)
    }
  }, [selectedAgent])

  const loadAnalytics = async () => {
    setLoading(true)
    try {
      const [overviewRes, trendsRes] = await Promise.all([
        recoveryAPI.getAnalyticsOverview(),
        recoveryAPI.getTrends(period)
      ])
      setOverview(overviewRes.data?.analytics || overviewRes.data)
      setTrends(trendsRes.data?.trends || trendsRes.data)
    } catch (err) {
      console.error('Failed to load analytics:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadAgentAnalytics = async (agentName: string) => {
    try {
      const res = await recoveryAPI.getAgentAnalytics(agentName)
      setAgentData(res.data?.analytics || res.data)
    } catch (err) {
      console.error('Failed to load agent analytics:', err)
    }
  }

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  if (loading && !overview) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    )
  }

  // Prepare chart data
  const moodChartData = (trends?.moodScores || [])
    .filter((d: any) => d.avgScore !== null)
    .map((d: any) => ({ ...d, date: formatDate(d.date) }))

  const activityChartData = (trends?.interactionCounts || [])
    .map((d: any) => ({ ...d, date: formatDate(d.date) }))

  const sentimentChartData = (trends?.sentimentOverTime || [])
    .map((d: any) => ({ ...d, date: formatDate(d.date) }))

  // Prepare tool usage data for horizontal bar chart
  const toolUsageData = Object.entries(overview?.toolBreakdown || {})
    .filter(([key]) => key !== 'check_in')
    .sort(([, a]: any, [, b]: any) => b - a)
    .slice(0, 8)
    .map(([toolType, count]) => ({
      name: TOOL_LABELS[toolType] || toolType,
      count,
      fill: AGENT_COLORS[getAgentForTool(toolType)] || '#6b7280'
    }))

  // Prepare sentiment donut data
  const sentimentTotals = (overview?.agentBreakdown ? Object.keys(overview.agentBreakdown) : [])
    .reduce(() => {
      // Aggregate from trends
      let pos = 0, neut = 0, neg = 0
      ;(trends?.sentimentOverTime || []).forEach((d: any) => {
        pos += d.positive || 0
        neut += d.neutral || 0
        neg += d.negative || 0
      })
      return { positive: pos, neutral: neut, negative: neg }
    }, { positive: 0, neutral: 0, negative: 0 })

  // Actually compute sentiment totals properly
  let sentimentTotal = { positive: 0, neutral: 0, negative: 0 }
  ;(trends?.sentimentOverTime || []).forEach((d: any) => {
    sentimentTotal.positive += d.positive || 0
    sentimentTotal.neutral += d.neutral || 0
    sentimentTotal.negative += d.negative || 0
  })

  const sentimentDonutData = [
    { name: 'Positive', value: sentimentTotal.positive, color: SENTIMENT_COLORS.positive },
    { name: 'Neutral', value: sentimentTotal.neutral, color: SENTIMENT_COLORS.neutral },
    { name: 'Negative', value: sentimentTotal.negative, color: SENTIMENT_COLORS.negative }
  ].filter(d => d.value > 0)

  const hasSentimentData = sentimentDonutData.length > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-blue-500" />
              Recovery Analytics
            </h1>
            <p className="text-sm text-gray-500">Track your recovery journey and progress</p>
          </div>
        </div>

        {/* Period Toggle */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          {['7d', '14d', '30d'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                period === p
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {p === '7d' ? '7 Days' : p === '14d' ? '14 Days' : '30 Days'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryCard
          icon={<Activity className="w-5 h-5 text-blue-500" />}
          label="Total Interactions"
          value={overview?.totalInteractions || 0}
          gradient="from-blue-50 to-blue-100"
        />
        <SummaryCard
          icon={<Clock className="w-5 h-5 text-green-500" />}
          label="Days Active"
          value={overview?.engagement?.daysActive || 0}
          gradient="from-green-50 to-green-100"
        />
        <SummaryCard
          icon={<TrendingUp className="w-5 h-5 text-purple-500" />}
          label="Current Streak"
          value={`${overview?.engagement?.currentStreak || 0}d`}
          gradient="from-purple-50 to-purple-100"
        />
        <SummaryCard
          icon={<Target className="w-5 h-5 text-amber-500" />}
          label="Avg/Day"
          value={overview?.engagement?.averageInteractionsPerDay || 0}
          gradient="from-amber-50 to-amber-100"
        />
      </div>

      {/* Mood Trend Chart */}
      {moodChartData.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Heart className="w-5 h-5 text-pink-500" />
            Mood Trend
          </h2>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={moodChartData}>
              <defs>
                <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                formatter={(value: number) => [value.toFixed(1), 'Mood Score']}
              />
              <Area
                type="monotone"
                dataKey="avgScore"
                stroke="#ec4899"
                strokeWidth={2}
                fill="url(#moodGradient)"
                dot={{ fill: '#ec4899', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Daily Activity Chart */}
      {activityChartData.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-500" />
            Daily Activity
          </h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={activityChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
              />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Interactions" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Tool Usage + Sentiment Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tool Usage */}
        {toolUsageData.length > 0 && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-500" />
              Most Used Tools
            </h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={toolUsageData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  stroke="#9ca3af"
                  width={110}
                />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} name="Times Used">
                  {toolUsageData.map((entry: any, index: number) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Sentiment Distribution */}
        {hasSentimentData && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Smile className="w-5 h-5 text-green-500" />
              Sentiment Distribution
            </h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={sentimentDonutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sentimentDonutData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                  formatter={(value: number, name: string) => [value, name]}
                />
                <Legend
                  formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Agent Breakdown */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" />
          Agent Breakdown
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(overview?.agentBreakdown || {}).map(([agent, count]: [string, any]) => (
            <button
              key={agent}
              onClick={() => setSelectedAgent(selectedAgent === agent ? null : agent)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedAgent === agent
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-100 hover:border-gray-200 bg-gray-50'
              }`}
            >
              <div
                className="w-3 h-3 rounded-full mb-2"
                style={{ backgroundColor: AGENT_COLORS[agent] || '#6b7280' }}
              />
              <p className="text-sm font-medium text-gray-900">
                {AGENT_LABELS[agent] || agent}
              </p>
              <p className="text-2xl font-bold" style={{ color: AGENT_COLORS[agent] || '#6b7280' }}>
                {count}
              </p>
              <p className="text-xs text-gray-500">interactions</p>
            </button>
          ))}
        </div>

        {/* Agent Detail */}
        {selectedAgent && agentData && (
          <div className="mt-6 pt-6 border-t border-gray-100">
            <h3 className="text-md font-semibold text-gray-800 mb-3">
              {AGENT_LABELS[selectedAgent] || selectedAgent} Agent Detail
            </h3>

            {/* Tool usage for this agent */}
            {agentData.toolUsage && Object.keys(agentData.toolUsage).length > 0 && (
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-2">Tool Usage</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(agentData.toolUsage).map(([tool, count]: [string, any]) => (
                    <span
                      key={tool}
                      className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700"
                    >
                      {TOOL_LABELS[tool] || tool}: <span className="font-semibold">{count}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Sentiment for this agent */}
            {agentData.sentimentDistribution && (
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-2">Sentiment</p>
                <div className="flex gap-4">
                  <div className="flex items-center gap-1">
                    <Smile className="w-4 h-4 text-green-500" />
                    <span className="text-sm">{agentData.sentimentDistribution.positive || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Meh className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{agentData.sentimentDistribution.neutral || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Frown className="w-4 h-4 text-red-500" />
                    <span className="text-sm">{agentData.sentimentDistribution.negative || 0}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Recent interactions */}
            {agentData.recentInteractions && agentData.recentInteractions.length > 0 && (
              <div>
                <p className="text-sm text-gray-500 mb-2">Recent Interactions</p>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {agentData.recentInteractions.slice(0, 10).map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                          {TOOL_LABELS[item.toolType] || item.toolType}
                        </span>
                        {item.response && (
                          <p className="text-sm text-gray-600 mt-1 truncate">{item.response}</p>
                        )}
                      </div>
                      <div className="text-right ml-3">
                        {item.score && (
                          <span className="text-sm font-semibold text-gray-700">{item.score}/5</span>
                        )}
                        <p className="text-xs text-gray-400">
                          {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      {(!overview || overview.totalInteractions === 0) && (
        <div className="bg-white rounded-xl p-12 shadow-sm border border-gray-100 text-center">
          <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No Data Yet</h3>
          <p className="text-gray-400">
            Start using recovery tools and check-ins to see your analytics here.
          </p>
        </div>
      )}
    </div>
  )
}

// Summary card sub-component
function SummaryCard({ icon, label, value, gradient }: {
  icon: React.ReactNode
  label: string
  value: string | number
  gradient: string
}) {
  return (
    <div className={`bg-gradient-to-br ${gradient} rounded-xl p-4 border border-white/50`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-medium text-gray-600">{label}</span>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  )
}

// Helper: map tool type to agent for coloring
function getAgentForTool(toolType: string): string {
  const mapping: Record<string, string> = {
    mood_reframe: 'emotional',
    mood_log: 'emotional',
    affirmation: 'emotional',
    worry_process: 'cognitive',
    worry_reframe: 'cognitive',
    grounding: 'cognitive',
    panic_support: 'cognitive',
    worry_time: 'cognitive',
    anxiety_ladder: 'cognitive',
    sleep_diary: 'physical',
    relaxation: 'physical',
    activity_suggestion: 'activity',
    activity_challenge: 'activity',
    activity_plan: 'activity'
  }
  return mapping[toolType] || 'unknown'
}
