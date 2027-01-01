# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Public, static-first website for Cuevell Desktop, built with Astro (static output) and deployed to GitHub Pages at `https://berryuiki.com/Cuevell-Website/`. The approved offline prototype in `preview/` is the design source of truth; the Astro implementation mirrors it. Nothing here calls a backend, requires an account, or embeds credentials. The site is planning-stage: no desktop installer is announced unless a verified GitHub release exists (see release verification below).

Authoritative docs: `SITE.md` (commands, env, release verification, locales, structure), `HANDOFF.md` (approved scope and assignment boundaries), `docs/RELEASE-READINESS.md` (production-readiness checklist, open owner actions).

## Commands

Node.js 22.12+ is required (CI and the publish workflow use Node 24; `node --test` runs the `.ts` test files via type stripping).

```bash
npm install --ignore-scripts      # install without package install scripts
npm run dev                       # prepare:data + astro dev on http://localhost:4321
npm run build                     # prepare:data + astro build + emit & verify service worker
npm run preview                   # astro preview of dist/
npm run preview:local             # zero-dependency static server for dist/ (port 4322)
npm run check                     # astro check (types/diagnostics over .astro and .ts)
npm run test:unit                 # node --test over tests/unit/*.test.{mjs,ts} (19 tests)
npm run test:e2e                  # python tests/e2e/review_site.py (needs Playwright + Edge/Chromium)
node --test tests/unit/release-lib.test.mjs   # single unit test file
```

`npm run build` always runs `prepare:data` first: `scripts/build-release.mjs` → `scripts/build-fonts.mjs` → `scripts/build-artwork.mjs` → `scripts/build-static.mjs`, then `astro build`, then `scripts/build-sw.mjs` (+ `--verify`, which checks every precached URL and every local HTML `src`/`href`/`srcset` exists in `dist/`).

Review the release fallback states by building with a fixture source and passing the same label to the e2e review (the label is the state name used by the build):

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

The e2e review checks 20 locale/width combinations for horizontal overflow, the three-mode studio preview and frame selector, light/dark/system themes, locale and theme persistence, keyboard focus, reduced motion, the release-state contract, offline reload, service-worker cache replacement, no console errors and no third-party requests. `--screens` writes screenshots to `tests/e2e/artifacts/` (git-ignored).

## Environment (build-time only, no secrets)

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_URL` | `https://berryuiki.github.io` | Origin for canonical and Open Graph URLs |
| `SITE_BASE` | `/Cuevell-Website` | Sub-path the site is served from; set `/` for a domain root |
| `CUEVELL_RELEASES_SOURCE` | `github` | `github` (live API, snapshot fallback), `snapshot`, `unavailable`, or a fixture file path |
| `CUEVELL_RELEASES_TIMEOUT_MS` | `8000` | GitHub Releases API timeout |

Plain Node scripts do not read `.env`; export variables in the shell or CI job (`.env.example` documents them).

## Architecture

- `src/pages/index.astro` composes section components from `src/components/` (`HeroSection`, `StudioSection`, `WorkSection`, `PricingSection`, `DownloadSection`, `SiteHeader`, `SiteFooter`, `BrandLogo`, `ResponsivePicture`). `src/layouts/BaseLayout.astro` holds SEO/social metadata and the pre-paint theme script. `src/scripts/home.ts` implements locale, theme and three-mode studio preview behaviour client-side; `src/scripts/sw-register.ts` registers the service worker.
- **Locales** (`src/content/locales/{en,zh-Hans,zh-Hant,ja}.ts`): every visible and accessible string, including metadata. All four share the `LocaleCopy` shape in `types.ts`; `tests/unit/locales.test.ts` enforces structural parity. Static HTML ships in English; other locales are applied client-side and persisted in `localStorage` (`cuevell.locale`, `cuevell.theme`); `?lang=xx` selects a locale for one visit. Only `en` is native-review verified — the readiness doc flags Japanese and the legacy-release Chinese sentences as highest-risk.
- **Release verification** (`scripts/release-lib.mjs` → `scripts/build-release.mjs` → `src/generated/release.json` → `src/lib/release-view.ts`): the download section only links to a release page when the latest stable (non-draft, non-prerelease) `BerryUIKI/Cuevell` release contains an uploaded Windows x64 package (`Cuevell-vX.Y.Z-windows-x64.zip` or legacy `Berry-AI-Studio-vX.Y.Z-windows-x64.zip`) matching the tag version. Otherwise the page renders an honest `missing` or `unavailable` state. Source archives, drafts, prereleases and brand-repo releases never qualify. A verified legacy package is labelled "Legacy release" in every locale. Links always target the GitHub release page, never raw artifact URLs. If the live API fails at build time, the build falls back to `data/releases-snapshot.json` (refresh it with `gh api "repos/BerryUIKI/Cuevell/releases?per_page=10" ...`, see `SITE.md`).
- **Service worker** (`scripts/build-sw.mjs`): generated into `dist/sw.js`. HTML navigations are network-first with cached-shell fallback; hashed `_astro/*` assets are cache-first; cross-origin requests are network-only. Cache name `cuevell-<VERSION>` hashes the built HTML and asset list; a new worker deletes previous caches on activation. `--verify` runs as part of `npm run build`.
- **Design tokens** (`src/styles/tokens.css`, `src/styles/site.css`): brand palette `#0038ff`, `#08086b`, `#111111`; `data-theme` on `<html>` is `system`/`light`/`dark`; `system` follows `prefers-color-scheme` without JS. Motion is limited to colour transitions and a short photo fade, disabled under `prefers-reduced-motion`. Brand assets in `src/assets/brand/` and fonts in `src/assets/fonts/` come from `Cuevell-Brand-Identity` and must stay byte-identical; keep their licenses (`src/assets/LICENSE`, `*-OFL.txt`), copied to `dist/licenses/` at build time.
- **Fixtures** live in `tests/fixtures/`: `releases-verified.json` (legacy v0.1.2), `releases-cuevell-brand.json`, `releases-missing.json` (prerelease only), `releases-no-windows-artifact.json` (source archive only).
- `src/generated/`, `src/assets/fonts/generated/`, `src/assets/artwork/generated/`, `public/` and `dist/` are build outputs (git-ignored), rebuilt by `prepare:data`.

## Repository rules

- Trunk-based: short-lived branches from `main`, PRs to `main`, merge commits that preserve small Conventional Commits (`docs:`, `fix:`, `perf:`, `chore:`). English for all project-facing text.
- Publish only public content and client code: exclude provider credentials, relay logic, private deployment configuration and unpublished product data. The online creation app is out of scope.
- Do not present the campaign artwork (`src/assets/artwork/sirocco.png`) as a product screenshot or customer work — it is labelled "AI concept artwork". Copy presenting planned features stays labelled as planned (the Work section carries a `Planned` tag; pricing notes describe the planned desktop app).
- Deployment is manual only: `.github/workflows/publish.yml` (`workflow_dispatch` on `main`) runs unit tests and the build, asserts the canonical URL, and deploys `dist/` to GitHub Pages. Do not deploy, change DNS, or publish a release without owner sign-off.
- E2E review runs with `uv run --with playwright python tests/e2e/review_site.py`; `review.py` at the repo root reviews the static `preview/` prototype instead.
