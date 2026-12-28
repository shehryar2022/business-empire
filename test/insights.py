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

    def sell(pg,ref):
        click(pg,"reviewSale:"+ref)
        btn=pg.locator("dialog [data-act=commit]")
        btn.wait_for()
        assert btn.is_disabled()
        assert "40%" in pg.locator("dialog").inner_text()
        pg.screenshot(path=f"/tmp/sell{ref}.jpg")
        pg.wait_for_selector("dialog [data-act=commit]:enabled")
        click(pg,"commit")
        pg.wait_for_selector('dialog:has-text("Settled")')
        click(pg,"close")
        print("PASS sale",ref)

    def pay(pg,op,qty):
        click(pg,"wallet:"+op)
        pg.fill("[name=qty]",str(qty))
        pg.click("dialog form button")
        click(pg,"commit")
        pg.wait_for_selector('dialog:has-text("Settled")')
        click(pg,"close")
        print("PASS",op,flush=True)
    for w in (390,1366):
        pg=open_player(w)
        check(pg)
        print("HOME",w,pg.locator("main").inner_text()[:180])
        for op in ["events","finance","goals","alerts"]:
            click(pg,op)
            pg.wait_for_selector("dialog[open]")
            print(op,pg.locator("dialog").inner_text()[:55])
            click(pg,"close")
        click(pg,"detail:B0")
        pay(pg,"exchange",4629)
        buy(pg,"B0")
        click(pg,"goals")
        click(pg,"badge:buy")
        pg.wait_for_selector("dialog:has-text('Claimed')")
        click(pg,"close")
        click(pg,"nav:5")
        click(pg,"app:1")
        buy(pg,"S0")
        click(pg,"simTab:prepaid")
        pg.fill("form[data-op=simLoad] input","100")
        pg.click("form[data-op=simLoad] button")
        click(pg,"commit")
        pg.wait_for_selector(".slip.ok")
        click(pg,"close")
        click(pg,"app:0")
        click(pg,"connectData:500")
        pay(pg,"deposit",1000)
        pay(pg,"withdraw",500)
        click(pg,"nav:0")
        pg.reload()
        pg.wait_for_selector('main')
        click(pg,"finance")
        pg.wait_for_selector('dialog:has-text("Asset spending")')
        print(pg.locator("dialog").inner_text()[:460])
        click(pg,"close")
        pg.close()
    assert not errors,errors
    print("PASS")
