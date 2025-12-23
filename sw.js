/**
 * Block Flow Service Worker
 * ============================================
 */

const CACHE_NAME = 'blockflow-v1.0.0';
const STATIC_CACHE = 'blockflow-static-v1.0.0';
const DYNAMIC_CACHE = 'blockflow-dynamic-v1.0.0';

// Files to cache for offline functionality
const STATIC_FILES = [
  '/',
  '/index.html',
  '/css/main.css',
  '/css/control-panel.css',
  '/css/end-day.css',
  '/css/settings.css',
  '/css/components.css',
  '/js/app.js',
  '/js/storage.js',
  '/js/calculator.js',
  '/js/date-utils.js',
  '/js/export-import.js',
  '/js/print.js',
  '/js/notifications.js',
  '/js/control-panel.js',
  '/js/end-day.js',
  '/js/settings.js',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];

// Install event - cache static files
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('Service Worker: Caching static files');
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log('Service Worker: Static files cached successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('Service Worker: Error caching static files', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('Service Worker: Deleting old cache', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('Service Worker: Activated successfully');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache or network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip Chrome extensions and other non-http requests
  if (!request.url.startsWith('http')) {
    return;
  }

  // Handle different types of requests
  if (url.origin === location.origin) {
    // Same origin requests - use cache first strategy
    event.respondWith(cacheFirst(request));
  } else {
    // External resources - use network first strategy
    event.respondWith(networkFirst(request));
  }
});

// Cache first strategy for static assets
async function cacheFirst(request) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.status === 200) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.error('Cache first strategy failed:', error);
    
    // Return offline fallback for HTML pages
    if (request.destination === 'document') {
      return caches.match('/index.html');
    }
    
    throw error;
  }
}

// Network first strategy for external resources
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    
    // Cache successful responses
    if (networkResponse.status === 200) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.error('Network first strategy failed:', error);
    
    // Try to return cached version
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    throw error;
  }
}

// Background sync for data synchronization
self.addEventListener('sync', (event) => {
  console.log('Service Worker: Background sync triggered', event.tag);
  
  if (event.tag === 'data-sync') {
    event.waitUntil(syncData());
  } else if (event.tag === 'auto-export') {
    event.waitUntil(performAutoExport());
  }
});

// Sync data when online
async function syncData() {
  try {
    console.log('Service Worker: Syncing data...');
    
    // Get all clients
    const clients = await self.clients.matchAll();
    
    // Send message to app to sync data
    clients.forEach(client => {
      client.postMessage({
        type: 'SYNC_DATA',
        payload: {}
      });
    });
    
    console.log('Service Worker: Data sync message sent to clients');
  } catch (error) {
    console.error('Service Worker: Data sync failed', error);
  }
}

// Auto export functionality
async function performAutoExport() {
  try {
    console.log('Service Worker: Performing auto export...');
    
    const clients = await self.clients.matchAll();
    
    clients.forEach(client => {
      client.postMessage({
        type: 'AUTO_EXPORT',
        payload: {}
      });
    });
    
    console.log('Service Worker: Auto export message sent to clients');
  } catch (error) {
    console.error('Service Worker: Auto export failed', error);
  }
}

// Push notification handling
self.addEventListener('push', (event) => {
  console.log('Service Worker: Push notification received');
  
  const options = {
    body: 'تذكير: لم يتم إغلاق اليوم بعد',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: '2'
    },
    actions: [
      {
        action: 'open-app',
        title: 'فتح التطبيق',
        icon: '/icons/icon-96x96.png'
      },
      {
        action: 'dismiss',
        title: 'تجاهل',
        icon: '/icons/icon-96x96.png'
      }
    ]
  };

  if (event.data) {
    const data = event.data.json();
    options.body = data.body || options.body;
    options.title = data.title || 'Block Flow';
  }

  event.waitUntil(
    self.registration.showNotification('Block Flow', options)
  );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  console.log('Service Worker: Notification clicked', event.action);

  event.notification.close();

  if (event.action === 'open-app' || !event.action) {
    event.waitUntil(openApp());
  }
});

// Open app when notification clicked
async function openApp() {
  const clients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  });

  // If app is already open, focus it
  for (const client of clients) {
    if (client.url.includes(self.location.origin) && 'focus' in client) {
      return client.focus();
    }
  }

  // If app is not open, open a new window
  if (clients.openWindow) {
    return clients.openWindow('/');
  }
}

// Message handling from app
self.addEventListener('message', (event) => {
  console.log('Service Worker: Message received', event.data);

  const { type, payload } = event.data;

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
      
    case 'GET_VERSION':
      event.ports[0].postMessage({ version: CACHE_NAME });
      break;
      
    case 'CLEAR_CACHE':
      event.waitUntil(clearAllCaches());
      break;
      
    case 'CACHE_URLS':
      event.waitUntil(cacheUrls(payload.urls));
      break;
  }
});

// Clear all caches
async function clearAllCaches() {
  const cacheNames = await caches.keys();
  await Promise.all(
    cacheNames.map(cacheName => caches.delete(cacheName))
  );
  console.log('Service Worker: All caches cleared');
}

// Cache specific URLs
async function cacheUrls(urls) {
  const cache = await caches.open(DYNAMIC_CACHE);
  await cache.addAll(urls);
  console.log('Service Worker: URLs cached', urls);
}

// Periodic background sync (if supported)
self.addEventListener('periodicsync', (event) => {
  console.log('Service Worker: Periodic sync triggered', event.tag);
  
  if (event.tag === 'daily-reminder') {
    event.waitUntil(sendDailyReminder());
  }
});

// Send daily reminder notification
async function sendDailyReminder() {
  try {
    // Check if day is ended (this would need access to IndexedDB/localStorage)
    // For now, we'll send a generic reminder
    
    await self.registration.showNotification('Block Flow', {
      body: 'تذكير: تفقد بيانات اليوم',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      tag: 'daily-reminder',
      requireInteraction: false,
      actions: [
        {
          action: 'open-app',
          title: 'فتح التطبيق'
        }
      ]
    });
    
    console.log('Service Worker: Daily reminder sent');
  } catch (error) {
    console.error('Service Worker: Failed to send daily reminder', error);
  }
}

// Handle app updates
self.addEventListener('appinstalled', (event) => {
  console.log('Service Worker: App installed');
  
  // Send analytics or perform post-install actions
  self.registration.showNotification('Block Flow', {
    body: 'شكراً لتثبيت التطبيق! يمكنك الآن استخدامه دون اتصال بالإنترنت',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    tag: 'installed',
    requireInteraction: false
  });
});

// Error handling
self.addEventListener('error', (event) => {
  console.error('Service Worker: Error occurred', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('Service Worker: Unhandled promise rejection', event.reason);
});

console.log('Service Worker: Loaded successfully');