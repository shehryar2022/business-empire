import os
from playwright.sync_api import sync_playwright
import time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
 errors=[]
 def open_player(w):
  pg=b.new_page(viewport={'width':w,'height':820},permissions=['microphone'])
  pg.on('pageerror',lambda err:errors.append(str(err)))
  pg.add_init_script("""new MutationObserver(()=>{let s=document.querySelector('#toast')?.textContent;if(s&&s!==window.prev){console.log(s);window.prev=s}}).observe(document,{childList:true,subtree:true})""")
  pg.on('console',lambda msg:print(msg.text[:160],flush=True))
  pg.set_default_timeout(13000)
  pg.goto('http://127.0.0.1:4173')
  pg.get_by_text('Continue as Guest').click()
  pg.wait_for_selector('main')
  pg.evaluate("document.fonts.ready")
  return pg
 def click(a):
  pg.locator(('dialog ' if pg.locator('dialog[open]').count() else '')+'[data-act="'+a+'"]:visible').first.click()
 def check():
  assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),pg.locator('body').inner_text()
 def buy(ref):
  click('detail:'+ref); click('buy:'+ref)
  x=pg.locator('[data-act=hold]').bounding_box()
  pg.mouse.move(x['x']+10,x['y']+10);pg.mouse.down();pg.wait_for_timeout(1100);pg.mouse.up()
  click('commit');pg.wait_for_selector('dialog:has-text("Settled")');click('close')
 A=open_player(1366);B=open_player(360)
 for pg in [A,B]:
  pg.screenshot(path='/tmp/home'+str(pg.viewport_size['width'])+'.png')
  pg.reload();pg.wait_for_selector('main')
  pg.evaluate("document.fonts.ready")
  for i in range(8):
   if pg==B and i in [3,4,5,6]:click('more')
   click('nav:'+str(i));check()
   if i==3:
    pg.evaluate("Promise.all(Array.from(document.querySelectorAll('.fleet img')).map(i=>{i.loading='eager';return i.decode()}))")
    assert pg.locator(".fleet img").count()==18
    pg.screenshot(path="/tmp/garage"+str(pg.viewport_size["width"])+".png")
    click("cycle:1");check()
   if i==1:
    click('tab:1');check();click('tab:0');check()
  for i in range(7):
   click('app:'+str(i));check();click('nav:7')
  click('app:1');buy('S0');click('nav:7');click('app:2');buy('D00')
  click('nav:1');buy('B0')
  click('nav:0');pg.reload();pg.wait_for_selector('.stats');assert '1' in pg.locator('.stats').inner_text()
  print('passed layout, persistence, purchases',pg.viewport_size,errors,flush=True)
 pg=A;click('nav:7');click('app:0');click('wallet:exchange');pg.fill('[name=qty]','1000');pg.click('form button');click('commit');pg.wait_for_selector('dialog:has-text("Settled")');click('close')
 click('nav:2');click('Buy:KSE');pg.fill('[name=qty]','1');pg.click('form button');click('commit');pg.wait_for_selector('dialog:has-text("Settled")');click('close')
 pg=B;click('nav:7');click('app:4')
 pg=A;click('nav:7');click('app:3');pg.locator('[data-act^="chat:"]').last.click();pg.wait_for_timeout(300);pg.fill('[name=text]','Testing hello');pg.click('form button')
 B.get_by_text('1 unread',exact=False).first.wait_for()
 pg=B;pg.locator('[data-act^="chat:"]').last.click();pg.get_by_text('Testing hello').wait_for()
 print('exchange, stock trade and messaging passed',flush=True)
 pg=A;click('nav:7');click('app:3');pg.locator('[data-act^="dial:"]').last.click()
 pg=B;click('voice:accept')
 for pg in [A,B]:
  pg.wait_for_selector('#ring:has-text("Connected")',timeout=25000)
  pg.wait_for_function('document.querySelector("audio").currentTime>0')
  print('audio received',pg.evaluate('document.querySelector("audio").currentTime'),flush=True)
 click('voice:mute');pg.wait_for_timeout(2500);click('voice:end')
 A.wait_for_selector('#ring:empty',state='attached')
 print('call ended',errors)
 pg=A;click('nav:3');click('showcase:V11');buy('V11');click('tab:1');assert 'Registered' in pg.locator('main').inner_text()
 pg=open_player(390);click('nav:1');click('tab:1');buy('P0');click('tab:2');assert 'Vacant' in pg.locator('main').inner_text()
 pg=A;click('nav:5');pg.on('dialog',lambda dialog:dialog.accept());click('logout');pg.get_by_text('Continue as Guest').wait_for()
 print('Vehicle, property and logout passed',errors)
 assert not errors
 b.close()
