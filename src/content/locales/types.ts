export const LOCALE_CODES = ['en', 'zh-Hans', 'zh-Hant', 'ja'] as const;

export type Locale = (typeof LOCALE_CODES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export type ThemeChoice = 'system' | 'light' | 'dark';

export interface PricingTerm {
  title: string;
  body: string;
}

/**
 * Every visible or accessible string the homepage needs. Keep the four locale
 * files structurally identical; `tests/unit/locales.test.mjs` enforces it.
 */
export interface LocaleCopy {
  metaTitle: string;
  metaDescription: string;
  ogLocale: string;
  ogImageAlt: string;
  skip: string;
  navLabel: string;
  navProduct: string;
  navWork: string;
  navPricing: string;
  github: string;
  account: string;
  languageLabel: string;
  themeLabel: string;
  themeOptions: Record<ThemeChoice, string>;
  title: [string, string];
  intro: string;
  get: string;
  explore: string;
  art: string;
  galleryAlt: string;
  studioTitle: string;
  modesLabel: string;
  modes: [string, string, string];
  demo: string;
  framesLabel: string;
  frames: [string, string, string];
  frameAltTemplate: string;
  brief: [string, string, string];
  workTitle: string;
  workBody: string;
  workStatus: string;
  campaign: string;
  plan: string;
  approval: string;
  deliver: string;
  pricingTitle: [string, string];
  pricingNote: string;
  terms: [PricingTerm, PricingTerm, PricingTerm];
  downloadTitle: string;
  release: {
    verifiedBadge: string;
    legacyBadge: string;
    legacyText: string;
    verifiedText: string;
    linkTemplate: string;
    legacyLinkTemplate: string;
    noStable: string;
    noArtifact: string;
    unavailable: string;
    unavailableBadge: string;
    pendingBadge: string;
    releasesLink: string;
  };
  docs: string;
}
