"""Run against an isolated local.js game on port 4174."""
import os, time
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    page = browser.new_page(viewport={"width":360,"height":760})
    page.set_default_timeout(18000)
    actions, errors, replies = [], [], []
    page.on("pageerror",lambda err:errors.append(str(err)))
    def intercept(route):
        cmd=route.request.post_data_json
        actions.append((cmd,time.monotonic()))
        res=route.fetch()
        out=res.json()
        if out.get("me"):
            replies.append(out["me"])
        if cmd["op"]=="deposit" and len([x for x,t in actions if x["op"]=="deposit"])==1:
            # Simulate losing the acknowledgement after the server committed.
            return route.abort("failed")
        route.fulfill(response=res)
    page.route("**/api/game",intercept)
    page.goto("http://127.0.0.1:4174")
    def click(a):
        page.locator(f'[data-act="{a}"]:visible').first.click()
    click("guest")
    page.fill("#playerName","Sync player")
    page.click("#founderName button")
    page.locator("#cloudSync").wait_for()
    page.wait_for_timeout(10700)
    views=[t for x,t in actions if x["op"]=="view"]
    assert len(views)>=2 and 4.5<views[-1]-views[-2]<5.6,views
    print("PASS idle interval",round(views[-1]-views[-2],2),flush=True)
    start=time.monotonic()
    click("nav:5")
    page.wait_for_timeout(900)
    assert any(x["op"]=="view" and t>start for x,t in actions)
    click("app:1")
    click("detail:S0")
    click("buy:S0")
    page.locator("[data-act=hold]").click(delay=1200)
    click("commit")
    page.wait_for_selector(".slip.ok")
    click("close")
    click("simTab:prepaid")
    page.fill("form[data-op=simLoad] input","100")
    page.click("form[data-op=simLoad] button")
    click("commit")
    page.wait_for_selector(".slip.ok")
    click("close")
    click("app:0")
    click("connectData:500")
    click("wallet:deposit")
    page.fill("[name=qty]","200")
    page.click("form button")
    click("commit")
    page.wait_for_timeout(7300)
    ids=[x["id"] for x,t in actions if x["op"]=="deposit"]
    assert len(ids)==2 and ids[0]==ids[1],ids
    assert not page.evaluate("localStorage.retry")
    page.reload()
    page.wait_for_selector("main")
    assert replies[-1]["BC"]==918750 and replies[-1]["bank"]==20000
    assert not errors,errors
    print("PASS click sync, lost response, duplicate prevention, persistent balances")
    browser.close()
