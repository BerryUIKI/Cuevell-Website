import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PRODUCT_REPO,
  RELEASES_URL,
  evaluateReleases,
  parseSemver,
  parseWindowsArtifact,
  releasePageUrl,
} from '../../scripts/release-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(path.join(here, '..', 'fixtures', 'releases-verified.json'), 'utf8'));

function release(overrides = {}) {
  return {
    tag_name: 'v0.1.2',
    html_url: `https://github.com/${PRODUCT_REPO}/releases/tag/v0.1.2`,
    draft: false,
    prerelease: false,
    published_at: '2026-11-28T21:09:43Z',
    assets: [
      {
        name: 'Berry-AI-Studio-v0.1.2-windows-x64.zip',
        state: 'uploaded',
        size: 236991545,
        browser_download_url: `https://github.com/${PRODUCT_REPO}/releases/download/v0.1.2/Berry-AI-Studio-v0.1.2-windows-x64.zip`,
      },
    ],
    ...overrides,
  };
}

test('parseSemver accepts stable tags and rejects prereleases', () => {
  assert.deepEqual(parseSemver('v0.1.2'), [0, 1, 2]);
  assert.deepEqual(parseSemver('1.10.0'), [1, 10, 0]);
  assert.equal(parseSemver('v1.0.0-rc.1'), null);
  assert.equal(parseSemver('latest'), null);
  assert.equal(parseSemver(42), null);
});

test('parseWindowsArtifact accepts current and legacy Cuevell packages only', () => {
  assert.deepEqual(parseWindowsArtifact('Cuevell-v1.0.0-windows-x64.zip'), {
    brand: 'cuevell',
    packageName: 'Cuevell',
    version: 'v1.0.0',
    versionRaw: '1.0.0',
  });
  assert.equal(parseWindowsArtifact('Berry-AI-Studio-v0.1.2-windows-x64.zip')?.brand, 'legacy');
  assert.equal(parseWindowsArtifact('Cuevell-v1.0.0-windows-x64.zip.sha256'), null);
  assert.equal(parseWindowsArtifact('Cuevell-v1.0.0-macos-arm64.zip'), null);
  assert.equal(parseWindowsArtifact('source.zip'), null);
});

test('verified fixture resolves to the legacy v0.1.2 release page', () => {
  const state = evaluateReleases(fixture);
  assert.equal(state.state, 'verified');
  assert.equal(state.release.tag, 'v0.1.2');
  assert.equal(state.release.brand, 'legacy');
  assert.equal(state.release.artifact.name, 'Berry-AI-Studio-v0.1.2-windows-x64.zip');
  assert.equal(state.release.pageUrl, 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.1.2');
});

test('picks the highest stable release and ignores drafts and prereleases', () => {
  const state = evaluateReleases([
    release({ tag_name: 'v0.1.2', html_url: `${releasePageUrl(PRODUCT_REPO, 'v0.1.2')}` }),
    release({ tag_name: 'v0.3.0', prerelease: true, html_url: `${releasePageUrl(PRODUCT_REPO, 'v0.3.0')}` }),
    release({ tag_name: 'v0.4.0', draft: true, html_url: `${releasePageUrl(PRODUCT_REPO, 'v0.4.0')}` }),
  ]);
  assert.equal(state.state, 'verified');
  assert.equal(state.release.tag, 'v0.1.2');
});

test('missing stable release yields the honest missing state', () => {
  assert.deepEqual(evaluateReleases([]), {
    state: 'missing',
    reason: 'no-stable-release',
    releasesUrl: RELEASES_URL,
  });
  assert.equal(evaluateReleases([release({ tag_name: 'v1.0.0-rc.1', prerelease: true })]).reason, 'no-stable-release');
});

test('a release without a matching Windows artifact yields missing with the release page', () => {
  const state = evaluateReleases([
    release({
      assets: [{ name: 'Cuevell-v0.1.2-linux-x64.tar.gz', state: 'uploaded', browser_download_url: `https://github.com/${PRODUCT_REPO}/releases/download/v0.1.2/Cuevell-v0.1.2-linux-x64.tar.gz` }],
    }),
  ]);
  assert.equal(state.state, 'missing');
  assert.equal(state.reason, 'no-windows-artifact');
  assert.equal(state.latest.tag, 'v0.1.2');
  assert.equal(state.latest.pageUrl, 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.1.2');
});

test('artifacts with mismatched versions or foreign URLs never verify', () => {
  const mismatch = evaluateReleases([
    release({
      assets: [{ name: 'Cuevell-v9.9.9-windows-x64.zip', state: 'uploaded', browser_download_url: `https://github.com/${PRODUCT_REPO}/releases/download/v0.1.2/Cuevell-v9.9.9-windows-x64.zip` }],
    }),
  ]);
  assert.equal(mismatch.state, 'missing');

  const foreign = evaluateReleases([
    release({
      assets: [{ name: 'Berry-AI-Studio-v0.1.2-windows-x64.zip', state: 'uploaded', browser_download_url: 'https://example.com/Berry-AI-Studio-v0.1.2-windows-x64.zip' }],
    }),
  ]);
  assert.equal(foreign.state, 'missing');

  const notUploaded = evaluateReleases([
    release({
      assets: [{ name: 'Berry-AI-Studio-v0.1.2-windows-x64.zip', state: 'starter', browser_download_url: `https://github.com/${PRODUCT_REPO}/releases/download/v0.1.2/Berry-AI-Studio-v0.1.2-windows-x64.zip` }],
    }),
  ]);
  assert.equal(notUploaded.state, 'missing');
});

test('malformed responses resolve to unavailable, never a download link', () => {
  const state = evaluateReleases({ message: 'API rate limit exceeded' });
  assert.equal(state.state, 'unavailable');
  assert.equal(state.link === undefined, true);
  assert.equal(state.releasesUrl, RELEASES_URL);
});
