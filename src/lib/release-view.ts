/**
 * Pure release view-model helpers shared by build-time Astro components and
 * the client locale script. No build tooling or environment access here.
 */
import type { LocaleCopy } from '../content/locales/types.ts';

export type ReleaseState =
  | {
      state: 'verified';
      release: {
        tag: string;
        brand: 'cuevell' | 'legacy';
        packageName: string;
        publishedAt: string | null;
        pageUrl: string;
        artifact: { name: string; size: number | null; downloadUrl: string };
      };
      releasesUrl: string;
      source: string;
      checkedAt: string;
    }
  | {
      state: 'missing';
      reason: 'no-stable-release' | 'no-windows-artifact';
      latest?: { tag: string; pageUrl: string };
      releasesUrl: string;
      source: string;
      checkedAt: string;
    }
  | {
      state: 'unavailable';
      reason: string;
      detail?: string;
      releasesUrl: string;
      source: string;
      checkedAt: string;
    };

export interface DownloadView {
  kind: 'verified' | 'missing' | 'unavailable';
  /** `legacy` when a verified package still carries the earlier Berry AI Studio name. */
  brand?: 'cuevell' | 'legacy';
  /** Short status tag shown next to the Windows / x64 label. */
  badge: string;
  /** Sentence describing the release status. */
  text: string;
  /** Always a verified product release page or the product releases list. */
  href: string;
  linkText: string;
  version?: string;
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

/**
 * Translate the build-time release state into localized download copy.
 * The page never fabricates a download link: `href` is always a verified
 * product release page or the product releases list, never a source archive.
 */
export function buildDownloadView(copy: LocaleCopy, state: ReleaseState): DownloadView {
  const strings = copy.release;
  if (state.state === 'verified') {
    const verified = state.release;
    const isLegacy = verified.brand === 'legacy';
    return {
      kind: 'verified',
      brand: verified.brand,
      badge: isLegacy ? strings.legacyBadge : strings.verifiedBadge,
      text: fill(isLegacy ? strings.legacyText : strings.verifiedText, {
        name: verified.packageName,
        version: verified.tag,
      }),
      href: verified.pageUrl,
      linkText: fill(isLegacy ? strings.legacyLinkTemplate : strings.linkTemplate, {
        name: verified.packageName,
        version: verified.tag,
      }),
      version: verified.tag,
    };
  }
  if (state.state === 'missing') {
    const hasArtifactGap = state.reason === 'no-windows-artifact' && state.latest !== undefined;
    return {
      kind: 'missing',
      badge: strings.pendingBadge,
      text: hasArtifactGap ? fill(strings.noArtifact, { version: state.latest?.tag ?? '' }) : strings.noStable,
      href: state.releasesUrl,
      linkText: strings.releasesLink,
      ...(state.latest ? { version: state.latest.tag } : {}),
    };
  }
  return {
    kind: 'unavailable',
    badge: strings.unavailableBadge,
    text: strings.unavailable,
    href: state.releasesUrl,
    linkText: strings.releasesLink,
  };
}

/** Extra line under the download button when a package was verified. */
export function releaseMeta(state: ReleaseState): string | null {
  if (state.state !== 'verified') return null;
  const size = formatBytes(state.release.artifact.size);
  return size ? `${state.release.artifact.name} · ${size}` : state.release.artifact.name;
}

/** Format a verified package size for display, e.g. `226 MB`. */
export function formatBytes(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return null;
  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 100 ? `${Math.round(megabytes)} MB` : `${megabytes.toFixed(1)} MB`;
}
