/**
 * Client-safe site base helpers. `import.meta.env.BASE_URL` is injected by
 * Vite/Astro at build time and always ends with a slash (`/` or `/sub/`).
 */
const rawBase = import.meta.env.BASE_URL ?? '/';

/** Base path without trailing slash, e.g. `/Cuevell-Website` or `` at the origin root. */
export const SITE_BASE = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');

export function asset(path: string): string {
  return `${SITE_BASE}/${path.replace(/^\/+/, '')}`;
}
