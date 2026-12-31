# Cuevell website — production frontend

Static-first implementation of the approved homepage prototype (`preview/`), built with [Astro](https://astro.build). The build output in `dist/` is plain HTML, CSS, JavaScript and optimised images that any static host can serve. Nothing here calls a backend, requires an account, or embeds credentials.

## Commands

Run from the repository root. Node.js 22.12+ is required.

```bash
npm install --ignore-scripts    # install dependencies (no package install scripts)
npm run dev                     # http://localhost:4321 with hot reload
npm run build                   # prepare data, build dist/, emit + verify the service worker
npm run preview                 # serve dist/ locally
npm run test:unit               # release-verification, snapshot and locale unit tests
npm run test:e2e                # Playwright review of dist/ (needs `uv` and Edge or Chromium)
npm run check                   # astro check diagnostics
```

Review the release fallback states by building with a fixture source, then passing the same label (the label is the state name used by the build):

```bash
CUEVELL_RELEASES_SOURCE=tests/fixtures/releases-missing.json npm run build
uv run --with playwright python tests/e2e/review_site.py --state missing
CUEVELL_RELEASES_SOURCE=unavailable npm run build
uv run --with playwright python tests/e2e/review_site.py --state unavailable
CUEVELL_RELEASES_SOURCE=tests/fixtures/releases-cuevell-brand.json npm run build
uv run --with playwright python tests/e2e/review_site.py --state cuevell-brand
CUEVELL_RELEASES_SOURCE=tests/fixtures/releases-no-windows-artifact.json npm run build
uv run --with playwright python tests/e2e/review_site.py --state no-windows-artifact
```

The review checks 20 locale/width combinations for horizontal overflow, the three studio modes and frame selector, light/dark/system themes, locale and theme persistence, keyboard focus (skip link first, visible outline), reduced motion, the release-state contract, offline reload with working studio controls, cache replacement when a new worker is deployed, no console errors and no third-party requests. Use `--screens` to write full-page screenshots to `tests/e2e/artifacts/` (ignored by git).

`npm run check` runs `astro check` over the `.astro` and `.ts` sources.

Fixtures live in `tests/fixtures/`: `releases-verified.json` (legacy v0.1.2), `releases-cuevell-brand.json` (current-brand package), `releases-missing.json` (prerelease only) and `releases-no-windows-artifact.json` (source archive only).

`npm run build` runs `prepare:data` first:

1. `scripts/build-release.mjs` resolves the Windows release state (see below).
2. `scripts/build-fonts.mjs` subsets the approved brand fonts to WOFF2.
3. `scripts/build-artwork.mjs` generates AVIF/WebP derivatives and social card.
4. `scripts/build-static.mjs` writes `robots.txt`, `sitemap.xml` and logo copies.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_URL` | `https://berryuiki.github.io` | Origin for canonical and Open Graph URLs. |
| `SITE_BASE` | `/Cuevell-Website` | Sub-path the site is served from. Set `/` for a domain root. |
| `CUEVELL_RELEASES_SOURCE` | `github` | `github`, `snapshot`, `unavailable`, or a fixture file path. |
| `CUEVELL_RELEASES_TIMEOUT_MS` | `8000` | Timeout for the GitHub Releases API request. |

## Release verification (`scripts/release-lib.mjs`)

The download section only links to a release page when the build verified that the latest stable (non-draft, non-prerelease) `BerryUIKI/Cuevell` release contains an uploaded Windows x64 package (`Cuevell-vX.Y.Z-windows-x64.zip` or the legacy `Berry-AI-Studio-vX.Y.Z-windows-x64.zip`) with a matching version and a `github.com/BerryUIKI/Cuevell/releases/...` URL. Otherwise the page renders an honest `missing` or `unavailable` state that links to the releases list. Source archives, drafts, prereleases and brand releases are never offered.

A verified package that still carries the earlier `Berry-AI-Studio-` name is labelled as a **legacy release** in the badge, status sentence and link text in every locale, and the copy states that it is not the upcoming Cuevell Desktop. A `Cuevell-` package is shown as the current product. The link always targets the release page on GitHub, never a raw artifact URL, so the package, checksum and notes are reviewed on GitHub first.

If the live API fails at build time, the build falls back to the committed snapshot in `data/releases-snapshot.json`. Refresh the snapshot after a product release:

```bash
gh api "repos/BerryUIKI/Cuevell/releases?per_page=10" \
  --jq '[.[] | {tag_name, name, draft, prerelease, published_at, html_url, assets: [.assets[] | {name, size, state, content_type, browser_download_url}]}]' \
  > data/releases-snapshot.json
```

## Content and locales

- `src/content/locales/{en,zh-Hans,zh-Hant,ja}.ts` hold every visible and accessible string, including metadata. All four share the `LocaleCopy` shape in `types.ts`; `tests/unit/locales.test.ts` enforces parity.
- The static HTML ships in English. Other locales are applied client-side and persisted in `localStorage` (`cuevell.locale`, `cuevell.theme`). `?lang=xx` also selects a locale for a single visit.
- `src/content/site.ts` holds canonical links (product repo, releases, CowBot console, docs) and studio concept facts.
- Copy that presents planned features is labelled as such: the Work section carries a `Planned` tag (`workStatus`) and the pricing sections note they describe the planned desktop app (`pricingNote`).

## Structure

```
src/
  components/     reusable Astro components (BrandLogo, ResponsivePicture, sections)
  content/        locale resources and site constants
  layouts/        BaseLayout with SEO/social metadata and the pre-paint theme script
  lib/            release view-model, artwork manifest reader, base-path helper
  pages/          index.astro
  scripts/        home.ts — locale, theme and three-mode studio preview behaviour
  styles/         tokens.css (design tokens) and site.css (layout)
  assets/         approved brand files, fonts, Sirocco concept artwork
scripts/          build-time data pipeline (release, fonts, artwork, static, sw)
tests/
  unit/           node:test suites for release rules and locale parity
  e2e/            Playwright review of the built site
data/             committed GitHub Releases snapshot used as build fallback
preview/          approved offline prototype (source of truth for the design)
```

## Design notes

- Design tokens (`src/styles/tokens.css`) carry the brand palette (`#0038ff`, `#08086b`, `#111111`) and the light/dark surfaces from the prototype. `data-theme` on `<html>` is `system`, `light` or `dark`; `system` follows `prefers-color-scheme` with no JavaScript.
- Motion is limited to colour transitions and a short photo fade, both disabled under `prefers-reduced-motion`.
- The campaign artwork (`src/assets/artwork/sirocco.png`) is a generated concept, not a product screenshot or customer work. It is labelled "AI concept artwork" in the hero.
- Brand licenses: `src/assets/LICENSE` (MIT), `src/assets/fonts/*-OFL.txt` (SIL OFL 1.1). They are copied to `dist/licenses/` at build time.

## Extending

- **Documentation / changelog / download pages:** add `src/pages/<name>.astro` routes that reuse `BaseLayout`, `SiteHeader`, `SiteFooter` and the locale resources. Shared links live in `src/content/site.ts`.
- **Release state UI:** `DownloadSection.astro` renders from `buildDownloadView()` in `src/lib/release-view.ts`; add new states there and in the locale resources.
- **New components:** add tokens to `tokens.css` rather than literals, and put user-visible strings in all four locale files.

## Not in scope

No deployment configuration, no hosted relay, no credentials, no sign-in, no payment flow, no live model calls, no fabricated testimonials, usage statistics or download counts.

## Local preview

`npm run build` then `npm run preview:local` serves `dist/` on http://localhost:4322/ without any framework server. The production build uses the GitHub Pages base (`/Cuevell-Website`); for a local root build use `SITE_BASE=/ SITE_URL=http://localhost:4322 npm run build`. The preview server accepts both forms of the path.
