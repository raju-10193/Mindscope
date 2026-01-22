/**
 * MindScope Service Worker
 *
 * Handles push notifications and offline support.
 * Registered by the frontend app for web push notifications.
 */

// Service worker version for cache management
const SW_VERSION = '1.0.0';
const CACHE_NAME = `mindscope-cache-v${SW_VERSION}`;

// Files to cache for offline support
const OFFLINE_URLS = [
  '/offline.html',
  '/icons/mindscope.png',
  '/icons/badge.png'
];

// Install event - cache offline resources
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker v' + SW_VERSION);

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching offline resources');
        return cache.addAll(OFFLINE_URLS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker');

  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('[SW] Push received');

  let data = {
    title: 'MindScope',
    body: 'You have a new notification',
    icon: '/icons/mindscope.png',
    badge: '/icons/badge.png',
    tag: 'mindscope-notification',
    requireInteraction: false,
    data: {}
  };

  // Parse notification payload
  if (event.data) {
    try {
      const payload = event.data.json();
      data = { ...data, ...payload };
    } catch (e) {
      console.error('[SW] Error parsing push data:', e);
      data.body = event.data.text();
    }
  }

  // Show the notification
  const options = {
    body: data.body,
    icon: data.icon || '/icons/mindscope.png',
    badge: data.badge || '/icons/badge.png',
    tag: data.tag || 'mindscope',
    requireInteraction: data.requireInteraction || false,
    vibrate: [100, 50, 100],
    data: data.data || {},
    actions: data.actions || []
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification click event - handle user interaction
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.notification.tag);

  event.notification.close();

  // Handle notification actions
  if (event.action) {
    handleNotificationAction(event.action, event.notification.data);
    return;
  }

  // Default: open the app
  const urlToOpen = event.notification.data?.url || '/dashboard/recovery';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Focus existing window if open
        for (const client of clientList) {
          if (client.url.includes('/dashboard') && 'focus' in client) {
            return client.focus();
          }
        }
        // Otherwise open new window
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// Handle notification action buttons
function handleNotificationAction(action, data) {
  switch (action) {
    case 'call_988':
      // Open phone dialer with 988
      if (clients.openWindow) {
        clients.openWindow('tel:988');
      }
      break;

    case 'text_help':
      // Open SMS with crisis text line
      if (clients.openWindow) {
        clients.openWindow('sms:741741?body=HOME');
      }
      break;

    case 'snooze':
      // Reschedule notification for later
      console.log('[SW] Notification snoozed');
      // Could send message to main thread to reschedule
      break;

    case 'complete':
      // Mark task as complete
      console.log('[SW] Task marked complete');
      // Could send message to main thread to update
      break;

    default:
      console.log('[SW] Unknown action:', action);
  }
}

// Notification close event
self.addEventListener('notificationclose', (event) => {
  console.log('[SW] Notification closed:', event.notification.tag);

  // Could track dismissals for analytics
});

// Fetch event - handle network requests (optional offline support)
self.addEventListener('fetch', (event) => {
  // Only handle same-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  // For API requests, always go to network
  if (event.request.url.includes('/api/')) {
    return;
  }

  // For other requests, try network first, fall back to cache
  event.respondWith(
    fetch(event.request)
      .catch(() => {
        return caches.match(event.request)
          .then((response) => {
            if (response) {
              return response;
            }
            // If not in cache, return offline page for navigation requests
            if (event.request.mode === 'navigate') {
              return caches.match('/offline.html');
            }
            return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
          });
      })
  );
});

// Message event - receive messages from main thread
self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

console.log('[SW] Service worker loaded v' + SW_VERSION);
