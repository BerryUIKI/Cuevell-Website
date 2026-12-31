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

No hosted relay, no credentials, no sign-in, no payment flow, no live model calls, no fabricated testimonials, usage statistics or download counts.

## Static deployment

Production is GitHub Pages with the domain `berryuiki.com` (Pages custom domain, HTTPS enforced) and the sub-path `/Cuevell-Website`, published by `.github/workflows/publish.yml` on manual `workflow_dispatch` from `main`. That workflow sets `SITE_URL=https://berryuiki.com` and `SITE_BASE=/Cuevell-Website`, runs the unit tests and `npm run build`, checks that the canonical URL appears in `dist/index.html` and uploads `dist/` with `actions/upload-pages-artifact`. No other runtime is needed: there is no server, function, database or secret.

| Setting | Production value | Notes |
| --- | --- | --- |
| `SITE_URL` | `https://berryuiki.com` | Origin only, no path or trailing slash. Must match the Pages custom domain. |
| `SITE_BASE` | `/Cuevell-Website` | Path the site is mounted at. Set `/` for a domain root; `astro.config.mjs`, `build-static.mjs`, `build-sw.mjs`, `BaseLayout` and the sitemap must all see the same value. |
| `CUEVELL_RELEASES_SOURCE` | `github` | `github`, `snapshot`, `unavailable` or a fixture path. Production resolves the live API at build time; if the request fails or is rate-limited (HTTP 403) the build logs it and falls back to `data/releases-snapshot.json`. |
| `CUEVELL_RELEASES_TIMEOUT_MS` | `8000` | GitHub API timeout. |

Changing the domain or base path means updating the workflow `env` (and every build that produces deployable output) and redeploying. `SITE_URL` feeds canonical, Open Graph, Twitter, `robots.txt` and `sitemap.xml`; `SITE_BASE` feeds every asset URL, the service-worker scope and the precache list. A mismatch shows up as 404 assets or a wrong canonical URL, so check `dist/index.html` and `dist/robots.txt` after a host change.

GitHub Pages serves `Cache-Control: max-age=600` for every file, including `sw.js` and `index.html`; custom `_headers` files are not applied on Pages. Cache behaviour therefore rests on the build output itself:

- **Hashed assets** (`_astro/*.css|js|woff2|svg`, `assets/artwork/*-<width>.<format>`) get a new file name whenever their content changes, so a 10-minute browser cache is harmless.
- **HTML** is network-first in the service worker: a deploy is picked up on the next online navigation.
- **Service worker update**: `VERSION` is a hash of the built HTML plus the asset list, so every deploy produces a new `sw.js` and a new `cuevell-<VERSION>` cache. The new worker calls `skipWaiting()`, claims clients, and its `activate` handler deletes caches from earlier builds. The 10-minute HTTP cache on `sw.js` is the outer bound on how long a browser may keep using the previous worker after a deploy.
- **Rollback**: revert the change on `main` (or revert the merge commit) and dispatch `Publish website` again; the workflow only runs from `main`. Because `sw.js` and its cache name are regenerated from that build's HTML, clients move back to the previous cache on their next load and the newer cache is deleted on activation. There is no separate hosting control plane to roll back.

The page loads only same-origin scripts, styles, fonts and images, and has no inline event handlers. The one inline `<script>` is the pre-paint theme/locale bootstrap in `BaseLayout.astro`; a future `Content-Security-Policy` meta tag would need its hash (or a nonce) to keep that behavior.

## Local preview

`npm run build` then `npm run preview:local` serves `dist/` on http://localhost:4322/ without any framework server. The production build uses the GitHub Pages base (`/Cuevell-Website`); for a local root build use `SITE_BASE=/ SITE_URL=http://localhost:4322 npm run build`. The preview server accepts both forms of the path.
