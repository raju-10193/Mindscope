'use client'

import { useState, useEffect } from 'react'
import {
  Activity, Calendar, ListTodo, Target, Clock, Sparkles,
  ArrowLeft, ChevronRight, Check, Plus, X, Link, ExternalLink,
  CalendarPlus, RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'
import { recoveryAPI, calendarAPI } from '../../lib/api'

interface ActivityAgentPanelProps {
  onBack: () => void
}

interface Task {
  id: string
  text: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
}

interface CalendarEvent {
  id: string
  summary: string
  description?: string
  start: { dateTime?: string; date?: string }
  end: { dateTime?: string; date?: string }
  htmlLink?: string
}

export default function ActivityAgentPanel({ onBack }: ActivityAgentPanelProps) {
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [toolResult, setToolResult] = useState<any>(null)

  // Calendar states
  const [calendarConnected, setCalendarConnected] = useState(false)
  const [calendarLoading, setCalendarLoading] = useState(true)
  const [upcomingEvents, setUpcomingEvents] = useState<CalendarEvent[]>([])
  const [templates, setTemplates] = useState<any[]>([])

  // Daily plan states
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTask, setNewTask] = useState('')
  const [selectedPriority, setSelectedPriority] = useState<'low' | 'medium' | 'high'>('medium')

  // Routine states
  const [routineTime, setRoutineTime] = useState<'morning' | 'afternoon' | 'evening'>('morning')
  const [scheduleTime, setScheduleTime] = useState('09:00')

  // Check calendar connection on mount
  useEffect(() => {
    checkCalendarStatus()
  }, [])

  const checkCalendarStatus = async () => {
    try {
      setCalendarLoading(true)
      const res = await calendarAPI.getStatus()
      setCalendarConnected(res.data.connected)

      if (res.data.connected) {
        loadUpcomingEvents()
        loadTemplates()
      }
    } catch (error) {
      console.error('Calendar status check failed:', error)
    } finally {
      setCalendarLoading(false)
    }
  }

  const loadUpcomingEvents = async () => {
    try {
      const res = await calendarAPI.getTodayEvents()
      setUpcomingEvents(res.data.events || [])
    } catch (error) {
      console.error('Failed to load events:', error)
    }
  }

  const loadTemplates = async () => {
    try {
      const res = await calendarAPI.getTemplates()
      setTemplates(res.data.templates || [])
    } catch (error) {
      console.error('Failed to load templates:', error)
    }
  }

  const connectCalendar = async () => {
    try {
      const res = await calendarAPI.getAuthUrl()
      window.location.href = res.data.authUrl
    } catch (error) {
      toast.error('Failed to start calendar connection')
    }
  }

  const disconnectCalendar = async () => {
    try {
      await calendarAPI.disconnect()
      setCalendarConnected(false)
      setUpcomingEvents([])
      toast.success('Calendar disconnected')
    } catch (error) {
      toast.error('Failed to disconnect calendar')
    }
  }

  const tools = [
    {
      id: 'plan-day',
      name: 'Plan the Day',
      description: 'Create a gentle, achievable daily plan',
      icon: Calendar,
      color: 'from-amber-500 to-orange-600'
    },
    {
      id: 'calendar',
      name: 'Google Calendar',
      description: calendarConnected ? 'View & schedule events' : 'Connect your calendar',
      icon: CalendarPlus,
      color: 'from-blue-500 to-cyan-600'
    },
    {
      id: 'task-breakdown',
      name: 'Task Breakdown',
      description: 'Break big tasks into small steps',
      icon: ListTodo,
      color: 'from-indigo-500 to-purple-600'
    },
    {
      id: 'micro-goals',
      name: 'Micro Goals',
      description: 'Set tiny, achievable wins',
      icon: Target,
      color: 'from-green-500 to-emerald-600'
    },
    {
      id: 'routine-builder',
      name: 'Routine Builder',
      description: 'Build gentle daily routines',
      icon: Clock,
      color: 'from-purple-500 to-pink-600'
    },
    {
      id: 'celebrate',
      name: 'Celebrate Progress',
      description: 'Acknowledge what you\'ve done',
      icon: Sparkles,
      color: 'from-rose-500 to-red-600'
    }
  ]

  const addTask = () => {
    if (!newTask.trim()) return
    const task: Task = {
      id: Date.now().toString(),
      text: newTask,
      completed: false,
      priority: selectedPriority
    }
    setTasks([...tasks, task])
    setNewTask('')
  }

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t =>
      t.id === id ? { ...t, completed: !t.completed } : t
    ))
  }

  const removeTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id))
  }

  const handleSavePlan = async () => {
    if (tasks.length === 0) {
      toast.error('Add at least one task')
      return
    }
    setLoading(true)
    try {
      const completedCount = tasks.filter(t => t.completed).length
      await recoveryAPI.submitCheckIn(
        'activity',
        `Daily plan: ${tasks.length} tasks, ${completedCount} completed`,
        tasks.map(t => t.text).join(', ')
      )
      toast.success('Plan saved!')
      setToolResult({
        type: 'plan-saved',
        message: 'Your plan is set. Remember, it\'s okay to adjust as you go.',
        tasksCount: tasks.length
      })
    } catch (error) {
      toast.error('Failed to save plan')
    } finally {
      setLoading(false)
    }
  }

  const handleAddToCalendar = async (taskText: string) => {
    if (!calendarConnected) {
      toast.error('Connect your calendar first')
      return
    }

    setLoading(true)
    try {
      const startTime = new Date()
      startTime.setHours(startTime.getHours() + 1, 0, 0, 0) // Next hour

      const res = await calendarAPI.createEvent({
        summary: taskText,
        description: 'Task from MindScope recovery plan',
        startTime: startTime.toISOString(),
        duration: 30
      })

      toast.success('Added to calendar!')
      loadUpcomingEvents()
    } catch (error) {
      toast.error('Failed to add to calendar')
    } finally {
      setLoading(false)
    }
  }

  const handleScheduleFromTemplate = async (templateId: string) => {
    if (!calendarConnected) {
      toast.error('Connect your calendar first')
      return
    }

    setLoading(true)
    try {
      const [hours, minutes] = scheduleTime.split(':').map(Number)
      const startTime = new Date()
      startTime.setHours(hours, minutes, 0, 0)

      // If time has passed today, schedule for tomorrow
      if (startTime < new Date()) {
        startTime.setDate(startTime.getDate() + 1)
      }

      const res = await calendarAPI.createFromTemplate(
        templateId,
        startTime.toISOString()
      )

      toast.success('Scheduled successfully!')
      loadUpcomingEvents()
      setToolResult({
        type: 'calendar-scheduled',
        event: res.data
      })
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to schedule')
    } finally {
      setLoading(false)
    }
  }

  const handleScheduleRoutine = async () => {
    if (!calendarConnected) {
      toast.error('Connect your calendar first')
      return
    }

    const routineMap: Record<string, string> = {
      morning: 'morningRoutine',
      afternoon: 'mealTime',
      evening: 'eveningWindDown'
    }

    setLoading(true)
    try {
      const res = await calendarAPI.scheduleRoutine(
        routineMap[routineTime],
        scheduleTime,
        30 // 30 days
      )

      toast.success(`${routineTime} routine scheduled for 30 days!`)
      loadUpcomingEvents()
      setToolResult({
        type: 'routine-scheduled',
        message: `Your ${routineTime} routine is now scheduled daily at ${scheduleTime}`
      })
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to schedule routine')
    } finally {
      setLoading(false)
    }
  }

  const handleTaskBreakdown = async () => {
    setLoading(true)
    try {
      setToolResult({
        type: 'breakdown',
        example: {
          task: 'Clean the room',
          steps: [
            'Pick up 3 items from the floor',
            'Take dishes to kitchen',
            'Make the bed (or just straighten the blanket)',
            'Take a break if needed',
            'Optional: put away clothes'
          ]
        },
        tips: [
          'Each step should take less than 5 minutes',
          'It\'s okay to stop after any step',
          'Celebrate completing even one step'
        ]
      })
    } finally {
      setLoading(false)
    }
  }

  const handleMicroGoals = async () => {
    setLoading(true)
    try {
      const microGoals = [
        { goal: 'Drink a glass of water', time: '2 min', reward: 'Hydration boost!' },
        { goal: 'Stand up and stretch', time: '1 min', reward: 'Body thanks you' },
        { goal: 'Send one message', time: '2 min', reward: 'Connection made' },
        { goal: 'Open a window', time: '30 sec', reward: 'Fresh air' },
        { goal: 'Put away one item', time: '1 min', reward: 'Progress!' }
      ]
      setToolResult({
        type: 'micro-goals',
        goals: microGoals,
        message: 'Pick one micro goal. That\'s it. Just one.'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRoutineBuilder = async () => {
    setLoading(true)
    try {
      const routines = {
        morning: {
          name: 'Gentle Morning Routine',
          templateId: 'morningRoutine',
          activities: [
            { activity: 'Open curtains/blinds', time: '1 min' },
            { activity: 'Drink water', time: '1 min' },
            { activity: 'Stretch in bed', time: '2 min' },
            { activity: 'Get up when ready', time: 'Your pace' },
            { activity: 'Wash face', time: '2 min' }
          ],
          note: 'You don\'t have to do all of these. Pick what feels manageable.'
        },
        afternoon: {
          name: 'Midday Reset Routine',
          templateId: 'mealTime',
          activities: [
            { activity: 'Step away from screens', time: '5 min' },
            { activity: 'Eat something', time: '10 min' },
            { activity: 'Brief walk or stretch', time: '5 min' },
            { activity: 'Check in with yourself', time: '2 min' }
          ],
          note: 'A pause can help reset your energy.'
        },
        evening: {
          name: 'Wind-Down Routine',
          templateId: 'eveningWindDown',
          activities: [
            { activity: 'Dim lights', time: '1 min' },
            { activity: 'Put away devices', time: '5 min' },
            { activity: 'Light stretching', time: '5 min' },
            { activity: 'Read or listen to calm music', time: '15 min' },
            { activity: 'Gratitude thought', time: '1 min' }
          ],
          note: 'Signaling to your body that the day is ending.'
        }
      }
      setToolResult({
        type: 'routine',
        routine: routines[routineTime]
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCelebrate = async () => {
    setLoading(true)
    try {
      const result = await recoveryAPI.agents.getAffirmation()
      const achievements = [
        'You showed up today',
        'You\'re working on yourself',
        'You completed a check-in',
        'You\'re still going',
        'You asked for support'
      ]
      setToolResult({
        type: 'celebrate',
        affirmation: result.data.affirmation,
        achievements: achievements.slice(0, 3),
        message: 'Every step counts. Every effort matters.'
      })
    } catch (error) {
      setToolResult({
        type: 'celebrate',
        achievements: ['You showed up today', 'You\'re trying'],
        message: 'That matters more than you know.'
      })
    } finally {
      setLoading(false)
    }
  }

  const formatEventTime = (event: CalendarEvent) => {
    const start = event.start.dateTime || event.start.date
    if (!start) return ''
    const date = new Date(start)
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  const renderToolContent = () => {
    switch (activeTool) {
      case 'plan-day':
        return (
          <div className="space-y-6">
            <div className="bg-amber-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">Today's Plan</h3>
              <p className="text-sm text-gray-600">
                Keep it simple. 3 tasks is often enough. You can always add more later.
              </p>
            </div>

            {/* Add Task */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addTask()}
                placeholder="Add a task..."
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
              <button
                onClick={addTask}
                className="p-3 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Priority Selection */}
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as const).map((priority) => (
                <button
                  key={priority}
                  onClick={() => setSelectedPriority(priority)}
                  className={`px-3 py-1 rounded-full text-sm capitalize ${
                    selectedPriority === priority
                      ? priority === 'high'
                        ? 'bg-red-100 text-red-700'
                        : priority === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>

            {/* Task List */}
            <div className="space-y-2">
              {tasks.length === 0 ? (
                <p className="text-center text-gray-500 py-4">No tasks yet</p>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-center p-3 rounded-lg border ${
                      task.completed ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
                    }`}
                  >
                    <button
                      onClick={() => toggleTask(task.id)}
                      className={`w-6 h-6 rounded-full border-2 mr-3 flex items-center justify-center ${
                        task.completed
                          ? 'bg-green-500 border-green-500'
                          : 'border-gray-300'
                      }`}
                    >
                      {task.completed && <Check className="w-4 h-4 text-white" />}
                    </button>
                    <span className={`flex-1 ${task.completed ? 'line-through text-gray-400' : ''}`}>
                      {task.text}
                    </span>
                    {calendarConnected && !task.completed && (
                      <button
                        onClick={() => handleAddToCalendar(task.text)}
                        className="p-1 text-blue-500 hover:text-blue-700 mr-2"
                        title="Add to calendar"
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>
                    )}
                    <span className={`text-xs px-2 py-1 rounded-full mr-2 ${
                      task.priority === 'high'
                        ? 'bg-red-100 text-red-700'
                        : task.priority === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {task.priority}
                    </span>
                    <button
                      onClick={() => removeTask(task.id)}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {tasks.length > 0 && (
              <button
                onClick={handleSavePlan}
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Plan'}
              </button>
            )}

            {toolResult?.type === 'plan-saved' && (
              <div className="bg-green-50 rounded-lg p-4 flex items-center">
                <Check className="w-5 h-5 text-green-600 mr-3" />
                <p className="text-gray-800">{toolResult.message}</p>
              </div>
            )}
          </div>
        )

      case 'calendar':
        return (
          <div className="space-y-6">
            {/* Connection Status */}
            <div className={`rounded-lg p-4 ${calendarConnected ? 'bg-green-50' : 'bg-blue-50'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Calendar className={`w-5 h-5 mr-2 ${calendarConnected ? 'text-green-600' : 'text-blue-600'}`} />
                  <span className={`font-medium ${calendarConnected ? 'text-green-800' : 'text-blue-800'}`}>
                    {calendarConnected ? 'Google Calendar Connected' : 'Connect Google Calendar'}
                  </span>
                </div>
                {calendarConnected ? (
                  <button
                    onClick={disconnectCalendar}
                    className="text-sm text-gray-600 hover:text-red-600"
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    onClick={connectCalendar}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600"
                  >
                    Connect
                  </button>
                )}
              </div>
              {!calendarConnected && (
                <p className="text-sm text-gray-600 mt-2">
                  Connect your calendar to schedule routines, reminders, and self-care time.
                </p>
              )}
            </div>

            {calendarConnected && (
              <>
                {/* Today's Events */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">Today's Events</h4>
                    <button
                      onClick={loadUpcomingEvents}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                  {upcomingEvents.length === 0 ? (
                    <p className="text-gray-500 text-sm py-4 text-center">No events today</p>
                  ) : (
                    <div className="space-y-2">
                      {upcomingEvents.slice(0, 5).map((event) => (
                        <div key={event.id} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{event.summary}</p>
                            <p className="text-sm text-gray-500">{formatEventTime(event)}</p>
                          </div>
                          {event.htmlLink && (
                            <a
                              href={event.htmlLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-500 hover:text-blue-700"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Schedule */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Quick Schedule</h4>
                  <div className="mb-3">
                    <label className="block text-sm text-gray-600 mb-1">Time</label>
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'moodCheckIn', label: 'Mood Check-in', color: 'bg-blue-100 text-blue-700' },
                      { id: 'worryTime', label: 'Worry Time', color: 'bg-red-100 text-red-700' },
                      { id: 'selfCare', label: 'Self-Care', color: 'bg-green-100 text-green-700' },
                      { id: 'gentleMovement', label: 'Movement', color: 'bg-purple-100 text-purple-700' },
                      { id: 'gratitudePractice', label: 'Gratitude', color: 'bg-amber-100 text-amber-700' },
                      { id: 'groundingExercise', label: 'Grounding', color: 'bg-teal-100 text-teal-700' }
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleScheduleFromTemplate(item.id)}
                        disabled={loading}
                        className={`p-3 rounded-lg text-sm font-medium ${item.color} hover:opacity-80 disabled:opacity-50`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {toolResult?.type === 'calendar-scheduled' && (
                  <div className="bg-green-50 rounded-lg p-4 flex items-center">
                    <Check className="w-5 h-5 text-green-600 mr-3" />
                    <div>
                      <p className="text-gray-800 font-medium">Event scheduled!</p>
                      {toolResult.event?.htmlLink && (
                        <a
                          href={toolResult.event.htmlLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline flex items-center mt-1"
                        >
                          View in Google Calendar
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )

      case 'task-breakdown':
        return (
          <div className="space-y-6">
            <div className="bg-indigo-50 rounded-lg p-4">
              <p className="text-gray-700">
                Big tasks feel overwhelming. Let's break them down into tiny, manageable pieces.
              </p>
            </div>

            <button
              onClick={handleTaskBreakdown}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:opacity-90"
            >
              {loading ? 'Loading...' : 'Show Me How'}
            </button>

            {toolResult?.type === 'breakdown' && (
              <div className="space-y-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3">
                    Example: {toolResult.example.task}
                  </h4>
                  <ol className="space-y-2">
                    {toolResult.example.steps.map((step: string, i: number) => (
                      <li key={i} className="flex items-start">
                        <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-sm flex items-center justify-center mr-3 flex-shrink-0">
                          {i + 1}
                        </span>
                        <span className="text-gray-700">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="bg-indigo-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Tips:</h4>
                  <ul className="space-y-1">
                    {toolResult.tips?.map((tip: string, i: number) => (
                      <li key={i} className="text-sm text-gray-700 flex items-start">
                        <Check className="w-4 h-4 text-indigo-500 mr-2 flex-shrink-0 mt-0.5" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )

      case 'micro-goals':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <Target className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Sometimes the smallest wins are the biggest victories.
              </p>
              <button
                onClick={handleMicroGoals}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                {loading ? 'Loading...' : 'Get Micro Goals'}
              </button>
            </div>

            {toolResult?.type === 'micro-goals' && (
              <div className="space-y-4">
                <p className="text-center text-gray-700 font-medium">
                  {toolResult.message}
                </p>
                <div className="grid gap-3">
                  {toolResult.goals.map((item: any, i: number) => (
                    <div key={i} className="bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-gray-900">{item.goal}</h4>
                        <span className="text-sm text-green-600">{item.time}</span>
                      </div>
                      {item.reward && (
                        <p className="text-sm text-gray-600 mt-1">✨ {item.reward}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )

      case 'routine-builder':
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-gray-700">
                Routines provide structure without pressure. Pick a time of day to start.
              </p>
            </div>

            <div className="flex gap-2">
              {(['morning', 'afternoon', 'evening'] as const).map((time) => (
                <button
                  key={time}
                  onClick={() => setRoutineTime(time)}
                  className={`flex-1 py-3 rounded-lg font-medium capitalize ${
                    routineTime === time
                      ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>

            <button
              onClick={handleRoutineBuilder}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-lg font-medium hover:opacity-90"
            >
              {loading ? 'Loading...' : 'Get Routine'}
            </button>

            {toolResult?.type === 'routine' && (
              <div className="space-y-4">
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    {toolResult.routine.name}
                  </h4>
                  <div className="space-y-3">
                    {toolResult.routine.activities.map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-2 bg-purple-50 rounded-lg">
                        <span className="text-gray-800">{item.activity}</span>
                        <span className="text-sm text-purple-600">{item.time}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 mt-4 italic">
                    {toolResult.routine.note}
                  </p>
                </div>

                {/* Schedule to Calendar */}
                {calendarConnected && (
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2">Add to Calendar</h4>
                    <div className="flex gap-2">
                      <input
                        type="time"
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                        className="flex-1 p-2 border border-gray-300 rounded-lg"
                      />
                      <button
                        onClick={handleScheduleRoutine}
                        disabled={loading}
                        className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                      >
                        Schedule Daily
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      This will create a recurring event for 30 days
                    </p>
                  </div>
                )}

                {toolResult?.type === 'routine-scheduled' && (
                  <div className="bg-green-50 rounded-lg p-4 flex items-center">
                    <Check className="w-5 h-5 text-green-600 mr-3" />
                    <p className="text-gray-800">{toolResult.message}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )

      case 'celebrate':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <Sparkles className="w-12 h-12 text-rose-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Take a moment to acknowledge your efforts.
              </p>
              <button
                onClick={handleCelebrate}
                disabled={loading}
                className="px-6 py-3 bg-gradient-to-r from-rose-500 to-red-600 text-white rounded-lg font-medium hover:opacity-90"
              >
                {loading ? 'Loading...' : 'Celebrate Me'}
              </button>
            </div>

            {toolResult?.type === 'celebrate' && (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-rose-50 to-amber-50 rounded-lg p-6 text-center">
                  <Sparkles className="w-8 h-8 text-rose-500 mx-auto mb-3" />
                  <p className="text-lg text-gray-800 font-medium mb-4">
                    {toolResult.message}
                  </p>
                  <div className="space-y-2">
                    {toolResult.achievements.map((achievement: string, i: number) => (
                      <div key={i} className="flex items-center justify-center text-gray-700">
                        <Check className="w-5 h-5 text-green-500 mr-2" />
                        {achievement}
                      </div>
                    ))}
                  </div>
                </div>
                {toolResult.affirmation && (
                  <div className="bg-rose-50 rounded-lg p-4 text-center">
                    <p className="text-gray-800 italic">"{toolResult.affirmation}"</p>
                  </div>
                )}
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
          <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div className="ml-3">
            <h2 className="text-xl font-bold text-gray-900">Activity</h2>
            <p className="text-sm text-gray-600">Daily functioning & routine building</p>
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
              {tool.id === 'calendar' && calendarConnected && (
                <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full mr-2">
                  Connected
                </span>
              )}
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
