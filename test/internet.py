import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(timeout=90000,
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"),
        args=[
            "--no-sandbox","--disable-gpu","--disable-dev-shm-usage",
            "--allow-loopback-in-peer-connection",
            "--disable-features=WebRtcHideLocalIpsWithMdns",
            "--use-fake-ui-for-media-stream",
            "--use-fake-device-for-media-stream",
        ],
    )
    errors = []

    def open_player(w):
        pg = b.new_page(viewport={"width": w, "height": 820}, permissions=["microphone"])
        pg.on("pageerror", lambda err: errors.append(str(err)))
        pg.set_default_timeout(70000)
        pg.goto("http://127.0.0.1:4173")
        pg.screenshot(path=f"/tmp/login{w}.jpg")
        pg.get_by_text("Continue as Guest").click()
        pg.fill("#playerName","Tester "+__import__("uuid").uuid4().hex[:10])
        pg.click("#founderName button")
        pg.wait_for_selector("main")
        pg.evaluate("document.fonts.ready")
        return pg

    def click(pg, a):
        pg.locator(
            ("dialog " if pg.locator("dialog[open]").count() else "")
            + f'[data-act="{a}"]:visible'
        ).first.click()

    def check(pg):
        assert (
            pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
        ), "Horizontal overflow detected"

    def buy(pg, ref):
        click(pg, "detail:" + ref)
        click(pg, "buy:" + ref)
        pg.wait_for_selector(".deed")
        pg.screenshot(path="/tmp/deed"+ref+".jpg")
        pg.locator("[data-act=hold]").scroll_into_view_if_needed()
        x = pg.locator("[data-act=hold]").bounding_box()
        pg.mouse.move(x["x"] + 10, x["y"] + 10)
        pg.mouse.down()
        pg.wait_for_timeout(1150)
        pg.mouse.up()
        pg.screenshot(path=f"/tmp/commit{ref}.jpg")
        click(pg, "commit")
        pg.wait_for_selector('dialog:has-text("Settled")')
        click(pg, "close")

    def online(pg):
        click(pg,"app:1")
        buy(pg,"S0")
        click(pg,"simTab:prepaid")
        pg.fill("form[data-op=simLoad] [name=qty]","100")
        pg.click("form[data-op=simLoad] button")
        click(pg,"commit")
        pg.wait_for_selector(".slip.ok")
        click(pg,"close")
        click(pg,"app:7")
        pg.wait_for_selector(".bazaar")
        check(pg)
    other=open_player(1366)
    click(other,"nav:5")
    online(other)
    click(other,"app:1")
    click(other,"simTab:prepaid")
    other.get_by_text("92.5 prepaid",exact=False).first.wait_for(timeout=5000)
    pg=open_player(390)
    click(pg,"nav:5")
    online(pg)
    click(pg,"app:8")
    pg.wait_for_selector("[data-net-clock]")
    assert "Credit Cards" in pg.locator(".osHead").inner_text()
    pg.wait_for_selector("[data-net-clock]")
    pg.reload()
    pg.wait_for_selector("main")
    click(pg,"nav:5")
    click(pg,"app:7")
    pg.wait_for_selector("[data-net-clock]")
    assert not pg.locator('[data-act^="connectData"]').count()
    pg.get_by_text("87.5 BC · 5/min",exact=True).wait_for(timeout=74000)
    click(pg,"app:1")
    click(pg,"simTab:prepaid")
    pg.get_by_text("87.5 prepaid",exact=False).first.wait_for(timeout=5000)
    other.get_by_text("92.5 prepaid",exact=False).first.wait_for(timeout=5000)
    print("PASS no additional billing outside online apps")
    assert not errors, errors
    print("PASS automatic prepaid, app switching, reload and second minute")
    b.close()
