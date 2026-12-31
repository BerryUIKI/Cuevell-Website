/**
 * Homepage client behaviour: locale switching, persisted theme control and the
 * interactive three-mode studio preview.
 *
 * Everything is progressive enhancement: the static HTML already contains the
 * default (English) copy and works without JavaScript.
 */
import { COPY, DEFAULT_LOCALE, isLocale, type Locale, type LocaleCopy } from '../content/locales/index.ts';
import { LINKS, STORAGE_KEYS, STUDIO } from '../content/site.ts';
import { buildDownloadView, releaseMeta } from '../lib/release-view.ts';
import releaseData from '../generated/release.json';
import type { ReleaseState } from '../lib/release-view.ts';

const releaseState = releaseData as unknown as ReleaseState;

const THEME_CHOICES = ['system', 'light', 'dark'] as const;
type ThemeChoice = (typeof THEME_CHOICES)[number];

function isThemeChoice(value: unknown): value is ThemeChoice {
  return typeof value === 'string' && (THEME_CHOICES as readonly string[]).includes(value);
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage unavailable (private mode); the control still works for this visit. */
  }
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function afterPaint(callback: () => void): void {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => callback());
  else setTimeout(callback, 0);
}

// ---------------------------------------------------------------------------
// Localization
// ---------------------------------------------------------------------------

function setText(root: ParentNode, slot: string, value: string): void {
  const element = root.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (element) element.textContent = value;
}

function setHeadingSlot(slot: string, lines: [string, string]): void {
  const element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!element) return;
  const accent = document.createElement('span');
  accent.textContent = lines[1];
  element.replaceChildren(document.createTextNode(lines[0]), document.createElement('br'), accent);
}

function setMeta(selector: string, content: string): void {
  const element = document.querySelector<HTMLMetaElement>(selector);
  if (element) element.setAttribute('content', content);
}

function applyLocale(locale: Locale): void {
  const copy: LocaleCopy = COPY[locale];
  const root = document.documentElement;
  root.setAttribute('lang', locale);

  document.title = copy.metaTitle;
  setMeta('meta[name="description"]', copy.metaDescription);
  setMeta('meta[property="og:title"]', copy.metaTitle);
  setMeta('meta[property="og:description"]', copy.metaDescription);
  setMeta('meta[property="og:locale"]', copy.ogLocale);
  setMeta('meta[property="og:image:alt"]', copy.ogImageAlt);
  setMeta('meta[name="twitter:title"]', copy.metaTitle);
  setMeta('meta[name="twitter:description"]', copy.metaDescription);
  setMeta('meta[name="twitter:image:alt"]', copy.ogImageAlt);

  setText(document, 'skip', copy.skip);
  document.querySelector('nav')?.setAttribute('aria-label', copy.navLabel);
  const navLinks = document.querySelectorAll<HTMLAnchorElement>('header nav a');
  const navTexts = [copy.navProduct, copy.navWork, copy.navPricing, copy.github, copy.account];
  navLinks.forEach((link, index) => {
    const text = navTexts[index];
    if (text !== undefined) link.textContent = text;
  });
  const footerLinks = document.querySelectorAll<HTMLAnchorElement>('footer a');
  const footerTexts = [copy.docs, copy.account, copy.github];
  footerLinks.forEach((link, index) => {
    const text = footerTexts[index];
    if (text !== undefined) link.textContent = text;
  });
  const account = document.querySelector<HTMLAnchorElement>('header .account');
  if (account) account.textContent = copy.account;

  const localeSelect = document.querySelector<HTMLSelectElement>('#locale');
  if (localeSelect) localeSelect.setAttribute('aria-label', copy.languageLabel);
  const themeSelect = document.querySelector<HTMLSelectElement>('#theme');
  if (themeSelect) {
    themeSelect.setAttribute('aria-label', copy.themeLabel);
    [...themeSelect.options].forEach((option, index) => {
      const choice = THEME_CHOICES[index];
      if (choice) option.textContent = copy.themeOptions[choice];
    });
  }

  setHeadingSlot('title', copy.title);
  setText(document, 'intro', copy.intro);
  setText(document, 'get', copy.get);
  setText(document, 'explore', copy.explore);
  setText(document, 'art', copy.art);
  const gallery = document.querySelector<HTMLImageElement>('.triptych img');
  if (gallery) gallery.alt = copy.galleryAlt;
  setText(document, 'studio', copy.studioTitle);
  document.querySelector('.modes')?.setAttribute('aria-label', copy.modesLabel);
  setText(document, 'demo', copy.demo);
  setText(document, 'workTitle', copy.workTitle);
  setText(document, 'workBody', copy.workBody);
  setText(document, 'workStatus', copy.workStatus);
  setText(document, 'campaign', copy.campaign);
  setText(document, 'plan', copy.plan);
  setText(document, 'approval', copy.approval);
  setText(document, 'deliver', copy.deliver);
  setHeadingSlot('pricingTitle', copy.pricingTitle);
  setText(document, 'pricingNote', copy.pricingNote);
  copy.terms.forEach((term, index) => {
    setText(document, `termTitle${index}`, term.title);
    setText(document, `termBody${index}`, term.body);
  });
  setText(document, 'download', copy.downloadTitle);

  // Release section: localize the status badge, sentence and link for the
  // build-time release state. The link target never changes per locale.
  const view = buildDownloadView(copy, releaseState);
  const badge = document.querySelector<HTMLElement>('.status-badge');
  if (badge) badge.textContent = view.badge;
  setText(document, 'releaseText', view.text);
  const link = document.querySelector<HTMLAnchorElement>('[data-slot="releaseLink"]');
  if (link) link.textContent = view.linkText;
  const meta = releaseMeta(releaseState);
  if (meta) setText(document, 'releaseMeta', meta);

  const frameButtons = document.querySelectorAll<HTMLButtonElement>('.thumbs button');
  frameButtons.forEach((button, index) => {
    const name = copy.frames[index];
    if (name) button.setAttribute('aria-label', name);
  });
  const frameImages = document.querySelectorAll<HTMLImageElement>('.photo picture[data-frame] img');
  frameImages.forEach((image, index) => {
    image.alt = copy.frameAltTemplate.replace('{frame}', copy.frames[index] ?? '');
  });
  const wideImage = document.querySelector<HTMLImageElement>('.photo picture[data-wide] img');
  if (wideImage) wideImage.alt = copy.galleryAlt;
  const thumbs = document.querySelector('.thumbs');
  if (thumbs) thumbs.setAttribute('aria-label', copy.framesLabel);

  // Re-render the dynamic studio panel for the active locale.
  renderStudio();
}

