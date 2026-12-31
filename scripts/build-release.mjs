/**
 * Resolve the Windows release state at build time and write
 * `src/generated/release.json`.
 *
 * Sources (CUEVELL_RELEASES_SOURCE):
 *   github (default)  Fetch the live GitHub Releases API. If the network or API
 *                     fails, fall back to the committed snapshot.
 *   snapshot          Use `data/releases-snapshot.json` only (no network).
 *   unavailable       Force the unavailable state (used by tests to prove the
 *                     fallback UI).
 *   <file path>       Read a fixture payload from disk (used by tests).
 *
 * The script never fails the build: every problem resolves to an honest
 * `unavailable` or `missing` state that the page renders as release status.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEASES_API_URL, evaluateReleases, unavailableState } from './release-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'src', 'generated', 'release.json');
const snapshotPath = path.join(root, 'data', 'releases-snapshot.json');
const source = (process.env.CUEVELL_RELEASES_SOURCE ?? 'github').trim() || 'github';
const timeoutMs = Number(process.env.CUEVELL_RELEASES_TIMEOUT_MS ?? 8000);

/** @param {string} file */
async function readJson(file) {
  const raw = await readFile(file, 'utf8');
  return JSON.parse(raw);
}

/** @returns {Promise<unknown>} */
async function fetchGithubReleases() {
  const response = await fetch(RELEASES_API_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'cuevell-website-build',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`GitHub Releases API responded with HTTP ${response.status}`);
  }
  return response.json();
}

/** @returns {Promise<{state: object, source: string}>} */
async function resolveState() {
  if (source === 'unavailable') {
    return { state: unavailableState('forced-unavailable', 'Release status was forced unavailable for this build.'), source: 'unavailable' };
  }

  if (source === 'snapshot') {
    try {
      return { state: evaluateReleases(await readJson(snapshotPath)), source: 'snapshot' };
    } catch (error) {
      return { state: unavailableState('invalid-snapshot', String(error)), source: 'snapshot' };
    }
  }

  if (source !== 'github') {
    try {
      return { state: evaluateReleases(await readJson(path.resolve(root, source))), source: `file:${source}` };
    } catch (error) {
      return { state: unavailableState('invalid-source', String(error)), source: `file:${source}` };
    }
  }

  try {
    return { state: evaluateReleases(await fetchGithubReleases()), source: 'github' };
  } catch (error) {
    console.warn(`[release] Live GitHub lookup failed (${error instanceof Error ? error.message : String(error)}). Falling back to the committed snapshot.`);
    try {
      return { state: evaluateReleases(await readJson(snapshotPath)), source: 'snapshot-fallback' };
    } catch (snapshotError) {
      return { state: unavailableState('fetch-failed', String(snapshotError)), source: 'github' };
    }
  }
}

const { state, source: usedSource } = await resolveState();
const output = { ...state, source: usedSource, checkedAt: new Date().toISOString() };

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

const label = state.state === 'verified' ? `verified ${state.release.tag} (${state.release.artifact.name})` : `${state.state}${state.reason ? `: ${state.reason}` : ''}`;
console.log(`[release] ${label} via ${usedSource}`);

// Allow `node scripts/build-release.mjs --print` for quick inspection.
if (process.argv.includes('--print')) {
  console.log(JSON.stringify(output, null, 2));
}
