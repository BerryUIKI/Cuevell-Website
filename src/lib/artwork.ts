/**
 * Read the artwork manifest written by `scripts/build-artwork.mjs` so components
 * can emit responsive `<picture>` sources without hard-coding sizes.
 */
import manifestData from '../generated/artwork.json';
import { SITE_BASE } from './release.ts';

interface ArtworkEntry {
  widths: number[];
  width: number;
  height: number;
}

const manifest = manifestData as Record<string, ArtworkEntry>;

export type PanelName = 'dune' | 'portrait' | 'silk';
export const PANEL_NAMES: PanelName[] = ['dune', 'portrait', 'silk'];

export interface PictureSources {
  avifSrcset: string;
  webpSrcset: string;
  fallback: string;
  width: number;
  height: number;
}

function url(baseName: string, width: number, format: 'avif' | 'webp'): string {
  return `${SITE_BASE}/assets/artwork/${baseName}-${width}.${format}`;
}

function build(baseName: string): PictureSources {
  const entry = manifest[baseName];
  if (!entry) throw new Error(`Missing artwork manifest entry for ${baseName}. Run npm run prepare:data first.`);
  const widths = [...entry.widths].sort((a, b) => a - b);
  const largest = widths[widths.length - 1] ?? entry.width;
  return {
    avifSrcset: widths.map((width) => `${url(baseName, width, 'avif')} ${width}w`).join(', '),
    webpSrcset: widths.map((width) => `${url(baseName, width, 'webp')} ${width}w`).join(', '),
    fallback: url(baseName, largest, 'webp'),
    width: entry.width,
    height: entry.height,
  };
}

const cache = new Map<string, PictureSources>();

function cached(baseName: string): PictureSources {
  const existing = cache.get(baseName);
  if (existing) return existing;
  const built = build(baseName);
  cache.set(baseName, built);
  return built;
}

export function panelSources(name: PanelName): PictureSources {
  return cached(`frame-${name}`);
}

export function triptychSources(): PictureSources {
  return cached('triptych');
}
