"""Exercise the assets from the signed APK in mobile Chromium."""
import mimetypes
import os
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
    page.add_init_script("const originalNow=Date.now; window.skip=0; Date.now=()=>originalNow()+window.skip")
    page.add_init_script("""if(sessionStorage.fixture){
        localStorage.setItem('stoop-empire-v2',sessionStorage.fixture)
        sessionStorage.removeItem('fixture')
    }""")
    page.goto("https://appassets.androidplatform.net/index.html")
    page.set_default_timeout(4000)
    page.wait_for_timeout(350)

    def check(expr):
        assert not errors, errors
        assert page.evaluate("v => " + expr, page.evaluate("Game.view()")), expr

    def touch(x, y):
        box = page.locator(".ws-room canvas").bounding_box()
        scale = min(box["width"]/192, box["height"]/146)
        page.touchscreen.tap(box["x"]+box["width"]/2+(x-96)*scale,
                             box["y"]+box["height"]/2+(y-73)*scale)
        page.wait_for_timeout(75)

    def shot(name):
        if os.environ.get("SHOTS"):
            page.wait_for_timeout(280)
            page.screenshot(path=os.path.join(os.environ["SHOTS"], name+".png"))

    def pack():
        for y in (43,77,111):
            touch(41,y)
        check("v.stage==='pack' && v.progress===3")
        touch(132,45)
        check("v.stock>0")

    shot("street")
    check("v.cash===0 && v.stock===0")
    page.tap("#sell")
    shot("plant")
    touch(96,52)
    touch(96,78)
    check("v.stage==='grow' && v.seconds<12")
    shot("grow")
    page.evaluate("window.skip+=12000")
    page.wait_for_timeout(160)
    shot("cut")
    for pos in [(53,75),(96,40),(139,75)]:
        touch(*pos)
    check("v.stage==='trim'")
    shot("trim")
    for pos in [(52,45),(52,101),(140,45),(140,101)]:
        touch(*pos)
    shot("pack")
    pack()
    page.tap("#return")
    for _ in range(15):
        page.tap("#sell")
    check("v.cash>=25 && v.stock===5 && v.combo>1")
    shot("money")
    page.tap("nav [data-go=crew]")
    shot("crew")
    page.tap("[data-buy=pitch]")
    page.reload()
    check("v.stock===5 && v.items[0].level===1")
    # Set up a later save to exercise the first boss and tier two without grinding.
    def resume(rank, earned):
        page.evaluate("""([rank,earned])=>{
            Game.save()
            const k='stoop-empire-v2', save=JSON.parse(localStorage[k])
            Object.assign(save,{rank,earned,cash:earned,stage:rank>=4?'orbit':'plant',
                progress:0,batches:rank===4?0:1,stock:0})
            sessionStorage.fixture=JSON.stringify(save)
        }""", [rank,earned])
        page.reload()

    resume(0,500)
    page.tap("nav [data-go=crew]")
    page.tap("[data-buy=guard]")
    page.tap("nav [data-go=turf]")
    shot("turf")
    page.tap("#start")
    shot("battle")
    for _ in range(40):
        fight = page.evaluate("Game.view().fight")
        if not fight:
            break
        page.tap("#block" if fight["windup"]>=.7 else "#hit")
        page.wait_for_timeout(115)
    check("v.rank===1")
    page.wait_for_selector("#ok")
    shot("win")
    page.tap("#ok")
    page.set_viewport_size({"width":320,"height":568})
    shot("small")
    resume(4,1500000)
    check("v.tier===2")
    page.tap("nav [data-go=work]")
    shot("orbit")
    stars = [(96,25),(140,101),(52,101)]
    for pos in stars:
        touch(*pos)
    check("v.stage==='pulse'")
    for x in [36,76,116,156]:
        touch(x,78)
    check("v.stage==='frost'")
    for pos in stars:
        touch(*pos)
    pack()
    for rank,name in [(3,"mona"),(7,"crown")]:
        resume(rank,150000000)
        page.tap("nav [data-go=turf]")
        page.tap("#start")
        page.wait_for_selector("#hit")
        assert name+".png" in page.locator(".b-alley").evaluate("el=>getComputedStyle(el).backgroundImage")
        shot(name)
    assert not errors, errors
    print("Touch production, sales, upgrades, reload, combat, promotion and circuit passed.")
