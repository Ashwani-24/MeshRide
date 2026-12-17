import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build-time precache list. No API responses or external map tiles are cached.
function offlineShell() {
    return {
        name: 'meshride-offline-shell',
        apply: 'build',
        generateBundle(_options, bundle) {
            const assets = Object.keys(bundle).filter(name => /\.(js|css|html|svg|png|webp|woff2)$/.test(name));
            const files = [...new Set(['/index.html', '/manifest.webmanifest', '/meshride-icon.svg', '/icon-192.png', '/icon-512.png', ...assets.map(name => `/${name}`)])];
            const version = assets.join('|');
            let hash = 0;
            for (const char of version) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
            const source = `const CACHE = ${JSON.stringify(`meshride-shell-${hash}`)};
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('meshride-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/socket.io/')) return;
    if (event.request.mode === 'navigate') {
        event.respondWith(fetch(event.request).catch(() => caches.open(CACHE).then(cache => cache.match('/index.html'))));
    } else if (FILES.includes(url.pathname)) {
        event.respondWith(caches.open(CACHE).then(cache => cache.match(url.pathname)).then(hit => hit || fetch(event.request)));
    }
});`;
            this.emitFile({ type: 'asset', fileName: 'sw.js', source });
        }
    };
}

export default defineConfig({ plugins: [react(), offlineShell()] });
