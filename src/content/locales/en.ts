import type { LocaleCopy } from './types.ts';

const en: LocaleCopy = {
  metaTitle: 'Cuevell — AI creative workspace',
  metaDescription:
    'An AI creative workspace for Windows. Start with a conversation, set the parameters yourself, or bring ideas together on a canvas.',
  ogLocale: 'en_US',
  ogImageAlt: 'Cuevell — Direct the work. Edit any detail.',
  skip: 'Skip to content',
  navLabel: 'Primary',
  navProduct: 'Product',
  navWork: 'Work',
  navPricing: 'Pricing',
  github: 'GitHub ↗',
  account: 'CowBot account ↗',
  languageLabel: 'Language',
  themeLabel: 'Theme',
  themeOptions: { system: 'System', light: 'Light', dark: 'Dark' },
  title: ['Direct the work.', 'Edit any detail.'],
  intro:
    'An AI creative workspace for Windows. Start with a conversation, set the parameters yourself, or bring ideas together on a canvas.',
  get: 'Windows release ↓',
  explore: 'Explore the preview ↘',
  art: 'AI concept artwork',
  galleryAlt: 'Sirocco · Vermilion chiffon in the dunes',
  studioTitle: 'One series. Three ways to create.',
  modesLabel: 'Preview modes',
  modes: [
    'Describe the change and select a reference to continue the conversation.',
    'Keep the prompt and settings under your control. Select a frame to inspect it.',
    'Compare the series side by side. Select a frame to see its place in the set.',
  ],
  demo: 'Interactive concept · No generation or charges',
  framesLabel: 'Frames',
  frames: ['Dune', 'Portrait', 'Silk'],
  frameAltTemplate: 'Sirocco concept artwork · {frame}',
  brief: [
    'Keep the warm sunlight and let the fabric catch more wind.',
    'Vermilion silk, ivory dunes, deep cobalt sky.',
    'Three compositions, one shared palette.',
  ],
  workTitle: 'Give Work a brief.',
  workBody:
    'The planned Work agent brings references from approved projects into one plan. Review the budget, take over an edit, then hand the chosen version back.',
  workStatus: 'Planned',
  campaign: 'Sirocco campaign',
  plan: '01   Select a style and character',
  approval: '02   Approve the spending limit',
  deliver: '03   Review three variations',
  pricingTitle: ['Free desktop app.', 'Choose where to run.'],
  pricingNote: 'Pricing for the planned desktop app.',
  terms: [
    { title: 'Local generation', body: 'Use compatible hardware and models without an API fee.' },
    { title: 'CowBot', body: 'Pay for model usage through your CowBot account.' },
    { title: 'Your own API key', body: 'Your chosen provider bills you directly.' },
  ],
  downloadTitle: 'Cuevell for Windows',
  release: {
    verifiedBadge: 'Verified on GitHub Releases',
    legacyBadge: 'Legacy release',
    legacyText:
      'Earlier build: {name} {version} for Windows x64. It is a legacy package, not the upcoming Cuevell Desktop, and preview features may differ.',
    verifiedText:
      'The latest verified Windows x64 package from {name} is {version}. Download it from GitHub Releases.',
    linkTemplate: 'View {version} on GitHub ↗',
    legacyLinkTemplate: 'View {name} {version} on GitHub ↗',
    noStable: 'No stable Cuevell release has been published yet. Check GitHub Releases for updates.',
    noArtifact:
      'The latest stable release {version} does not include a verified Windows x64 package yet.',
    unavailable:
      'Release status could not be verified right now. Check GitHub Releases for the latest Windows package.',
    unavailableBadge: 'Status unavailable',
    pendingBadge: 'No verified package yet',
    releasesLink: 'View GitHub Releases ↗',
  },
  docs: 'Documentation',
};

export default en;
