"""Playwright review of the built static homepage.

Run from the repository root after `npm run build`:

    uv run --with playwright python tests/e2e/review_site.py

Starts a tiny static file server for `dist/` mounted at the production base
path, then records screenshots and checks across every locale and viewport.
Screenshots are written to ``tests/e2e/artifacts/`` (git-ignored).
"""
from __future__ import annotations

import functools
import http.server
import os
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
BASE = "/Cuevell-Website"
OUT = ROOT / "tests" / "e2e" / "artifacts"
LOCALES = ("en", "zh-Hans", "zh-Hant", "ja")
WIDTHS = (1440, 1024, 768, 390, 320)


class BaseHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        path = path.split("?", 1)[0].split("#", 1)[0]
        if path.startswith(BASE):
            path = path[len(BASE):] or "/"
        return super().translate_path(path)

    def log_message(self, *args) -> None:  # keep test output quiet
        pass


def serve() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(BaseHandler, directory=str(DIST))
    socketserver.TCPServer.allow_reuse_address = True
    server = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, port


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    server, port = serve()
    url = f"http://127.0.0.1:{port}{BASE}/"
    failures: list[str] = []
    try:
        with sync_playwright() as engine:
            browser = engine.chromium.launch(channel="msedge" if os.name == "nt" else None)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            errors: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
            page.goto(url)

            for lang in LOCALES:
                for width in WIDTHS:
                    page.set_viewport_size({"width": width, "height": 900})
                    page.select_option("#locale", lang)
                    page.evaluate("document.fonts.ready")
                    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                    if overflow > 1:
                        failures.append(f"horizontal overflow {overflow}px at {lang}/{width}")

            # Reference milestone captures.
            for lang, width, theme in (("en", 1440, "light"), ("en", 390, "dark"), ("zh-Hans", 390, "dark")):
                page.set_viewport_size({"width": width, "height": 900})
                page.select_option("#locale", lang)
                page.select_option("#theme", theme)
                page.evaluate("document.fonts.ready")
                page.screenshot(path=str(OUT / f"{lang}-{width}-{theme}.png"), full_page=True)

            # Reset controls.
            page.set_viewport_size({"width": 1440, "height": 900})
            page.select_option("#locale", "en")
            page.select_option("#theme", "light")

            # Three-mode preview tabs.
            for tab in page.locator(".modes button").all():
                tab.click()
                if tab.get_attribute("aria-pressed") != "true":
                    failures.append("mode tab not pressed after click")
            for button in page.locator(".thumbs button").all():
                button.click()
                if button.get_attribute("aria-pressed") != "true":
                    failures.append("thumb not pressed after click")

            # Keyboard focus and skip link. Reload so focus starts at the top of the document.
            page.goto(url)
            page.keyboard.press("Tab")
            focused = page.evaluate("document.activeElement && document.activeElement.className")
            if focused != "skip-link":
                failures.append(f"first tab stop was {focused!r}, expected skip-link")

            if errors:
                failures.append(f"page errors: {errors}")
            browser.close()
    finally:
        server.shutdown()

    if failures:
        print("FAILED")
        for item in failures:
            print(" -", item)
        return 1
    print("OK: 20 locale/width combinations, controls and keyboard focus")
    return 0


if __name__ == "__main__":
    sys.exit(main())
