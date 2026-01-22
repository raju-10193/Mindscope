/**
 * useNotifications Hook
 *
 * React hook for managing push notifications in MindScope.
 * Handles:
 * - Service worker registration
 * - Push subscription
 * - Permission requests
 * - Notification preferences
 */

import { useState, useEffect, useCallback } from 'react';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

interface NotificationPreferences {
  enabled: boolean;
  checkInTime: string;
  mealReminders: boolean;
  mealTimes?: {
    breakfast: string;
    lunch: string;
    dinner: string;
  };
  sleepReminders: boolean;
  bedtime: string;
  encouragements: boolean;
  hydrationReminders: boolean;
}

interface UseNotificationsReturn {
  isSupported: boolean;
  isSubscribed: boolean;
  permission: NotificationPermission | 'default';
  preferences: NotificationPreferences | null;
  loading: boolean;
  error: string | null;
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  updatePreferences: (prefs: Partial<NotificationPreferences>) => Promise<boolean>;
  sendTestNotification: () => Promise<boolean>;
  requestPermission: () => Promise<boolean>;
}

// Check if notifications are supported
const checkSupport = (): boolean => {
  if (typeof window === 'undefined') return false;
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
};

// Convert VAPID key from base64 to Uint8Array
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function useNotifications(): UseNotificationsReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'default'>('default');
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  // Initialize on mount
  useEffect(() => {
    const init = async () => {
      // Check if notifications are supported
      const supported = checkSupport();
      setIsSupported(supported);

      if (!supported) {
        setLoading(false);
        return;
      }

      // Check permission status
      setPermission(Notification.permission);

      // Register service worker
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        setRegistration(reg);

        // Check if already subscribed
        const subscription = await reg.pushManager.getSubscription();
        setIsSubscribed(!!subscription);

        // Load preferences from server if logged in
        const token = Cookies.get('token');
        if (token) {
          await loadPreferences();
        }
      } catch (err) {
        console.error('Service worker registration failed:', err);
        setError('Failed to initialize notifications');
      }

      setLoading(false);
    };

    init();
  }, []);

  // Load notification preferences from server
  const loadPreferences = async () => {
    try {
      const token = Cookies.get('token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/notifications/preferences`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPreferences(data.preferences);
        }
      }
    } catch (err) {
      console.error('Failed to load preferences:', err);
    }
  };

  // Request notification permission
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isSupported) return false;

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result === 'granted';
    } catch (err) {
      console.error('Permission request failed:', err);
      setError('Failed to request permission');
      return false;
    }
  }, [isSupported]);

  // Subscribe to push notifications
  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported || !registration) {
      setError('Notifications not supported');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // Request permission if needed
      if (Notification.permission !== 'granted') {
        const granted = await requestPermission();
        if (!granted) {
          setError('Permission denied');
          setLoading(false);
          return false;
        }
      }

      // Get VAPID public key from server
      const token = Cookies.get('token');
      const keyResponse = await fetch(`${API_BASE_URL}/notifications/vapid-key`);
      const keyData = await keyResponse.json();

      if (!keyData.success || !keyData.publicKey) {
        setError('Server not configured for push notifications');
        setLoading(false);
        return false;
      }

      // Subscribe to push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyData.publicKey)
      });

      // Send subscription to server
      const response = await fetch(`${API_BASE_URL}/notifications/subscribe`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ subscription })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setIsSubscribed(true);
          setPreferences(data.preferences);
          setLoading(false);
          return true;
        }
      }

      setError('Failed to register subscription');
      setLoading(false);
      return false;

    } catch (err) {
      console.error('Subscribe failed:', err);
      setError('Failed to subscribe');
      setLoading(false);
      return false;
    }
  }, [isSupported, registration, requestPermission]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!registration) return false;

    setLoading(true);
    setError(null);

    try {
      // Unsubscribe from push manager
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
      }

      // Notify server
      const token = Cookies.get('token');
      const response = await fetch(`${API_BASE_URL}/notifications/unsubscribe`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setIsSubscribed(false);
        setLoading(false);
        return true;
      }

      setError('Failed to unsubscribe');
      setLoading(false);
      return false;

    } catch (err) {
      console.error('Unsubscribe failed:', err);
      setError('Failed to unsubscribe');
      setLoading(false);
      return false;
    }
  }, [registration]);

  // Update notification preferences
  const updatePreferences = useCallback(async (prefs: Partial<NotificationPreferences>): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const token = Cookies.get('token');
      const response = await fetch(`${API_BASE_URL}/notifications/preferences`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(prefs)
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPreferences(data.preferences);
          setLoading(false);
          return true;
        }
      }

      setError('Failed to update preferences');
      setLoading(false);
      return false;

    } catch (err) {
      console.error('Update preferences failed:', err);
      setError('Failed to update preferences');
      setLoading(false);
      return false;
    }
  }, []);

  // Send a test notification
  const sendTestNotification = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const token = Cookies.get('token');
      const response = await fetch(`${API_BASE_URL}/notifications/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setLoading(false);
        return data.success;
      }

      setError('Failed to send test notification');
      setLoading(false);
      return false;

    } catch (err) {
      console.error('Test notification failed:', err);
      setError('Failed to send test notification');
      setLoading(false);
      return false;
    }
  }, []);

  return {
    isSupported,
    isSubscribed,
    permission,
    preferences,
    loading,
    error,
    subscribe,
    unsubscribe,
    updatePreferences,
    sendTestNotification,
    requestPermission
  };
}

export default useNotifications;
