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
    pg=open_player(390)
    pg.set_default_timeout(13000)
    pg.screenshot(path="/tmp/clubHome.jpg")
    for tab in [1,2,3,0]:
        click(pg,"club:"+str(tab))
        check(pg)
        pg.screenshot(path="/tmp/club"+str(tab)+".jpg")
    click(pg,"nav:1")
    buy(pg,"B0")
    click(pg,"nav:0")
    click(pg,"club:0")
    click(pg,"plan:hire:B0")
    click(pg,"sign:hire:B0")
    pg.wait_for_selector(".contract:has-text('Until')")
    click(pg,"close")
    click(pg,"events")
    pg.fill("[name=eventKey]","wrongkey")
    pg.check(".club input[type=checkbox]")
    pg.click("form[data-op=schedule] button")
    pg.wait_for_selector(".club [role=alert]:has-text('Invalid')")
    assert "wrongkey" not in pg.evaluate("JSON.stringify(localStorage)")
    if os.getenv("TEST_EVENT_KEY"):
        pg.fill("[name=eventKey]",os.environ["TEST_EVENT_KEY"])
        pg.fill("[name=when]","2032-01-02T12:34")
        pg.click("form[data-op=schedule] button")
        pg.wait_for_selector("#campaign:has-text('12:34')")
        other=open_player(1366)
        click(other,"events")
        other.wait_for_selector("#campaign:has-text('05/01/2032')")
        assert other.locator("[name=eventKey]").count()==0
    assert not errors,errors
    print("PASS Club, hiring, event validation and cross-player scheduling")
