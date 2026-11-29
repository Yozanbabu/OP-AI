/* Registers /sw.js once the page has loaded. Production builds only, so a caching
   service worker can never serve stale files while you are running `npm run dev`. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD) return;
  if ('serviceWorker' in navigator && window.location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}
