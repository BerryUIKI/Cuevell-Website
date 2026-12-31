/**
 * Subset the approved brand fonts to the characters the static site needs and
 * emit WOFF2 files under `src/assets/fonts/generated/`.
 *
 * Masters: Geist, Geist Mono and Manrope (variable, SIL Open Font License 1.1).
 * Their license notices live beside the masters in `src/assets/fonts/`.
 *
 * The character set is the union of every locale resource plus ASCII, common
 * CJK punctuation and the UI glyphs (arrows, middot, multiplication sign).
 * CJK text falls back to the system CJK fonts declared in tokens.css.
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontDir = path.join(root, 'src', 'assets', 'fonts');
const outputDir = path.join(fontDir, 'generated');
const localeDir = path.join(root, 'src', 'content', 'locales');

const UI_GLYPHS = '↗↘↓←→×·—–’“”‘…•';
const ASCII = Array.from({ length: 0x7e - 0x20 + 1 }, (_, index) => String.fromCharCode(0x20 + index)).join('');

async function collectCharacters() {
  const chars = new Set([...ASCII, ...UI_GLYPHS]);
  const files = (await readdir(localeDir)).filter((name) => name.endsWith('.ts'));
  for (const file of files) {
    const source = await readFile(path.join(localeDir, file), 'utf8');
    for (const char of source) {
      if (char.codePointAt(0) >= 0x20) chars.add(char);
    }
  }
  return [...chars].sort().join('');
}

async function subset(name, text) {
  const input = await readFile(path.join(fontDir, `${name}.ttf`));
  const output = await subsetFont(input, text, { targetFormat: 'woff2' });
  const destination = path.join(outputDir, `${name}.woff2`);
  await writeFile(destination, output);
  return output.length;
}

const text = await collectCharacters();
await mkdir(outputDir, { recursive: true });
const results = await Promise.all(['geist', 'geistmono', 'manrope'].map(async (name) => [name, await subset(name, text)]));

console.log(`[fonts] ${[...text].length} characters`);
for (const [name, size] of results) {
  console.log(`[fonts] ${name}.woff2 ${(Number(size) / 1024).toFixed(1)} kB`);
}
