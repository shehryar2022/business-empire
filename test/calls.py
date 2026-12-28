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

    A=open_player(390)
    B=open_player(360)
    states={}
    def update(pg,response):
        if '/api/game' in response.url:
            data=response.json()
            if 'me' in data: states[pg]=data
            if 'error' in data: print("API error",data['error'])
    for pg in [A,B]:
        pg.on("response",lambda r,pg=pg:update(pg,r))
        pg.on('pageerror',lambda e:print("JS",e))
        click(pg,"nav:5")
        click(pg,"app:1")
        buy(pg,"S0")
        click(pg,"app:2")
        click(pg,"packFilter:Daily")
        buy(pg,"D00")
        check(pg)
        print("SIM activated")
    def dial():
        click(A,"app:5")
        A.fill("input[name=number]",states[B]["me"]["sim"]["id"])
        A.click(".callNow")
        A.wait_for_timeout(1600)
        B.wait_for_selector('[data-act="voice:accept"]',timeout=20000)
    dial()
    click(B,"voice:end")
    A.wait_for_selector("#ring:empty",state="attached",timeout=16000)
    for pg in [A,B]: assert states[pg]["me"]["sim"]["ms"]==1200000
    print("PASS reject without charge")
    A.wait_for_timeout(5200)
    dial()
    click(B,"voice:accept")
    for pg in [A,B]:
        pg.wait_for_selector('#ring:has-text("Connected")',timeout=30000)
        pg.wait_for_function('document.querySelector("audio").currentTime>0',timeout=12000)
        check(pg)
    print("PASS audio on both sides")
    click(A,"voice:mute")
    A.wait_for_selector('#ring:has-text("Unmute")',timeout=6500)
    click(A,"voice:mute")
    A.wait_for_timeout(6100)
    click(B,"voice:end")
    A.wait_for_selector("#ring:empty",state="attached",timeout=18000)
    for pg in [A,B]:
        result=states[pg]
        c=result["calls"][0]
        assert c['state']=='Ended' and c['billedMs']>5000
        assert result["me"]["sim"]["ms"]==1200000-c['billedMs']
        assert pg.evaluate("document.querySelector('audio').srcObject===null")
    print("PASS mute, hangup, exact package billing and audio release",c['billedMs'])
    assert not errors,errors
