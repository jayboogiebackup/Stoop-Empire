"""Exercise the assets from the signed APK in mobile Chromium."""
import mimetypes
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with ZipFile(root / "Stoop-Empire.apk") as apk, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda err: errors.append(err))

    def serve(route):
        path = "assets" + urlsplit(route.request.url).path
        if path not in apk.namelist():
            return route.abort()
        route.fulfill(body=apk.read(path), content_type=mimetypes.guess_type(path)[0])

    page.route("**/*", serve)
    page.goto("https://appassets.androidplatform.net/index.html")
    page.set_default_timeout(3500)
    for _ in range(10):
        page.tap("#sell")
    page.tap("[data-buy=pitch]")
    for _ in range(25):
        page.tap("#sell")
    assert page.evaluate("Game.view().ready")
    page.tap("[data-buy=runner]")
    page.tap("[data-buy=guard]")
    page.tap('[data-tab="1"]')
    page.tap("#start")
    for _ in range(40):
        if not page.locator("#hit").count():
            break
        page.tap("#block" if page.locator("#block.now").count() else "#hit")
        page.wait_for_timeout(115)
    assert page.evaluate("Game.view().rank") == 1
    page.tap("#ok")
    page.reload()
    assert page.evaluate("Game.view().rank===1 && Game.view().idle>0")
    page.set_viewport_size({"width": 320, "height": 568})
    page.tap('[data-tab="2"]')
    assert page.locator("article h2").inner_text().lower() == "park row"
    assert not errors, errors
    print("Touch, upgrades, combat, promotion and reload passed.")
