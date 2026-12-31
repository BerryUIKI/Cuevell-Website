import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateReleases } from '../../scripts/release-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => JSON.parse(readFileSync(path.join(here, '..', 'fixtures', name), 'utf8'));

test('prerelease-only history resolves to no stable release', () => {
  const state = evaluateReleases(fixture('releases-missing.json'));
  assert.deepEqual(state, {
    state: 'missing',
    reason: 'no-stable-release',
    releasesUrl: 'https://github.com/BerryUIKI/Cuevell/releases',
  });
});

test('stable release with only a source archive is missing a Windows artifact', () => {
  const state = evaluateReleases(fixture('releases-no-windows-artifact.json'));
  assert.equal(state.state, 'missing');
  assert.equal(state.reason, 'no-windows-artifact');
  assert.equal(state.latest.tag, 'v0.2.0');
  assert.equal(state.latest.pageUrl, 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.2.0');
});

test('a Cuevell-branded Windows package verifies like the legacy one', () => {
  const state = evaluateReleases(fixture('releases-cuevell-brand.json'));
  assert.equal(state.state, 'verified');
  assert.equal(state.release.tag, 'v0.3.0');
  assert.equal(state.release.brand, 'cuevell');
  assert.equal(state.release.packageName, 'Cuevell');
  assert.equal(state.release.artifact.name, 'Cuevell-v0.3.0-windows-x64.zip');
});

test('a newer stable release wins over an older verified one', () => {
  const legacy = fixture('releases-verified.json')[0];
  const newer = fixture('releases-cuevell-brand.json')[0];
  const state = evaluateReleases([legacy, newer]);
  assert.equal(state.state, 'verified');
  assert.equal(state.release.tag, 'v0.3.0');
  assert.equal(state.release.brand, 'cuevell');
});
