// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Static-first configuration. The built output in dist/ is plain HTML, CSS,
 * JavaScript and optimised images that any static host can serve.
 *
 * Environment:
 *   SITE_URL   Origin of the production site (default: GitHub Pages origin).
 *   SITE_BASE  Sub-path the site is mounted at (default: /Cuevell-Website).
 *              Set to "/" when the site is served from the domain root.
 */
const site = (process.env.SITE_URL ?? 'https://berryuiki.github.io').replace(/\/+$/, '');
const base = (process.env.SITE_BASE ?? '/Cuevell-Website').replace(/\/+$/, '') || '/';

export default defineConfig({
  output: 'static',
  site,
  base,
  trailingSlash: 'ignore',
  build: {
    assets: '_astro',
    inlineStylesheets: 'auto',
  },
  devToolbar: { enabled: false },
});
