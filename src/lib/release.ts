/**
 * Build-time helpers shared by Astro components.
 */
import releaseData from '../generated/release.json';
import type { ReleaseState } from './release-view.ts';

export * from './release-view.ts';
export { SITE_BASE, asset } from './base.ts';

export const release = releaseData as unknown as ReleaseState;
