"""Run from the repository root with Playwright and installed Edge."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as engine:
    browser = engine.chromium.launch(channel="msedge")
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path("preview/index.html").resolve().as_uri())
    for lang in ("en","zh-Hans","zh-Hant","ja"):
        for width in (1440, 390, 320, 768, 1024):
            page.set_viewport_size({"width":width,"height":900})
            page.select_option("#locale",lang)
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.body.scrollWidth<=innerWidth"), (lang,width)
            if lang=="en" and width in (1440,390) or lang=="zh-Hans" and width==390:
                page.select_option("#theme","dark" if width==390 else "light")
                page.screenshot(path=f"{lang}-{width}.png",full_page=True)
    for tab in page.locator(".modes button").all():
        tab.click()
        assert tab.get_attribute("aria-pressed")=="true"
    for button in page.locator(".thumbs button").all():
        button.click()
        assert button.get_attribute("aria-pressed")=="true"
    assert not errors, errors
    browser.close()
