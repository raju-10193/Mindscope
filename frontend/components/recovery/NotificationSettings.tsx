'use client'

import { useState } from 'react'
import { Bell, BellOff, Clock, Moon, Coffee, Droplet, Send, Check, AlertCircle } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'

export function NotificationSettings() {
  const {
    isSupported,
    isSubscribed,
    permission,
    preferences,
    loading,
    error,
    subscribe,
    unsubscribe,
    updatePreferences,
    sendTestNotification
  } = useNotifications()

  const [localPrefs, setLocalPrefs] = useState({
    checkInTime: preferences?.checkInTime || '09:00',
    mealReminders: preferences?.mealReminders ?? true,
    sleepReminders: preferences?.sleepReminders ?? true,
    bedtime: preferences?.bedtime || '22:00',
    encouragements: preferences?.encouragements ?? true,
    hydrationReminders: preferences?.hydrationReminders ?? false
  })
  const [saving, setSaving] = useState(false)
  const [testSent, setTestSent] = useState(false)

  // Handle preference changes
  const handlePreferenceChange = async (key: string, value: any) => {
    const newPrefs = { ...localPrefs, [key]: value }
    setLocalPrefs(newPrefs)

    setSaving(true)
    await updatePreferences({ [key]: value })
    setSaving(false)
  }

  // Handle subscribe/unsubscribe
  const handleToggleSubscription = async () => {
    if (isSubscribed) {
      await unsubscribe()
    } else {
      await subscribe()
    }
  }

  // Handle test notification
  const handleTestNotification = async () => {
    const success = await sendTestNotification()
    if (success) {
      setTestSent(true)
      setTimeout(() => setTestSent(false), 3000)
    }
  }

  if (!isSupported) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-yellow-800">Notifications not supported</h4>
            <p className="text-sm text-yellow-700 mt-1">
              Your browser doesn&apos;t support push notifications. Try using Chrome, Firefox, or Edge on desktop.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
        <Bell className="w-6 h-6 text-indigo-600" />
        Notification Settings
      </h2>

      {/* Permission/subscription status */}
      <div className={`p-4 rounded-lg mb-6 ${
        isSubscribed ? 'bg-green-50' : 'bg-gray-50'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isSubscribed ? (
              <Bell className="w-5 h-5 text-green-600" />
            ) : (
              <BellOff className="w-5 h-5 text-gray-400" />
            )}
            <div>
              <p className="font-medium text-gray-900">
                {isSubscribed ? 'Notifications enabled' : 'Notifications disabled'}
              </p>
              <p className="text-sm text-gray-500">
                {isSubscribed
                  ? 'You&apos;ll receive check-in reminders and encouragements'
                  : 'Enable to receive gentle reminders'}
              </p>
            </div>
          </div>
          <button
            onClick={handleToggleSubscription}
            disabled={loading}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              isSubscribed
                ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            } disabled:opacity-50`}
          >
            {loading ? 'Loading...' : isSubscribed ? 'Disable' : 'Enable'}
          </button>
        </div>

        {permission === 'denied' && (
          <p className="text-sm text-red-600 mt-2">
            Notifications are blocked. Please enable them in your browser settings.
          </p>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm mb-4">
          {error}
        </div>
      )}

      {/* Preferences (only show if subscribed) */}
      {isSubscribed && (
        <div className="space-y-6">
          {/* Check-in time */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Clock className="w-4 h-4" />
              Daily check-in time
            </label>
            <input
              type="time"
              value={localPrefs.checkInTime}
              onChange={(e) => handlePreferenceChange('checkInTime', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              When you&apos;ll receive your daily wellness check-in
            </p>
          </div>

          {/* Meal reminders */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coffee className="w-4 h-4 text-gray-600" />
              <div>
                <p className="font-medium text-gray-900">Meal reminders</p>
                <p className="text-sm text-gray-500">Gentle reminders to eat</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localPrefs.mealReminders}
                onChange={(e) => handlePreferenceChange('mealReminders', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Sleep reminders */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-gray-600" />
                <div>
                  <p className="font-medium text-gray-900">Sleep wind-down reminder</p>
                  <p className="text-sm text-gray-500">Reminder to start relaxing before bed</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={localPrefs.sleepReminders}
                  onChange={(e) => handlePreferenceChange('sleepReminders', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
            {localPrefs.sleepReminders && (
              <div className="ml-6">
                <label className="text-sm text-gray-600">Bedtime:</label>
                <input
                  type="time"
                  value={localPrefs.bedtime}
                  onChange={(e) => handlePreferenceChange('bedtime', e.target.value)}
                  className="ml-2 px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}
          </div>

          {/* Hydration reminders */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet className="w-4 h-4 text-gray-600" />
              <div>
                <p className="font-medium text-gray-900">Hydration reminders</p>
                <p className="text-sm text-gray-500">Periodic water reminders</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localPrefs.hydrationReminders}
                onChange={(e) => handlePreferenceChange('hydrationReminders', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Encouragements */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">💜</span>
              <div>
                <p className="font-medium text-gray-900">Encouragements</p>
                <p className="text-sm text-gray-500">Supportive messages throughout the day</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localPrefs.encouragements}
                onChange={(e) => handlePreferenceChange('encouragements', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Test notification */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleTestNotification}
              disabled={loading || testSent}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-100 text-gray-700 rounded-lg transition-colors"
            >
              {testSent ? (
                <>
                  <Check className="w-4 h-4 text-green-600" />
                  Test sent!
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send test notification
                </>
              )}
            </button>
          </div>

          {saving && (
            <p className="text-sm text-gray-500">Saving preferences...</p>
          )}
        </div>
      )}
    </div>
  )
}

export default NotificationSettings
