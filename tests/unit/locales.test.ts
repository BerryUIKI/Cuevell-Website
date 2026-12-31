import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_CODES } from '../../src/content/locales/types.ts';
import { getCopy, resolveLocale } from '../../src/content/locales/index.ts';
import { buildDownloadView, releaseMeta } from '../../src/lib/release-view.ts';
import type { ReleaseState } from '../../src/lib/release-view.ts';

const verified: ReleaseState = {
  state: 'verified',
  release: {
    tag: 'v0.1.2',
    brand: 'legacy',
    packageName: 'Berry AI Studio',
    publishedAt: '2026-11-28T21:09:43Z',
    pageUrl: 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.1.2',
    artifact: { name: 'Berry-AI-Studio-v0.1.2-windows-x64.zip', size: 236991545, downloadUrl: 'https://github.com/BerryUIKI/Cuevell/releases/download/v0.1.2/Berry-AI-Studio-v0.1.2-windows-x64.zip' },
  },
  releasesUrl: 'https://github.com/BerryUIKI/Cuevell/releases',
  source: 'fixture',
  checkedAt: '2026-12-31T00:00:00.000Z',
};

test('every locale exposes the same copy structure', () => {
  const reference = getCopy(LOCALE_CODES[0]);
  const keys = Object.keys(reference).sort();
  for (const locale of LOCALE_CODES) {
    const copy = getCopy(locale);
    assert.deepEqual(Object.keys(copy).sort(), keys, locale);
    assert.equal(copy.title.length, 2);
    assert.equal(copy.modes.length, 3);
    assert.equal(copy.frames.length, 3);
    assert.equal(copy.brief.length, 3);
    assert.equal(copy.terms.length, 3);
    assert.equal(copy.pricingTitle.length, 2);
    assert.ok(copy.metaTitle.includes('Cuevell'), locale);
  }
});

test('resolveLocale maps browser tags to supported locales', () => {
  assert.equal(resolveLocale('zh-CN'), 'zh-Hans');
  assert.equal(resolveLocale('zh-TW'), 'zh-Hant');
  assert.equal(resolveLocale('ja-JP'), 'ja');
  assert.equal(resolveLocale('en-GB'), 'en');
  assert.equal(resolveLocale('fr-FR'), null);
  assert.equal(resolveLocale(null), null);
});

test('a legacy Berry AI Studio package is labelled as legacy in every locale', () => {
  const current: ReleaseState = {
    ...verified,
    release: {
      ...verified.release,
      tag: 'v0.3.0',
      brand: 'cuevell',
      packageName: 'Cuevell',
      pageUrl: 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.3.0',
      artifact: { ...verified.release.artifact, name: 'Cuevell-v0.3.0-windows-x64.zip' },
    },
  };
  for (const locale of LOCALE_CODES) {
    const copy = getCopy(locale);
    const legacy = buildDownloadView(copy, verified);
    assert.equal(legacy.kind, 'verified', locale);
    assert.equal(legacy.brand, 'legacy', locale);
    assert.equal(legacy.badge, copy.release.legacyBadge, locale);
    assert.notEqual(legacy.badge, copy.release.verifiedBadge, `${locale} legacy badge`);
    assert.match(legacy.text, /v0\.1\.2/, locale);
    assert.match(legacy.text, /Berry AI Studio/, locale);
    assert.match(legacy.linkText, /Berry AI Studio v0\.1\.2/, locale);
    assert.equal(legacy.href, 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.1.2');

    const fresh = buildDownloadView(copy, current);
    assert.equal(fresh.brand, 'cuevell', locale);
    assert.equal(fresh.badge, copy.release.verifiedBadge, locale);
    assert.equal(fresh.text, copy.release.verifiedText.split('{name}').join('Cuevell').split('{version}').join('v0.3.0'), locale);
    assert.equal(fresh.linkText, copy.release.linkTemplate.split('{version}').join('v0.3.0'), locale);
  }
  // Legacy copy never claims the package is the upcoming Cuevell Desktop.
  assert.match(buildDownloadView(getCopy('en'), verified).text, /not the upcoming Cuevell Desktop/);
  assert.equal(releaseMeta(verified), 'Berry-AI-Studio-v0.1.2-windows-x64.zip · 226 MB');
});

test('missing and unavailable states never point at an artifact URL', () => {
  const states: ReleaseState[] = [
    { state: 'missing', reason: 'no-stable-release', releasesUrl: 'https://github.com/BerryUIKI/Cuevell/releases', source: 'test', checkedAt: 'x' },
    { state: 'missing', reason: 'no-windows-artifact', latest: { tag: 'v0.2.0', pageUrl: 'https://github.com/BerryUIKI/Cuevell/releases/tag/v0.2.0' }, releasesUrl: 'https://github.com/BerryUIKI/Cuevell/releases', source: 'test', checkedAt: 'x' },
    { state: 'unavailable', reason: 'forced-unavailable', releasesUrl: 'https://github.com/BerryUIKI/Cuevell/releases', source: 'test', checkedAt: 'x' },
  ];
  for (const state of states) {
    for (const locale of LOCALE_CODES) {
      const view = buildDownloadView(getCopy(locale), state);
      assert.notEqual(view.kind, 'verified');
      assert.ok(view.href.startsWith('https://github.com/BerryUIKI/Cuevell/releases'), `${locale} ${state.state}`);
      assert.equal(view.href.includes('/releases/download/'), false);
      assert.equal(releaseMeta(state), null);
    }
  }
});

test('no download link is ever built from a non-github host', () => {
  for (const locale of LOCALE_CODES) {
    const view = buildDownloadView(getCopy(locale), verified);
    assert.ok(view.href.startsWith('https://github.com/BerryUIKI/Cuevell/releases/'));
  }
});
