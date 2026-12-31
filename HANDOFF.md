# Cuevell website implementation handoff

Start with the approved scope and the homepage study on design/homepage. Use a separate branch based on that revision until it lands on main. Keep changes small and independently tested. Review the design with the owner before production deployment.

## First assignment

Build the static responsive homepage from [the offline prototype](preview/index.html). Preserve the layout, four content locales, system/light/dark controls, three-mode preview and reference selector. Use reusable components, semantic navigation and locale resources. Keep the desktop app, hosted relay, credentials and actual model calls outside this task. Do not deploy.

- See [desktop](en-1440.png), [mobile](en-390.png) and [Chinese dark mode](zh-Hans-390.png). The gallery is a generated campaign concept. Do not present it as a shipped product screenshot or customer work.
- Use the approved brand files in preview/assets with their licenses. Keep campaign artwork out of client UI chrome. Optimize responsive image delivery and font loading before release.
- Send account navigation to the public CowBot console. Never collect credentials here. Preserve a visible account link on small screens.
- The Windows link targets the legacy v0.1.2 release page. Verify the latest stable product release and expected Windows artifact at build time before replacing it. Use a release-status fallback if missing. Never link to source archives or brand releases.
- Verify keyboard focus, reduced motion, translated accessible names and labels, locale persistence, system preference changes, small-screen readability and offline fallback. Review final translations with native speakers. The sample site has no persistent settings.
- Run uv run --with playwright python review.py with Edge installed for the static study. It checks 20 locale/width combinations and demo controls. Recreate these tests against the production build. Test API failure and missing-release states separately.

Before launch obtain sign-off on the design, real product images, pricing, release state, privacy and terms. Review hosting, licensing and accessibility. No live inference, signup form or payment flow is approved.
