from pathlib import Path as P
from playwright.sync_api import sync_playwright
import os,sys,json
os.chdir(P(__file__).parent);P('QA').mkdir(exist_ok=True)
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome');page=b.new_page(viewport={'width':932,'height':430},has_touch=True);page.set_default_timeout(15000);page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 def click(k):page.locator(f'[data-do="{k}"]').first.tap();page.wait_for_function('!busy')
 def snap(k):page.screenshot(path='QA/'+os.getenv('PREFIX','')+k+'.png')
 def state(v):assert page.locator('body').get_attribute('data-screen')==v,(v,page.locator('body').inner_text())
 def load():
  try:page.wait_for_selector('#book[data-loaded=yes]')
  except Exception:print(errors);raise
 page.goto(P(os.getenv('PLAY','Defend.html')).resolve().as_uri());load();snap('title');click('help');snap('help');click('return:title');click('factions');snap('factions');click('side:0');snap('map');click('ready');snap('ready');click('cell:21');click('cell:7');click('cell:28');click('start');click('speed');page.wait_for_timeout(3300);snap('battle');click('pause');snap('pause');t=page.evaluate('game.time');page.wait_for_timeout(250);assert t==page.evaluate('game.time');click('resume:play');click('pause');click('ready');state('ready');assert page.evaluate('game.time===0 && game.towers.length===0');print('pause & retry OK',errors)
 if 'quick' in sys.argv:sys.exit()
 click('start');page.evaluate('()=>{while(!game.result) game.tick()}');page.wait_for_selector('body[data-screen=lose]');snap('loss');click('ready');click('select:1');click('cell:0');click('sell');click('cell:0');assert page.evaluate('game.gold===122 && !game.towers.length');click('pause');click('map');click('factions');click('side:1');click('ready');click('cell:21');click('cell:7');click('cell:28');click('start');click('speed');page.wait_for_timeout(3900);click('cell:14');page.wait_for_timeout(3650);click('cell:0');page.wait_for_timeout(1150);snap('real');page.wait_for_timeout(5200);click('cell:8');page.wait_for_selector('body[data-screen=win]',timeout=54000);snap('win');click('advance');snap('second');page.reload();load();assert page.evaluate('progress.stars[1][0] > 0');print('real-time win & persistence ok')
 page.evaluate('localStorage.setItem("tsd.holywell.1","invalid")');page.reload();load();assert page.evaluate('!progress.stars.flat().some(Boolean)')
 for width,height in [(667,375),(1280,720),(390,844)]:
  page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(150);click('factions');click('side:0');click('ready');click('cell:21');assert page.evaluate('game.towers[0].row===3');snap('width'+str(width));click('pause');click('map');click('factions');click('title')
 print('touch widths, corrupt-save fallback, all tests OK',errors);assert not errors;b.close()
