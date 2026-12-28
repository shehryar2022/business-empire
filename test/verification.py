"""Use only an isolated local test save, never a player account."""
import json,os,time
from pathlib import Path
from playwright.sync_api import sync_playwright

save=Path(os.environ["QA_SAVE"])
assert not save.exists()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ["CHROME"],args=["--no-sandbox"])
    pg=browser.new_page(viewport={"width":360,"height":700})
    pg.set_default_timeout(17000)
    errors=[]
    pg.on("pageerror",lambda e:errors.append(str(e)))
    pg.goto("http://127.0.0.1:4173")
    pg.get_by_text("Continue as Guest").click()
    pg.fill("#playerName","Test Founder")
    for i in (1,2):
        if i==2:pg.set_viewport_size({"width":1366,"height":820})
        data=json.loads(save.read_text())
        security=next(iter(data["users"].values()))["security"]
        security["challenge"]={"id":"test"+str(i),"serverCode":"TEST22","attempts":0,"maxAttempts":5,
            "expiresAt":int(time.time()*1000)+120000,"svg":'<svg width="220" height="45"><text x="12" y="30" fill="white">TEST22</text></svg>'}
        save.write_text(json.dumps(data))
        pg.wait_for_selector("#resumeGate[open] svg")
        pg.keyboard.press("Escape")
        assert pg.locator("#resumeGate").is_visible()
        pg.fill("#resumeGate input","WRONG2")
        pg.click("#resumeGate button")
        pg.get_by_text("4 tries left").wait_for()
        pg.fill("#resumeGate input","TEST22")
        pg.wait_for_timeout(5300)
        assert pg.input_value("#resumeGate input")=="TEST22"
        pg.click("#resumeGate button")
        pg.wait_for_selector("#resumeGate",state="detached")
        if i==1:
            assert pg.input_value("#playerName")=="Test Founder"
            pg.click("#founderName button")
        pg.wait_for_selector("main")
        print("PASS verify and resume",i)
    assert not errors,errors
    browser.close()