// ---------------------------------------------------------------------------
// Studio preview state
// ---------------------------------------------------------------------------

let currentLocale: Locale = DEFAULT_LOCALE;
let mode = 1;
let frame = 1;

function renderStudio(): void {
  const copy = COPY[currentLocale];
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('.modes button')];
  const thumbs = [...document.querySelectorAll<HTMLButtonElement>('.thumbs button')];

  tabs.forEach((button, index) => button.setAttribute('aria-pressed', String(index === mode)));
  thumbs.forEach((button, index) => button.setAttribute('aria-pressed', String(index === frame)));

  const modeTitle = document.querySelector<HTMLElement>('#modeTitle');
  if (modeTitle) modeTitle.textContent = tabs[mode]?.textContent ?? '';
  setText(document, 'modeCopy', copy.modes[mode] ?? '');

  const brief = document.querySelector<HTMLElement>('#brief');
  if (brief) brief.textContent = copy.brief[mode] ?? '';

  const counter = document.querySelector<HTMLElement>('#counter');
  if (counter) counter.textContent = `0${frame + 1}  /  03`;

  const panelLabel = document.querySelector<HTMLElement>('#panelLabel');
  if (panelLabel) panelLabel.textContent = `0${frame + 1}  /  ${copy.frames[frame] ?? ''}`;

  const rows = document.querySelector<HTMLElement>('#rows');
  if (rows) {
    const lines = mode === 1
      ? [STUDIO.resolution, `Seed   ${'0482'}${frame}`, `Steps   0${STUDIO.steps}`]
      : [`Sirocco / 0${frame + 1}`];
    rows.replaceChildren(
      ...lines.map((line) => {
        const row = document.createElement('div');
        row.className = 'line';
        row.textContent = line;
        return row;
      }),
    );
  }

  const photo = document.querySelector<HTMLElement>('#photo');
  if (photo) photo.classList.toggle('wide', mode === 2);
  const frames = photo?.querySelectorAll<HTMLPictureElement>('picture[data-frame]') ?? [];
  frames.forEach((picture) => {
    picture.hidden = mode === 2 || Number(picture.dataset.frame) !== frame;
  });
  const wide = photo?.querySelector<HTMLPictureElement>('picture[data-wide]');
  if (wide) wide.hidden = mode !== 2;

  const windowEl = document.querySelector<HTMLElement>('.window');
  if (windowEl) windowEl.dataset.mode = String(mode);
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

function applyTheme(choice: ThemeChoice): void {
  document.documentElement.setAttribute('data-theme', choice);
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function initialLocale(select: HTMLSelectElement | null): Locale {
  const stored = read(STORAGE_KEYS.locale);
  if (isLocale(stored)) return stored;
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (isLocale(fromUrl)) return fromUrl;
  if (isLocale(document.documentElement.lang)) return document.documentElement.lang;
  return select && isLocale(select.value) ? select.value : DEFAULT_LOCALE;
}

function init(): void {
  const localeSelect = document.querySelector<HTMLSelectElement>('#locale');
  const themeSelect = document.querySelector<HTMLSelectElement>('#theme');

  currentLocale = initialLocale(localeSelect);
  if (localeSelect) localeSelect.value = currentLocale;
  applyLocale(currentLocale);

  if (themeSelect) {
    const stored = read(STORAGE_KEYS.theme);
    const choice: ThemeChoice = isThemeChoice(stored) ? stored : 'system';
    themeSelect.value = choice;
    applyTheme(choice);
    themeSelect.addEventListener('change', () => {
      const next = isThemeChoice(themeSelect.value) ? themeSelect.value : 'system';
      applyTheme(next);
      store(STORAGE_KEYS.theme, next);
    });
  }

  localeSelect?.addEventListener('change', () => {
    const next = isLocale(localeSelect.value) ? localeSelect.value : DEFAULT_LOCALE;
    currentLocale = next;
    store(STORAGE_KEYS.locale, next);
    applyLocale(next);
  });

  document.querySelectorAll<HTMLButtonElement>('.modes button').forEach((button, index) => {
    button.addEventListener('click', () => {
      mode = index;
      renderStudio();
    });
  });
  document.querySelectorAll<HTMLButtonElement>('.thumbs button').forEach((button, index) => {
    button.addEventListener('click', () => {
      frame = index;
      renderStudio();
    });
  });

  // Make the account link targets explicit for assistive technology.
  document.querySelectorAll<HTMLAnchorElement>(`a[href="${LINKS.accountConsole}"]`).forEach((link) => {
    link.setAttribute('rel', 'noopener');
  });

  renderStudio();
  afterPaint(() => document.documentElement.classList.add('is-ready'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
