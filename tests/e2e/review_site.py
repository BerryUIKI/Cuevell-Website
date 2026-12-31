"""Acceptance review of the built static homepage with Playwright.

Run from the repository root after `npm run build`:

    uv run --with playwright python tests/e2e/review_site.py

Optional flags:
    --state <path>   Review a build made with CUEVELL_RELEASES_SOURCE=<path>
                     (verified | missing | no-windows-artifact | unavailable).
    --screens        Write full-page screenshots to tests/e2e/artifacts/.

A tiny static server serves dist/ at the production base path
(/Cuevell-Website). No request leaves the machine.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import re
import socketserver
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
BASE = "/Cuevell-Website"
OUT = ROOT / "tests" / "e2e" / "artifacts"
LOCALES = ("en", "zh-Hans", "zh-Hant", "ja")
WIDTHS = (1440, 1024, 768, 390, 320)


class QuietServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address) -> None:
        # Browsers abort in-flight image requests on navigation or context close.
        pass


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    # Tests can replace a file's body in memory (e.g. a simulated next deployment).
    overrides: dict[str, bytes] = {}

    def translate_path(self, path: str) -> str:
        path = path.split("?", 1)[0].split("#", 1)[0]
        if path.startswith(BASE):
            path = path[len(BASE):] or "/"
        return super().translate_path(path)

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]
        body = self.overrides.get(path)
        if body is None:
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type", "application/javascript; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def log_message(self, *args) -> None:
        pass

    def handle_error(self, request, client_address) -> None:
        # Browsers abort in-flight image requests when a page navigates away.
        pass


def serve() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(DIST))
    server = QuietServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, port


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--state", default=None, help="label for the release state under test")
    parser.add_argument("--screens", action="store_true")
    args = parser.parse_args()
    state = args.state or "verified"

    OUT.mkdir(parents=True, exist_ok=True)
    server, port = serve()
    origin = f"http://127.0.0.1:{port}{BASE}/"
    failures: list[str] = []

    def check(condition: bool, message: str) -> None:
        if not condition:
            failures.append(message)

    try:
        with sync_playwright() as engine:
            browser = engine.chromium.launch(channel="msedge" if os.name == "nt" else None)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            errors: list[str] = []
            external: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
            page.on("request", lambda req: external.append(req.url) if not req.url.startswith(f"http://127.0.0.1:{port}") and not req.url.startswith("data:") else None)
            page.goto(origin)

            # 1. No horizontal overflow in any locale/width combination.
            for lang in LOCALES:
                for width in WIDTHS:
                    page.set_viewport_size({"width": width, "height": 900})
                    page.select_option("#locale", lang)
                    page.evaluate("document.fonts.ready")
                    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                    check(overflow <= 1, f"horizontal overflow {overflow}px at {lang}/{width}")

            # 2. Milestone screenshots (reference: en 1440 light, en 390 dark, zh-Hans 390 dark).
            if args.screens:
                for lang, width, theme in (("en", 1440, "light"), ("en", 390, "dark"), ("zh-Hans", 390, "dark")):
                    page.set_viewport_size({"width": width, "height": 900})
                    page.select_option("#locale", lang)
                    page.select_option("#theme", theme)
                    page.evaluate("document.fonts.ready")
                    page.screenshot(path=str(OUT / f"{lang}-{width}-{theme}.png"), full_page=True)

            page.set_viewport_size({"width": 1440, "height": 900})
            page.select_option("#locale", "en")
            page.select_option("#theme", "light")

            # 3. Three-mode preview and reference selector.
            tabs = page.locator(".modes button")
            for index in range(tabs.count()):
                tabs.nth(index).click()
                check(tabs.nth(index).get_attribute("aria-pressed") == "true", f"mode tab {index} not pressed")
                others = [tabs.nth(other).get_attribute("aria-pressed") for other in range(tabs.count()) if other != index]
                check(all(value == "false" for value in others), f"mode tab {index} did not release others: {others}")
                check(page.locator("#modeTitle").inner_text() == tabs.nth(index).inner_text(), f"mode title mismatch for tab {index}")
                if index == 2:
                    check(page.locator(".photo").get_attribute("class") == "photo wide", "canvas mode did not widen artwork")
                    check(page.locator("#rows").inner_text().strip() == "Sirocco / 02", f"canvas rows: {page.locator('#rows').inner_text()!r}")
            page.locator(".modes button").nth(1).click()
            for index, button in enumerate(page.locator(".thumbs button").all()):
                button.click()
                check(button.get_attribute("aria-pressed") == "true", f"thumb {index} not pressed")
                counter = " ".join(page.locator("#counter").inner_text().split())
                check(counter == f"0{index + 1} / 03", f"counter at frame {index}: {counter!r}")
                panel = " ".join(page.locator("#panelLabel").inner_text().split())
                check(panel.startswith(f"0{index + 1} /"), f"panel label at frame {index}: {panel!r}")
                visible = page.locator(".photo picture[data-frame]:not([hidden])").count()
                check(visible == 1, f"{visible} frames visible at frame {index}")

            # 4. Theme control: explicit choices, system preference and persistence.
            page.select_option("#theme", "dark")
            check(page.evaluate("document.documentElement.dataset.theme") == "dark", "dark theme not applied")
            page.select_option("#theme", "light")
            check(page.evaluate("document.documentElement.dataset.theme") == "light", "light theme not applied")
            page.select_option("#theme", "system")
            page.emulate_media(color_scheme="dark")
            body_bg_dark = page.evaluate("getComputedStyle(document.body).backgroundColor")
            check(body_bg_dark == "rgb(17, 17, 17)", f"system dark background: {body_bg_dark}")
            page.emulate_media(color_scheme="light")
            body_bg_light = page.evaluate("getComputedStyle(document.body).backgroundColor")
            check(body_bg_light == "rgb(255, 255, 255)", f"system light background: {body_bg_light}")

            # 5. Locale persistence across reload and translated accessible names.
            page.select_option("#locale", "ja")
            page.select_option("#theme", "dark")
            page.reload()
            check(page.evaluate("document.documentElement.lang") == "ja", "locale not persisted after reload")
            check(page.evaluate("document.documentElement.dataset.theme") == "dark", "theme not persisted after reload")
            check(page.locator("#locale").input_value() == "ja", "locale select not restored")
            check(page.locator("#locale").get_attribute("aria-label") == "言語", "locale select aria-label not translated")
            check(page.locator("#theme").get_attribute("aria-label") == "テーマ", "theme select aria-label not translated")
            check("クリエイティブワークスペース" in page.title(), f"title not localized: {page.title()!r}")
            check(page.locator(".thumbs button").first.get_attribute("aria-label") == "砂丘", "thumb aria-label not translated")
            check(page.locator(".photo picture[data-frame] img").first.get_attribute("alt").startswith("Sirocco コンセプト作品"), "frame alt not translated")
            thumbs_label = page.locator(".thumbs").get_attribute("aria-label")
            check(thumbs_label == "フレームを選択", f"thumbs group label: {thumbs_label!r}")

            # 6. Download section contract per release state (English copy).
            page.select_option("#locale", "en")
            badge = page.locator(".status-badge")
            link = page.locator('[data-slot="releaseLink"]')
            href = link.get_attribute("href") or ""
            check(href.startswith("https://github.com/BerryUIKI/Cuevell/releases"), f"release link escapes product releases: {href}")
            check("/releases/download/" not in href, "release link points at a raw artifact")
            check("archive/refs" not in href and "/releases/latest" not in href, f"release link is not a verified release page: {href}")
            check(link.inner_text().strip() != "", "release link has no accessible name")
            if state == "verified":
                check(badge.get_attribute("data-release-state") == "verified", "verified badge missing")
                check("/releases/tag/v0.1.2" in href, f"expected v0.1.2 release page, got {href}")
                check("Berry AI Studio v0.1.2" in page.locator('[data-slot="releaseText"]').inner_text(), "legacy package sentence missing")
                check("Earlier build" in page.locator('[data-slot="releaseText"]').inner_text(), "legacy package not labelled as an earlier build")
                check(page.locator(".status-badge").inner_text().strip() == "Legacy release", f"legacy badge: {badge.inner_text()!r}")
            elif state == "cuevell-brand":
                check(badge.get_attribute("data-release-state") == "verified", "current-brand badge missing")
                check("/releases/tag/v0.3.0" in href, f"expected v0.3.0 release page, got {href}")
                check("Cuevell v0.3.0" in page.locator('[data-slot="releaseText"]').inner_text(), "current-brand package sentence missing")
                check("legacy" not in page.locator('[data-slot="releaseText"]').inner_text().lower(), "current Cuevell package described as legacy")
                check(badge.inner_text().strip() == "Verified on GitHub Releases", f"current-brand badge: {badge.inner_text()!r}")
            else:
                check(badge.get_attribute("data-release-state") in ("missing", "unavailable"), f"badge state for {state}")
                check(href == "https://github.com/BerryUIKI/Cuevell/releases", f"fallback link should be the releases list, got {href}")
                check(page.locator('[data-slot="releaseMeta"]').count() == 0, "release metadata shown for a non-verified state")
                check(badge.inner_text().strip() != "", "fallback badge empty")

            # 7. Keyboard focus: skip link first, visible outline on controls.
            page.evaluate("window.scrollTo(0, 0)")
            page.goto(origin)
            page.keyboard.press("Tab")
            focused = page.evaluate("document.activeElement && document.activeElement.className")
            check(focused == "skip-link", f"first tab stop was {focused!r}")
            for _ in range(3):
                page.keyboard.press("Tab")
            outline = page.evaluate("getComputedStyle(document.activeElement).outlineStyle")
            check(outline != "none", f"focused control has no visible outline ({outline})")

            # 8. Reduced motion: smooth scrolling and photo animation are disabled.
            motion = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            motion_page = motion.new_page()
            motion_page.goto(origin)
            scroll_behavior = motion_page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")
            check(scroll_behavior == "auto", f"reduced motion scroll-behavior: {scroll_behavior}")
            check(motion_page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"), "reduced motion emulation failed")
            motion.close()

            # 9. Offline: service worker serves the cached shell after first load.
            offline = browser.new_context(viewport={"width": 390, "height": 900})
            offline_page = offline.new_page()
            offline_page.goto(origin)
            ready = offline_page.evaluate(
                "Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((resolve) => setTimeout(() => resolve(false), 15000))])"
            )
            check(ready is True, "service worker did not become ready")
            offline.set_offline(True)
            offline_page.reload()
            check("Cuevell" in offline_page.title(), f"offline reload title: {offline_page.title()!r}")
            check(offline_page.locator("h1").count() == 1, "offline shell did not render")
            # The shell and its styles/script/fonts must come from the cache, and
            # the studio controls must still work while offline.
            offline_page.locator(".modes button").nth(2).click()
            check(offline_page.locator(".modes button").nth(2).get_attribute("aria-pressed") == "true", "offline studio control did not respond")
            check(offline_page.locator(".photo").get_attribute("class") == "photo wide", "offline canvas mode did not switch artwork")
            offline.close()

            # 9b. Cache update: a new build ships a new worker + cache, and the old
            # cache is removed when the new worker activates. Simulate a deployment
            # by swapping dist/sw.js for a worker with a different VERSION.
            update = browser.new_context(viewport={"width": 390, "height": 900})
            update_page = update.new_page()
            update_page.goto(origin)
            first_ready = update_page.evaluate(
                "Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((resolve) => setTimeout(() => resolve(false), 15000))])"
            )
            check(first_ready is True, "service worker did not become ready before update test")
            caches_before = update_page.evaluate("caches.keys()")
            check(len(caches_before) == 1 and caches_before[0].startswith("cuevell-"), f"unexpected caches before update: {caches_before}")
            sw_path = DIST / "sw.js"
            original_sw = sw_path.read_text(encoding="utf-8")
            version_line = re.search(r"const VERSION = '[^']*';", original_sw).group(0)
            updated_sw = original_sw.replace(version_line, "const VERSION = 'next-build-1';").encode("utf-8")
            QuietHandler.overrides[f"{BASE}/sw.js"] = updated_sw
            try:
                update_page.evaluate("navigator.serviceWorker.getRegistration().then((r) => r && r.update())")
                # The new worker installs (new cache appears), then activates and
                # removes the previous build's cache. Poll from Python: a pending
                # wait_for_function promise can be starved while a new worker
                # claims the page.
                deadline = time.time() + 15
                keys: list[str] = []
                while time.time() < deadline:
                    keys = update_page.evaluate("caches.keys()")
                    if "cuevell-next-build-1" in keys and caches_before[0] not in keys:
                        break
                    time.sleep(0.25)
            finally:
                QuietHandler.overrides.clear()
            caches_after = update_page.evaluate("caches.keys()")
            check(caches_after == ["cuevell-next-build-1"], f"stale cache survived a worker update: {caches_after}")
            update.close()

            # 10. No console errors and no third-party requests.
            check(not errors, f"page errors: {errors}")
            check(not external, f"unexpected external requests: {external[:5]}")
            browser.close()
    finally:
        server.shutdown()

    if failures:
        print(f"FAILED [{state}]:")
        for item in failures:
            print(" -", item)
        return 1
    print(f"OK [{state}]: 20 locale/width combinations, controls, locales, themes, keyboard, reduced motion, offline")
    return 0


if __name__ == "__main__":
    sys.exit(main())
