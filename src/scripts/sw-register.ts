/**
 * Register the generated service worker for offline fallback.
 * Only runs in production builds; skipped when service workers are unsupported.
 */
import { asset } from '../lib/base.ts';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(asset('sw.js')).catch(() => {
      /* Offline enhancement only; the site works without it. */
    });
  });
}
