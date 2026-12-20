import { createHash } from 'node:crypto'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import aiHandler from './api/ai.js'

/** Runs the AI function (api/ai.js) during `npm run dev` and `npm run preview`. */
function localAi(env) {
  const use = (server) => {
    server.middlewares.use('/api/ai', (req, res) => aiHandler(req, res, env))
  }
  return { name: 'booknook-local-ai', configureServer: use, configurePreviewServer: use }
}

/**
 * Writes /sw.js, which saves the app itself on the device so BookNook opens
 * without a connection. Books aren't involved; they're in IndexedDB already.
 * A new version is picked up the next time the app is opened fresh.
 */
function offlineApp() {
  return {
    name: 'booknook-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle)
        .filter((f) => /\.(js|css|png|svg|webp|woff2)$/.test(f))
        // The other alphabets' fonts load on demand when they're needed.
        .filter((f) => !f.endsWith('.woff2') || /-latin-(?!ext)/.test(f))
        .map((f) => `/${f}`)
        .sort()
      const page = bundle['index.html']?.source || ''
      const version = createHash('sha256').update(files.join() + page).digest('hex').slice(0, 12)
      const precache = ['/', ...files, '/site.webmanifest', '/favicon.svg', '/favicon-192.png', '/apple-touch-icon.png']
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'booknook-${version}';
const FILES = ${JSON.stringify(precache)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('booknook-') && k !== CACHE).map((k) => caches.delete(k))))
));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/')));
  } else if (FILES.includes(url.pathname)) {
    e.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(e.request)));
  }
});
`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), localAi(loadEnv(mode, process.cwd(), 'AI_')), offlineApp()],
}))
