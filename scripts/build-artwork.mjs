/**
 * Generate responsive derivatives of the approved Sirocco campaign artwork
 * (1536 × 1024, three equal vertical panels) with sharp.
 *
 * Outputs:
 *   public/assets/artwork/
 *     frame-{dune,portrait,silk}-{w}.{avif,webp}   single panels (512 × 1024)
 *     triptych-{w}.{avif,webp}                    full three-panel artwork (3:2)
 *   public/
 *     og-image.jpg                                 1280 × 640 social card
 *     favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png
 *   src/generated/artwork.json                     dimensions used by components
 *
 * The campaign artwork is a generated concept (see HANDOFF.md) and is licensed
 * under the repository's MIT LICENSE. It must never be presented as a product
 * screenshot or customer work.
 */
import { mkdir, stat, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'src', 'assets', 'artwork', 'sirocco.png');
const brandDir = path.join(root, 'src', 'assets', 'brand');
const publicDir = path.join(root, 'public');
const artworkDir = path.join(publicDir, 'assets', 'artwork');
const manifestPath = path.join(root, 'src', 'generated', 'artwork.json');

const PANEL_NAMES = ['dune', 'portrait', 'silk'];
const PANEL_WIDTH = 512;
const PANEL_HEIGHT = 1024;
const PANEL_WIDTHS = [160, 256, 384, 512];
const TRIPTYCH_WIDTHS = [480, 640, 960, 1280, 1536];

await rm(artworkDir, { recursive: true, force: true });
await mkdir(artworkDir, { recursive: true });
await mkdir(publicDir, { recursive: true });

const metadata = await sharp(source).metadata();
if (metadata.width !== 1536 || metadata.height !== 1024) {
  throw new Error(`Expected the Sirocco master to be 1536 × 1024, got ${metadata.width} × ${metadata.height}`);
}

const written = [];

async function emit(pipeline, baseName, width, height, quality) {
  for (const [format, options] of [
    ['avif', { quality: Math.max(30, quality - 14), effort: 4 }],
    ['webp', { quality }],
  ]) {
    const file = path.join(artworkDir, `${baseName}-${width}.${format}`);
    await pipeline.clone().resize(width, height, { fit: 'cover' }).toFormat(format, options).toFile(file);
    written.push(file);
  }
}

/** @type {Record<string, { widths: number[], width: number, height: number }>} */
const manifest = {};

// Single panels: crop one third, never stretch past the 512 × 1024 source.
for (let index = 0; index < PANEL_NAMES.length; index += 1) {
  const panel = sharp(source).extract({ left: index * PANEL_WIDTH, top: 0, width: PANEL_WIDTH, height: PANEL_HEIGHT });
  for (const width of PANEL_WIDTHS) {
    const height = Math.round((width * PANEL_HEIGHT) / PANEL_WIDTH);
    await emit(panel, `frame-${PANEL_NAMES[index]}`, width, height, 58);
  }
  manifest[`frame-${PANEL_NAMES[index]}`] = {
    widths: PANEL_WIDTHS,
    width: PANEL_WIDTH,
    height: PANEL_HEIGHT,
  };
}

// Full triptych: 3:2 artwork used for the hero gallery and the wide preview.
for (const width of TRIPTYCH_WIDTHS) {
  const height = Math.round((width * 1024) / 1536);
  await emit(sharp(source), 'triptych', width, height, 60);
}
manifest.triptych = { widths: TRIPTYCH_WIDTHS, width: 1536, height: 1024 };

// Social sharing card (Open Graph / Twitter), 1280 × 640 from the approved brand application.
const ogSource = path.join(brandDir, 'social.png');
const ogOutput = path.join(publicDir, 'og-image.jpg');
await sharp(ogSource).resize(1280, 640, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true }).toFile(ogOutput);
written.push(ogOutput);

// Browser tab icons: native small optical cuts from the brand identity kit.
await sharp(path.join(brandDir, 'icon-16.png')).png().toFile(path.join(publicDir, 'favicon-16x16.png'));
await sharp(path.join(brandDir, 'icon-32.png')).png().toFile(path.join(publicDir, 'favicon-32x32.png'));
await sharp(path.join(brandDir, 'icon-1024.png')).resize(180, 180).png().toFile(path.join(publicDir, 'apple-touch-icon.png'));

await mkdir(path.dirname(manifestPath), { recursive: true });
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

let total = 0;
for (const file of written) total += (await stat(file)).size;
console.log(`[artwork] wrote ${written.length} image files plus icons, ${(total / 1024 / 1024).toFixed(2)} MB`);
