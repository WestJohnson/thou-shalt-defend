# Test all campaigns through the interface. Advance the deterministic clock only;
# all purchases, powers, navigation and rewards run the standard input path.
from playwright.sync_api import sync_playwright
from pathlib import Path as P
import os
os.chdir(P(__file__).parent);P('QA').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome');page=b.new_page(viewport={'width':874,'height':402});page.set_default_timeout(15000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(P(os.getenv('PLAY','Defend.html')).resolve().as_uri());page.wait_for_selector('#book[data-loaded=yes]')
 def click(k):page.locator(f'[data-do="{k}"]').first.click();page.wait_for_function('!busy')
 def screenshot(k):page.screenshot(path='QA/'+os.getenv('PREFIX','')+k+'.png')
 completed=set()
 click('sound');click('factions');assert page.locator('[data-do="side:2"]').is_disabled()
 # The original single-shooter strategy is a progression regression for Easy.
 click('difficulty:easy')
 for side in range(3):
  click('side:'+str(side))
  assert page.locator('[data-do="level:1"]').is_disabled()
  click('ready')
  for lv in range(8):
   assert page.evaluate('[game.side,game.level,game.deck.length]')==[side,lv,min(8,lv+3)]
   assert page.evaluate('game.difficulty')=='easy'
   if lv==7:screenshot('muster'+str(side))
   click('start')
   for frame in range(8):  # 20s samples, same 160s limit as the pacing suite
    result=page.evaluate('''() => {
     const fire=(str)=>document.querySelector('[data-do="'+str+'"]').click();
     const end=game.time+20;
     while(game.time<end&&!game.result){
      const rows=[...new Set([...game.danger(),...game.enemies.map(e=>e.row),0,1,2,3,4])];
      for(let c=0;c<5;c++)for(const r of rows)if(game.gold>=45&&!game.has(r,c)){fire('cell:'+(r*7+c));break}
      if(game.enemies.length>=4&&game.charge>=100)fire('power');
      for(let n=0;n<24&&!game.result;n++)game.tick();
     }
     drain();hud();render();return [game.result,game.lives];
    }''')
    if lv==7 and frame==1:screenshot('late'+str(side))
    if result[0]:break
   assert result[0]=='win',(side,lv,result);page.wait_for_selector('body[data-screen=win]');print(side,lv,result,flush=True)
   completed.add((side,lv))
   assert page.evaluate('progress.stars[side][level]')==result[1]
   assert page.evaluate('openCities()')==(side>0 or lv==7)
   if lv==7:
    screenshot('ending'+str(side));click('factions')
    assert page.locator('[data-do="side:2"]').is_enabled()
   else:click('advance')
 assert completed=={(f,c) for f in range(3) for c in range(8)}
 page.reload();page.wait_for_selector('#book[data-loaded=yes]')
 assert page.evaluate('progress.stars.flat().every(v=>v>0) && openCities() && progress.mute')
 print(len(completed),'unique battles; saved all campaign endings',errors);assert not errors;b.close()
