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

    def player(w,name):
        pg=b.new_page(viewport={"width":w,"height":840})
        pg.set_default_timeout(85000)
        pg.on("pageerror",lambda e: print("JS error",e,flush=True))
        pg.goto("http://127.0.0.1:4173")
        pg.get_by_text("Sign in with Google").click()
        pg.fill("[name=email]",name+"@example.com")
        pg.fill("[name=name]",name)
        pg.click("dialog form button")
        pg.wait_for_selector("main")
        return pg
    pg=player(1366,"seller")
    for j in (1,2,4):
        click(pg,"nav:"+str(j))
        for k in ("Budget","Medium","Premium",""):
            click(pg,"grade:"+k)
            pg.wait_for_selector(f'.grade.chosen[data-act="grade:{k}"]')
            check(pg)
    print("PASS tiers")
    click(pg,"fleet:Motorcycles")
    click(pg,"showcase:V11")
    buy(pg,"V11")
    click(pg,"nav:5")
    click(pg,"app:7")
    pg.locator(".bazaar summary").click()
    click(pg,"adEdit:V11")
    pg.fill("dialog [name=qty]","900")
    pg.click("dialog form button")
    pg.wait_for_selector("dialog [data-act=commit]:enabled")
    click(pg,"commit")
    pg.wait_for_selector('dialog:has-text("Settled")')
    click(pg,"close")
    print("PASS listing")
    pg.close()
    pg=player(390,"buyer")
    click(pg,"nav:5")
    click(pg,"app:7")
    click(pg,"baz:Vehicle")
    pg.screenshot(path="/tmp/ads.jpg")
    pg.fill("#adSearch","no matching vehicle")
    assert pg.locator(".marketAd:visible").count()==0
    pg.fill("#adSearch","")
    check(pg)
    pg.locator('[data-act^="adBuy:"]').first.click()
    click(pg,"commit")
    pg.wait_for_selector('dialog:has-text("Settled")')
    click(pg,"close")
    print("PASS deal")
    click(pg,"app:8")
    check(pg)
    click(pg,"chooseCard:card0")
    click(pg,"equip:card0")
    pg.wait_for_selector("dialog .slip.ok")
    click(pg,"close")
    click(pg,"chooseCard:card1")
    pg.wait_for_selector("dialog .deed")
    click(pg,"equip:card1")
    pg.wait_for_selector("dialog .slip.bad")
    pg.screenshot(path="/tmp/failed.jpg")
    click(pg,"close")
    print("PASS card")
    click(pg,"app:1")
    buy(pg,"S0")
    click(pg,"simTab:prepaid")
    pg.fill("form[data-op=simLoad] [name=qty]","4000")
    pg.click("form[data-op=simLoad] button")
    click(pg,"commit")
    pg.wait_for_selector('dialog:has-text("Settled")')
    click(pg,"close")
    click(pg,"app:2")
    click(pg,"packFilter:Daily")
    click(pg,"detail:D00")
    click(pg,"prepay:D00")
    click(pg,"commit")
    pg.wait_for_selector('dialog:has-text("Settled")')
    click(pg,"close")
    print("PASS prepaid")
    click(pg,"nav:0")
    click(pg,"events")
    assert pg.locator("dialog").get_by_text("Three-day cashback").count()
    print("PASS event")
    click(pg,"close")
    click(pg,"app:0")
    click(pg,"wallet:exchange")
    pg.fill("[name=qty]","2000")
    pg.click("dialog form button")
    click(pg,"commit")
    pg.wait_for_selector('dialog:has-text("Settled")')
    click(pg,"close")
    click(pg,"more")
    click(pg,"nav:3")
    for i in [0,1]:
        click(pg,"tab:"+str(i))
        pg.wait_for_selector(".spotRibbon")
        for minutes in [5,15,30]:
            click(pg,"window:"+str(minutes))
            pg.wait_for_function("n=>document.querySelector('.pricePlot polyline')?.points.length===n",arg=minutes)
        check(pg)
        pg.screenshot(path="/tmp/market"+str(i)+".jpg")
        pg.locator('[data-act^="Buy:"]').first.click()
        pg.fill("dialog input[name=qty]","1")
        pg.click("dialog form button")
        click(pg,"commit")
        pg.wait_for_selector('dialog:has-text("Settled")')
        click(pg,"close")
        print("PASS trade",i)
    click(pg,"tab:2")
    pg.wait_for_selector(".mobPosStack")
    pg.close()
    pg=open_player(1366)
    click(pg,"nav:3")
    for i in [0,1]:
        click(pg,"tab:"+str(i))
        pg.wait_for_selector(".spotRibbon")
        pg.locator('[data-act^="selectMarket:"]').nth(1).click()
        click(pg,"window:15")
        pg.wait_for_function("document.querySelector('.pricePlot polyline')?.points.length===15")
        check(pg)
    print("PASS desktop markets")
    click(pg,"nav:5")
    click(pg,"app:8")
    click(pg,"chooseCard:card0")
    import re
    number=re.search(r"\b[0-9]{16}\b",pg.locator(".deed").inner_text()).group()
    pg.route("**/api/game",lambda route: route.abort() if route.request.post_data_json.get("op")=="cardBuy" else route.continue_())
    click(pg,"equip:card0")
    pg.wait_for_selector(".slip.wait")
    assert number in pg.locator(".slip.wait").inner_text()
    print("PASS pending payment and reference")
