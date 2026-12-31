/**
 * Write small static files into `public/` that are not part of the HTML build:
 *   robots.txt, sitemap.xml and public copies of the approved brand assets
 *   (logos, icon, licenses).
 *
 * `SITE_URL` and `SITE_BASE` mirror astro.config.mjs so canonical URLs match.
 */
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

const SITE_URL = (process.env.SITE_URL ?? 'https://berryuiki.github.io').replace(/\/+$/, '');
const baseRaw = (process.env.SITE_BASE ?? '/Cuevell-Website').replace(/\/+$/, '');
const SITE_BASE = baseRaw === '' || baseRaw === '/' ? '' : baseRaw.startsWith('/') ? baseRaw : `/${baseRaw}`;
const origin = `${SITE_URL}${SITE_BASE}`;

await mkdir(path.join(publicDir, 'assets'), { recursive: true });
await mkdir(path.join(publicDir, 'licenses'), { recursive: true });

await writeFile(path.join(publicDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, 'utf8');
await writeFile(
  path.join(publicDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${origin}/</loc>\n  </url>\n</urlset>\n`,
  'utf8',
);

const brand = path.join(root, 'src', 'assets', 'brand');
const fonts = path.join(root, 'src', 'assets', 'fonts');
const copies = [
  [path.join(brand, 'logo-primary.svg'), path.join(publicDir, 'assets', 'logo-primary.svg')],
  [path.join(brand, 'logo-reverse.svg'), path.join(publicDir, 'assets', 'logo-reverse.svg')],
  [path.join(brand, 'icon.svg'), path.join(publicDir, 'assets', 'icon.svg')],
  [path.join(root, 'src', 'assets', 'LICENSE'), path.join(publicDir, 'licenses', 'LICENSE')],
  [path.join(fonts, 'geist-OFL.txt'), path.join(publicDir, 'licenses', 'geist-OFL.txt')],
  [path.join(fonts, 'geistmono-OFL.txt'), path.join(publicDir, 'licenses', 'geistmono-OFL.txt')],
  [path.join(fonts, 'manrope-OFL.txt'), path.join(publicDir, 'licenses', 'manrope-OFL.txt')],
];
for (const [from, to] of copies) await copyFile(from, to);

console.log(`[static] robots.txt, sitemap.xml (${origin}/) and ${copies.length} public copies written`);
