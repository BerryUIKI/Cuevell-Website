# Release-readiness review — Cuevell homepage

Scope: production-readiness review of the merged static homepage (`main` after PR #3), within the approved design. No redesign, no new product claims, no production deploy, no DNS change, no release published. The site content, layout and tokens are unchanged apart from the fixes listed under "Resolved".

Milestone screenshots are in [`docs/screenshots/`](screenshots/): full page (`homepage-*`) and the download section in every release state (`download-*`), desktop light and mobile dark.

## Checklist

### 1. Visual quality — pass with notes

| Item | Result |
| --- | --- |
| Desktop (1440, 1024), tablet (768), mobile (390, 320) layouts | Pass. No horizontal overflow in any of the 20 locale × width combinations; header children stay inside the header at 1440/768/390. |
| Light, dark and system themes | Pass. `data-theme` = `system`/`light`/`dark`; `system` follows `prefers-color-scheme`; theme persists across reload and is applied before first paint. |
| Comparison against approved brand references | Pass. Layout mirrors `preview/` (`en-1440.png`, `en-390.png`, `zh-Hans-390.png`). Brand SVGs and icons are byte-identical to `Cuevell-Brand-Identity` (SHA-256 checked for logos, icon, social card). Palette, fonts and type scale match the approved tokens. |
| Overflow, spacing and alignment | Resolved: release metadata line now balances instead of leaving a one-word orphan at 390/320. No other issues found. |
| Brand asset parity | `logo-primary.svg`, `logo-reverse.svg`, `logo-ink.svg`, `icon.svg`, `icon-16/32/1024.png` and `social.png` match the brand repository. |

Notes: the gallery is a generated concept labelled "AI concept artwork"; real product imagery is still a launch sign-off item (see "Open items").

### 2. Localization — pass with native-review note

| Item | Result |
| --- | --- |
| Resources for English, Simplified Chinese, Traditional Chinese, Japanese | All four `LocaleCopy` objects have identical structure (`tests/unit/locales.test.ts`). |
| Untranslated strings | All user-facing copy is localized in the four files, including metadata, aria-labels, alt text, release status badges and link text. Remaining Latin-script strings are deliberate brand or product tokens: `Work`, `Chat`, `Native`, `Canvas`, `CowBot`, `GitHub`, `Sirocco`, `Studio`, `Windows x64`, `AI`, `API Key`, the `Berry AI Studio v0.1.2` package name and the file name `Berry-AI-Studio-v0.1.2-windows-x64.zip`. The decorative section eyebrows (`01 / STUDIO`, `02 / WORK`, `03 / PRICING`, `CUEVELL / DESKTOP PREVIEW`, `WINDOWS / x64`) were kept in English across locales in the approved prototype and were not changed. |
| Accessible labels | `aria-label` on nav, mode/frame groups, thumbnails, selects and skip link; alt text on hero, frames and canvas image; decorative logos use empty alt. All localized. |
| Native-language review | **Still needed.** Copy was authored for this site, not translated by native reviewers. Japanese (`workBody`, `pricingNote`, `brief`) and the Simplified/Traditional Chinese legacy-release sentences are the highest-risk strings. |

### 3. Download integrity — pass (fixed)

| Item | Result |
| --- | --- |
| Legacy vs current product | **Fixed.** The live release is the legacy `Berry AI Studio v0.1.2` (`Berry-AI-Studio-v0.1.2-windows-x64.zip`). It was previously shown with the "Available" badge and a generic "View v0.1.2 on GitHub" link. It is now labelled "Legacy release" (localized) with copy stating it is an earlier package, not the upcoming Cuevell Desktop, and the link reads "View Berry AI Studio v0.1.2 on GitHub ↗". A `Cuevell-vX.Y.Z-windows-x64` package gets the "Verified on GitHub Releases" badge and current-product copy. |
| Verified artifact matching | Build-time check of the latest stable `BerryUIKI/Cuevell` release: tag semver, uploaded Windows x64 package whose name matches the tag version, `github.com/BerryUIKI/Cuevell/releases/download/...` URL. Drafts, prereleases, source archives, foreign URLs, non-uploaded assets and brand-repo releases never qualify. `tests/unit/release-lib.test.mjs` covers each negative case. |
| Release metadata | Verified state shows the package name and size (`Berry-AI-Studio-v0.1.2-windows-x64.zip · 226 MB`); non-verified states show no metadata line. |
| Honest preview and unavailable states | Four states tested end-to-end with fixtures: legacy verified (`releases-verified.json`), current-brand verified (`releases-cuevell-brand.json`), missing (`releases-missing.json`, `releases-no-windows-artifact.json`) and unavailable (`CUEVELL_RELEASES_SOURCE=unavailable`). All fall back to the releases list, never a raw artifact or source archive. |
| Live API failure | Falls back to the committed snapshot (`data/releases-snapshot.json`), which matches the live GitHub payload; covered by `tests/unit/release-snapshot.test.mjs`. |
| Build verification of the output | `node scripts/build-sw.mjs --verify` (part of `npm run build`) checks that every precached URL and every local `src`/`href`/`srcset` in the HTML exists in `dist/`. |

### 4. Accessibility and performance — pass with notes

| Item | Result |
| --- | --- |
| Keyboard navigation and visible focus | Skip link is the first tab stop; after activation focus moves to `<main>` (`tabindex="-1"`, no ring around the page body). Focus ring is 3 px on all controls; inside the blue download band it switches to white so it stays visible in both themes. |
| Contrast | Body text tokens pass AA in light and dark (sub text 7.3:1 / 9.25:1; blue accent on white 6.98:1; blue accent on soft grey 6.40:1; dark accent `#86a3ff` on `#111` 7.82:1). Download band copy is white on `#0038ff` (6.98:1); release metadata uses 90% white (5.88:1). |
| Forced colors (Windows High Contrast) | Selected mode gets a border and the selected thumbnail gets an outline instead of relying on background colour. |
| Reduced motion | `scroll-behavior: auto`, transitions and the photo fade collapse under `prefers-reduced-motion: reduce`. |
| Responsive image loading | Hero is eager + `fetchpriority="high"`; AVIF/WebP `srcset` with `sizes`; studio images lazy; every image has intrinsic `width`/`height`; aspect-ratio boxes reserve space. |
| Font loading and layout stability | WOFF2 subsets (Geist 23 kB, Geist Mono 26 kB, Manrope 17 kB), `font-display: swap`, `font` fallbacks. Measured CLS 0.0004 on fast and throttled mobile, LCP element is the hero image, FCP 0.54–0.6 s on localhost. |
| Offline fallback and cache update | Service worker precaches the shell, CSS, JS, fonts and artwork (45 entries, verified at build). Offline reload renders the page and studio controls still work. A new worker deletes the previous cache on activation; end-to-end test swaps `sw.js` for a new `VERSION` and checks the old cache is removed. |
| No third-party requests | Playwright review records zero external requests and zero console errors; the built bundle contains no `fetch`, XHR or beacon calls. |

Notes: GitHub Pages serves every file with `Cache-Control: max-age=600`, so a new `sw.js` can take up to 10 minutes to be picked up; hashed assets make that harmless. Reduced data usage (`Save-Data`) was not separately tested.

### 5. Release preparation — pass with owner actions

| Item | Result |
| --- | --- |
| Static deployment configuration | `.github/workflows/publish.yml` (manual `workflow_dispatch` from `main`, sets `SITE_URL=https://berryuiki.com`, `SITE_BASE=/Cuevell-Website`, runs unit tests and build, checks the canonical URL, uploads `dist/`). Pages custom domain with HTTPS is already configured on the repository and the deployed site answers 200 at `https://berryuiki.com/Cuevell-Website/`. |
| Environment and domain requirements | Documented in `SITE.md` "Static deployment" and `.env.example`. All variables are public build-time settings. |
| Cache invalidation and rollback | Documented in `SITE.md`: hashed asset names, network-first HTML, versioned worker cache, rollback by reverting on `main` and re-dispatching the workflow. |
| SEO and social metadata | Title, description, canonical, `og:*` and Twitter card point at the production origin when built by the workflow; `robots.txt` and `sitemap.xml` are generated from `SITE_URL`/`SITE_BASE`; 1280×640 `og-image.jpg` present. Locale switches update title/description/OG locale/alt client-side. No `hreflang` alternates because all locales share one URL. |
| No private API configuration | No secrets, keys, tokens or relay endpoints in source or output. The only external link besides GitHub is the public CowBot console for account navigation; it collects no credentials on this site. |
| Live deployment sanity (read-only check) | HTML, CSS, JS, fonts, artwork, `og-image.jpg`, `robots.txt`, `sitemap.xml`, `sw.js` and favicons all return 200 on `https://berryuiki.com/Cuevell-Website/`; live canonical and OG URLs use `https://berryuiki.com/Cuevell-Website/`. |

## Resolved in this review

- Legacy `Berry AI Studio` package labelled as a legacy release in all four locales (badge, sentence, link text) instead of "Available".
- Current-brand release copy kept neutral so it reads correctly for both `Cuevell` and legacy package names; unit and e2e tests cover both.
- Skip link now moves focus to `<main>`; white focus ring on the blue download band; forced-colors styling for selected mode and thumbnail.
- Build now verifies the service-worker precache list and every local reference in the HTML; e2e covers offline studio controls and cache replacement on a new worker.
- Release metadata line balances on narrow screens.
- `astro check` and `@types/node` pinned as dev dependencies; two unused imports removed; `astro check` reports 0 errors.
- `package.json` `test:e2e` pointed at the real script; `SITE.md` documents fixture states, deployment, environment, cache and rollback; `.env.example` added; milestone screenshots refreshed.

## Open items for the owner (not changed here)

1. **Native-language review** of zh-Hans, zh-Hant and ja copy before launch.
2. **Real product imagery** to replace the Sirocco concept artwork when available; the current label "AI concept artwork" must stay until then.
3. **Pricing, privacy and terms** pages/copy need sign-off; the homepage presents pricing as planned only.
4. **Release state**: the homepage will switch to the current Cuevell package automatically once a stable `Cuevell-vX.Y.Z-windows-x64` release is published to `BerryUIKI/Cuevell`; refresh `data/releases-snapshot.json` after the next product release so the fallback stays current.
5. Optional: a `Content-Security-Policy` meta tag (would need the hash of the inline theme bootstrap script).
