/**
 * Release-data hygiene tests: the committed snapshot and the live GitHub
 * payload share one shape so either source resolves to the same verified state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateReleases } from '../../scripts/release-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const snapshot = JSON.parse(readFileSync(path.join(here, '..', '..', 'data', 'releases-snapshot.json'), 'utf8'));

test('committed snapshot resolves to the legacy v0.1.2 release page', () => {
  const state = evaluateReleases(snapshot);
  assert.equal(state.state, 'verified');
  assert.equal(state.release.tag, 'v0.1.2');
  assert.equal(state.release.brand, 'legacy');
  assert.equal(state.release.pageUrl, 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.1.2');
  assert.equal(state.release.artifact.name, 'Berry-AI-Studio-v0.1.2-windows-x64.zip');
});

test('the legacy v0.1.2 release is never described as the current Cuevell package', () => {
  const state = evaluateReleases(snapshot);
  assert.equal(state.state, 'verified');
  // The page links to the release page, not to a direct artifact download.
  assert.equal(state.release.pageUrl.includes('/releases/download/'), false);
  assert.equal(state.release.packageName, 'Berry AI Studio');
});
