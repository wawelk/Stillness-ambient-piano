const CACHE_NAME = 'stillness-ambient-piano-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/styles/main.css',
  './src/main.js',
  './src/music/notes.js',
  './src/music/chords.js',
  './src/music/voiceLeading.js',
  './src/music/progressions.js',
  './src/music/matcher.js',
  './src/music/routine.js',
  './src/audio/reverb.js',
  './src/audio/feltPiano.js',
  './src/audio/player.js',
  './src/midi/midiManager.js',
  './src/store/persistence.js',
  './src/components/pianoKeyboard.js',
  './src/components/audioControls.js',
  './src/components/dailyDashboard.js',
  './src/components/sessionRunner.js',
  './src/components/explorerView.js',
  './src/components/progressView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
