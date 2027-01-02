import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"),
        args=[
            "--no-sandbox",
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
        pg.set_default_timeout(26000)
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

    A = open_player(1366)
    B = open_player(390)

    for pg in [A, B]:
        pg.reload()
        pg.wait_for_selector("main")
        pg.evaluate("document.fonts.ready")

        # Traverse all 8 main sections: Home(0), Businesses(1), Properties(2), Markets(3), Vehicles(4), Mobile(5), My Records(6), Profile & Support(7)
        for i in range(8):
            if pg == B and i in [3, 4, 6, 7]:
                click(pg, "more")
            click(pg, "nav:" + str(i))
            pg.wait_for_timeout(230)
            pg.screenshot(path=f"/tmp/s{pg.viewport_size['width']}-{i}.jpg")
            check(pg)
            if i in [1,2,4]:
                pg.fill("#findListing","zzzzzzz")
                pg.wait_for_selector("#emptyList")
                pg.fill("#findListing","")
                pg.select_option("#priceOrder","1")
                assert pg.evaluate("()=>{const l=[...document.querySelectorAll('[data-listing]')];return +l.find(c=>c.style.order==='0').dataset.price===Math.min(...l.map(c=>+c.dataset.price))}")
            if i == 3:
                for market in [1,0]:
                    click(pg,"tab:"+str(market))
                    for minutes in [5,15,30]:
                        click(pg,"window:"+str(minutes))
                        pg.wait_for_function("n=>document.querySelector('.pricePlot polyline')?.points.length===n",arg=minutes)
                        check(pg)
                pg.fill("#tickerSearch","Hydroponics")
                assert pg.locator('[data-act^="selectMarket:"]:visible').count()==1
                click(pg,"selectMarket:AGR6")
                pg.wait_for_selector('[data-act="Buy:AGR6"]')
                plot=pg.locator(".scrubArea")
                plot.scroll_into_view_if_needed()
                pos=plot.bounding_box()
                pg.mouse.move(pos["x"]+2,pos["y"]+50)
                pg.mouse.down()
                pg.mouse.move(pos["x"]+pos["width"]*.5,pos["y"]+50)
                pg.wait_for_selector(".scrubArea output:visible")
                assert "WC" in pg.locator(".scrubArea output").inner_text()
                pg.screenshot(path=f"/tmp/chart{pg.viewport_size['width']}.jpg")
                pg.mouse.up()
                click(pg,"selectMarket:KSE")
            if i == 4:  # Vehicles
                pg.evaluate(
                    "Promise.all(Array.from(document.querySelectorAll('.fleet img')).map(i=>{i.loading='eager';return i.decode()}))"
                )
                assert pg.locator(".fleet img").count() == 190
                for key,n in [("Cars",74),("Motorcycles",64),("Airplanes",52),("",190)]:
                    click(pg,"fleet:"+key)
                    pg.wait_for_function("n=>document.querySelectorAll('.fleet img').length===n",arg=n)
                    if key=="Airplanes":
                        click(pg,"showcase:V76")
                        pg.wait_for_selector(".showroomSpec:has-text('Boeing')")
                        pg.screenshot(path=f"/tmp/jets{pg.viewport_size['width']}.jpg")
                click(pg, "cycle:1")
                check(pg)
            if i in [1, 2]:
                click(pg, "tab:1")
                check(pg)
                click(pg, "tab:0")
                check(pg)

        # Start on a basic SIM and use included mobile data.
        click(pg,"nav:5")
        click(pg,"app:1")
        buy(pg,"S0")
        click(pg,"app:2")
        click(pg,"packFilter:Daily")
        buy(pg,"D00")
        click(pg,"app:0")
        pg.wait_for_selector(".cashBalance")
        click(pg,"nav:5")
        for i in range(9):
            click(pg, "app:" + str(i))
            pg.wait_for_timeout(100)
            pg.screenshot(path=f"/tmp/os{pg.viewport_size['width']}-{i}.jpg")
            pg.wait_for_selector(f".phone{i}")
            assert pg.locator(".appWindow").evaluate("e=>e.scrollWidth<=e.clientWidth+1"), i
            if i == 0:
                click(pg, "toggleMask")
                assert "••••" in pg.locator(".cashBalance").inner_text()
                click(pg,"empireCard")
                assert "••••" in pg.locator("dialog").inner_text()
                click(pg,"close")
                click(pg,"toggleMask")
                click(pg,"receiveQR")
                assert pg.locator(".payId b").inner_text().isdigit()
                click(pg,"close")
                click(pg,"payTab:send")
                pg.wait_for_selector(".cashBody .splitPair")
                click(pg,"payTab:tax")
                pg.wait_for_selector(".cashBody .glassSubCard")
                click(pg,"payTab:overview")
                click(pg,"receipt:grant")
                pg.wait_for_selector('dialog:has-text("Settled")')
                click(pg,"close")
            if i == 5:
                for digit in [0,1,2,11,9,10]:
                    click(pg,"digit:"+str(digit))
                assert pg.locator(".dialForm input").input_value()=="0"
            if i == 6:
                click(pg,"pref:sound")
                pg.wait_for_selector('[data-act="pref:sound"][aria-checked=false]')
                click(pg,"pref:sound")
                click(pg,"quality:eco")
                pg.wait_for_selector(".qualityModes .selected:has-text('eco')")
                click(pg,"quality:auto")
            if not i: pg.screenshot(path=f"/tmp/pay{pg.viewport_size['width']}.jpg")
            check(pg)
            click(pg, "nav:5")

        click(pg, "nav:5")
        click(pg, "app:2")
        pg.wait_for_selector(".planHero")
        pg.screenshot(path=f"/tmp/bundles{pg.viewport_size['width']}.jpg")
        click(pg,"packFilter:Weekly")
        pg.wait_for_selector(".simPkgCard")
        click(pg,"packFilter:Daily")
        click(pg, "app:0")
        click(pg, "wallet:exchange")
        pg.fill("[name=qty]","1000")
        pg.click("form button")
        click(pg, "commit")
        pg.wait_for_selector('dialog:has-text("Settled")')
        click(pg, "close")
        click(pg, "nav:1")
        buy(pg, "B0")
        click(pg, "nav:0")
        pg.reload()
        pg.wait_for_selector("main")
        print("passed layout, 8 sections, 9 apps, purchases", pg.viewport_size, errors, flush=True)

    # FX Exchange & Market trade
    click(A, "app:0")
    click(A, "wallet:exchange")
    A.fill("[name=qty]", "540")
    A.click("form button")
    click(A, "commit")
    A.wait_for_selector('dialog:has-text("Settled")')
    click(A, "close")

    click(A, "nav:3")
    click(A, "Buy:KSE")
    A.fill("[name=qty]", "1")
    A.click("form button")
    click(A, "commit")
    A.wait_for_selector('dialog:has-text("Settled")')
    click(A, "close")

    # Messaging & WebRTC voice call
    click(B, "nav:5")
    click(B, "app:4")
    click(A, "nav:5")
    click(A, "app:4")
    A.locator('[data-act^="chat:"]').last.click()
    A.wait_for_timeout(300)
    A.fill("[name=text]", "Testing hello")
    A.click("form button")
    B.get_by_text("1 unread", exact=False).first.wait_for()
    B.locator('[data-act^="chat:"]').last.click()
    B.get_by_text("Testing hello").wait_for()
    B.screenshot(path="/tmp/chat.jpg")
    click(B,"app:4")
    B.wait_for_selector(".inbox")
    B.fill("[name=search]","nomatch00000")
    assert B.locator(".chatLine:visible").count()==0
    B.fill("[name=search]","")
    B.wait_for_selector(".chatLine")

    click(A, "nav:5")
    click(A, "app:3")
    A.locator('[data-act^="dial:"]').last.click()
    click(B, "voice:accept")
    for pg in [A, B]:
        pg.wait_for_selector('#ring:has-text("Connected")', timeout=25000)
        pg.wait_for_function('document.querySelector("audio").currentTime>0')
    click(A, "voice:mute")
    A.wait_for_timeout(1500)
    click(A, "voice:end")
    A.wait_for_selector("#ring:empty", state="attached")

    # Vehicle, Property, and Logout
    A = open_player(1366)  # Independent starter budget for vehicle and resale
    click(A, "nav:4")
    click(A, "fleet:Motorcycles")
    click(A, "showcase:V11")
    buy(A, "V11")
    click(A, "tab:1")
    A.get_by_text("Registered",exact=False).first.wait_for()

    sell(A,"V11")
    pg2 = open_player(390)
    click(pg2, "nav:2")
    click(pg2, "tab:0")
    buy(pg2, "P0")
    click(pg2, "tab:1")
    pg2.get_by_text("Vacant",exact=False).first.wait_for()

    sell(pg2,"P0")
    click(A, "logout")
    click(A, "confirmLogout")
    A.get_by_text("Continue as Guest").wait_for()
    print("Vehicle, property and logout passed", errors)
    assert not errors
    b.close()

