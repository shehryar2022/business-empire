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

    for width in (360,1366):
        pg=open_player(width)
        pg.set_default_timeout(10000)
        for key,selector in [('stores','.shopItem'),('property','.propCard'),('garage','.vehicle'),('stocks','.pulse')]:
            pg.locator('.cityMap .'+key).click()
            pg.wait_for_selector(selector)
            check(pg)
            if key!='stocks':
                count=pg.evaluate("""async selector=>{const pictures=[...document.querySelectorAll(selector+' .mediaBox img')];await Promise.all(pictures.map(i=>{i.loading='eager';return i.decode()}));return new Set(pictures.map(i=>i.src)).size}""",selector)
                print(width,key,count)
                assert count==dict(stores=143,property=61,garage=190)[key]
            if key in ['stores','property']:
                pg.locator('.shortcuts button').nth(-1).click()
                assert pg.locator('[data-listing]:visible').count()>0
            if key=='garage':
                pg.fill('#findListing','Supra')
                click(pg,"showcase:V134")
            if key=='stocks':
                pg.locator('.pulse button').first.click()
                pg.wait_for_selector('.pricePlot')
            check(pg)
            pg.screenshot(path=f'/tmp/new{width}{key}.jpg')
            click(pg,'nav:0')
    assert not errors,errors
    print('Map QA passed')
