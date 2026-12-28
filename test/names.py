import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    errors=[]
    for width, name in [(1366,"Star Pilot"),(360,"star   PILOT")]:
        pg=b.new_page(viewport={"width":width,"height":740})
        pg.on("pageerror",lambda err:errors.append(str(err)))
        pg.goto("http://127.0.0.1:4173")
        pg.get_by_text("Continue as Guest").click()
        pg.wait_for_selector("#playerName")
        pg.screenshot(path=f"/tmp/name{width}.jpg")
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
        pg.fill("#playerName",name)
        pg.click("#founderName button")
        if width==360:
            pg.get_by_text("Name taken",exact=False).first.wait_for()
            assert pg.locator("#playerName").input_value()==name
            pg.fill("#playerName","Moon Pilot")
            pg.click("#founderName button")
        pg.wait_for_selector("main")
        pg.reload()
        pg.wait_for_selector("main")
        assert not pg.locator("#founderName").count()
        print("PASS name registration and reload",width)
    assert not errors,errors
    b.close()
