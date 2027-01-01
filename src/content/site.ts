export interface PricingPlan {
  id: string;
  title: Record<'en' | 'zh-Hans' | 'zh-Hant' | 'ja', string>;
  body: Record<'en' | 'zh-Hans' | 'zh-Hant' | 'ja', string>;
}

/** Canonical product links shared by every component. */
export const LINKS = {
  productRepo: 'https://github.com/BerryUIKI/Cuevell',
  releases: 'https://github.com/BerryUIKI/Cuevell/releases',
  docs: 'https://github.com/BerryUIKI/Cuevell#readme',
  accountConsole: 'https://api.cuevell.com/console/',
  brandIdentity: 'https://github.com/BerryUIKI/Cuevell-Brand-Identity',
} as const;

/** Campaign concept facts used by the interactive studio preview. */
export const STUDIO = {
  title: 'Sirocco',
  frameCount: 3,
  seeds: [482, 482, 483] as const,
  steps: 4,
  resolution: '512 × 1024 px',
  wideResolution: '1024 × 683 px',
} as const;

export const STORAGE_KEYS = {
  locale: 'cuevell.locale',
  theme: 'cuevell.theme',
} as const;
