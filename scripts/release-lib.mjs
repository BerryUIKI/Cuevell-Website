/**
 * Pure release-verification logic for the public Cuevell website.
 *
 * The download section may only link to a release when the build verified that:
 *   1. the release is the latest stable (not draft, not prerelease) Cuevell
 *      product release,
 *   2. it carries an uploaded Windows x64 package whose file name matches the
 *      release version, and
 *   3. the artifact and release page live under the product repository on
 *      github.com.
 *
 * Source archives, drafts, prereleases, brand-identity releases and unexpected
 * artifact names never qualify. When nothing verifies, callers receive an
 * honest `missing` or `unavailable` state instead of a download action.
 */

export const PRODUCT_REPO = 'BerryUIKI/Cuevell';
export const RELEASES_URL = `https://github.com/${PRODUCT_REPO}/releases`;
export const RELEASES_API_URL = `https://api.github.com/repos/${PRODUCT_REPO}/releases?per_page=30`;

const SEMVER_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)$/;

/**
 * Accepted Windows x64 package names, e.g.
 *   Cuevell-v1.0.0-windows-x64.zip
 *   Berry-AI-Studio-v0.1.2-windows-x64.zip   (legacy product name)
 */
const WINDOWS_ARTIFACT_PATTERNS = [
  { brand: 'cuevell', pattern: /^Cuevell-v?(\d+\.\d+\.\d+)-windows-x64\.(zip|exe|msi)$/i },
  { brand: 'legacy', pattern: /^Berry-AI-Studio-v?(\d+\.\d+\.\d+)-windows-x64\.zip$/i },
];

/**
 * Parse a stable release tag such as `v0.1.2`. Pre-release tags (`v1.0.0-rc.1`)
 * return null and are never offered as the latest stable release.
 * @param {unknown} tag
 * @returns {number[] | null}
 */
export function parseSemver(tag) {
  if (typeof tag !== 'string') return null;
  const match = SEMVER_PATTERN.exec(tag.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/**
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number}
 */
export function compareSemver(a, b) {
  for (let index = 0; index < 3; index += 1) {
    const left = a[index] ?? 0;
    const right = b[index] ?? 0;
    if (left !== right) return left - right;
  }
  return 0;
}

/**
 * Parse an expected Windows x64 package name.
 * @param {unknown} name
 * @returns {{ brand: 'cuevell' | 'legacy', packageName: string, version: string, versionRaw: string } | null}
 */
export function parseWindowsArtifact(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  for (const { brand, pattern } of WINDOWS_ARTIFACT_PATTERNS) {
    const match = pattern.exec(trimmed);
    if (!match) continue;
    const versionRaw = match[1] ?? '';
    const packageName = brand === 'cuevell' ? 'Cuevell' : 'Berry AI Studio';
    return { brand, packageName, version: `v${versionRaw}`, versionRaw };
  }
  return null;
}

/**
 * @param {string} repo
 * @param {string} tag
 * @returns {string}
 */
export function releasePageUrl(repo, tag) {
  return `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`;
}

/**
 * @param {unknown} url
 * @param {string} repo
 * @param {string} prefix Path prefix below the repository, e.g. `/releases/tag/`.
 * @returns {boolean}
 */
export function isProductGithubUrl(url, repo, prefix) {
  if (typeof url !== 'string' || url.length === 0) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') return false;
  return parsed.pathname.startsWith(`/${repo}${prefix}`);
}

/**
 * @param {unknown[]} assets
 * @param {string} repo
 * @param {string} tag
 * @param {string} versionRaw
 */
function findWindowsArtifact(assets, repo, tag, versionRaw) {
  for (const asset of assets) {
    if (!asset || typeof asset !== 'object') continue;
    const candidate = /** @type {{ name?: unknown, state?: unknown, browser_download_url?: unknown, size?: unknown }} */ (asset);
    if (candidate.state !== 'uploaded') continue;
    const parsed = parseWindowsArtifact(candidate.name);
    if (!parsed || parsed.versionRaw !== versionRaw) continue;
    if (!isProductGithubUrl(candidate.browser_download_url, repo, `/releases/download/${tag}/`)) continue;
    return {
      parsed,
      artifact: {
        name: /** @type {string} */ (candidate.name),
        size: typeof candidate.size === 'number' && Number.isFinite(candidate.size) ? candidate.size : null,
        downloadUrl: /** @type {string} */ (candidate.browser_download_url),
      },
    };
  }
  return null;
}

/**
 * @param {string} reason
 * @param {string} [detail]
 */
export function unavailableState(reason, detail) {
  /** @type {{ state: 'unavailable', reason: string, releasesUrl: string, detail?: string }} */
  const state = { state: 'unavailable', reason, releasesUrl: RELEASES_URL };
  if (detail) state.detail = detail;
  return state;
}

/**
 * Evaluate a GitHub Releases API payload against the website download rules.
 *
 * @param {unknown} releases GitHub `/repos/{owner}/{repo}/releases` payload.
 * @param {string} [repo]
 * @returns {object} Verified, missing or unavailable release state.
 */
export function evaluateReleases(releases, repo = PRODUCT_REPO) {
  if (!Array.isArray(releases)) {
    return unavailableState('invalid-response', 'The release API response was not a list of releases.');
  }

  const stable = releases
    .filter((release) => release && typeof release === 'object' && release.draft !== true && release.prerelease !== true)
    .map((release) => ({ release, semver: parseSemver(release.tag_name) }))
    .filter((candidate) => candidate.semver !== null)
    .sort((a, b) => compareSemver(/** @type {number[]} */ (b.semver), /** @type {number[]} */ (a.semver)));

  const latest = stable[0];
  if (!latest) {
    return { state: 'missing', reason: 'no-stable-release', releasesUrl: RELEASES_URL };
  }

  const release = latest.release;
  const tag = String(release.tag_name).trim();
  const versionRaw = (latest.semver ?? []).join('.');
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const pageUrl = isProductGithubUrl(release.html_url, repo, '/releases/tag/') ? release.html_url : releasePageUrl(repo, tag);
  const match = findWindowsArtifact(assets, repo, tag, versionRaw);

  if (!match) {
    return {
      state: 'missing',
      reason: 'no-windows-artifact',
      latest: { tag, pageUrl },
      releasesUrl: RELEASES_URL,
    };
  }

  return {
    state: 'verified',
    release: {
      tag,
      brand: match.parsed.brand,
      packageName: match.parsed.packageName,
      publishedAt: typeof release.published_at === 'string' ? release.published_at : null,
      pageUrl,
      artifact: match.artifact,
    },
    releasesUrl: RELEASES_URL,
  };
}
