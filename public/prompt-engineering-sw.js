const BUILD = '__PE_BUILD__';
const CACHE_NAME = 'pe-pwa-' + BUILD;
const PAGE = '/prompt-engineering';

async function install() {
  const response = await fetch(PAGE + '?build=' + BUILD, { cache: 'no-store' });
  if (!response.ok) throw new Error('Prompt page unavailable');
  const html = await response.clone().text();
  if (!html.includes('data-pe-build="' + BUILD + '"')) throw new Error('Deployment in progress');
  const assets = new Set([
    PAGE + '/manifest.webmanifest', PAGE + '/icon-192.png', PAGE + '/icon-512.png',
  ]);
  for (const [, path] of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
    assets.add(path.replaceAll('&amp;', '&'));
  }
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll([...assets].map(path => new Request(path, { cache: 'reload' })));
  await cache.put(PAGE, response);
  await self.skipWaiting();
}

self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith('pe-pwa-') && key !== CACHE_NAME)
    .map(key => caches.delete(key)));
})()));

self.addEventListener('message', event => {
  if (event.data === 'PE_VERSION') event.source?.postMessage({ type: 'PE_VERSION', build: BUILD });
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const page = request.mode === 'navigate' && [PAGE, PAGE + '/'].includes(url.pathname);
  if (!page && !url.pathname.startsWith('/_next/static/') && !url.pathname.startsWith(PAGE + '/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(page ? PAGE : request);
    if (cached) return cached;
    const response = await fetch(request);
    if (!page && response.ok && url.pathname.startsWith('/_next/static/')) {
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  })());
});
