"""Stage one controlled salvo per faction in the actual battlefield; not a campaign run."""
from pathlib import Path
import hashlib
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
file=root/'Defend.html';rev=hashlib.sha256(file.read_bytes()).hexdigest()[:8]
out=root/'QA/Live'/('folio-'+rev);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu']); errors=[]
    p=browser.new_page(viewport={'width':932,'height':430},has_touch=True,device_scale_factor=2)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(file.as_uri());p.wait_for_selector('#book[data-loaded=yes]')
    p.evaluate('''()=>{progress.mute=true;window.seenFlight=new Set;window.seenHit=new Set;
      for(const [key,set] of [['draw',seenFlight],['hit',seenHit]]){
       const fn=Flights[key];Flights[key]=function(id,...args){fn(id,...args);set.add(id)}
      }}''')
    for s in range(3):
        p.evaluate('''async s=>{side=s;level=7;await ready();game.gold=2000;
          [0,3,5,6,7].forEach((slot,row)=>{if(!game.place(slot,row,0))throw Error('Cannot deploy');
            game.spawn({...game.plan[0],row});game.enemies.at(-1).x=7.2});
          game.has(4,0).timer=.29;
          handle('start');phase='fixture';toast('');window.frameAt=n=>{while(game.time<n)game.tick();drain();hud();render()};frameAt(.15);toast('')}''',s)
        p.wait_for_timeout(270)
        for label,t in [('salvo',.58),('impact',1.055),('return',1.24)]:
            p.evaluate('t=>frameAt(t)',t)
            p.screenshot(path=out/f'{s}-{label}.png')
        p.evaluate('''()=>{game.shots=[];game.enemies=[];game.towers=[];fx=[];
          const special=game.plan.find(v=>v.type===5&&!v.boss&&v.id===[37,13,19][side]);if(!special)throw Error('missing specialist');
          game.place(2,1,0);game.spawn({...special,row:1});const e=game.enemies[0];e.x=1.99;e.timer=.09;
          drain();render();frameAt(1.39);
          // A second defender behind the front line is in reach too. The visual
          // must hit the same (rightmost) tower selected by Battle.tick().
          game.gold=500;game.place(2,1,1);e.timer=.08;
          let point;const draw=Flights.draw;
          try{Flights.draw=(id,x,...rest)=>{if(id===e.id)point=x;draw(id,x,...rest)};
            Flights.counter(e,game,x=>x,r=>r,60);
          }finally{Flights.draw=draw}
          const front=game.has(1,1);if(!(point>=front.x&&point<e.x))throw Error('Return shot crosses its victim');
          frameAt(1.49);if(!front.hit)throw Error('Expected front defender to be hit');
        }''')
    observed=p.evaluate('()=>[...new Set(rosters.flat().filter(d=>!["wall","medic","income"].includes(d[2])).map(d=>d[0]))]')
    shots,hits=p.evaluate('[[...seenFlight],[...seenHit]]');print('drawn',shots,'impact',hits,'errors',errors,out)
    assert set(observed)|{13,19,37}==set(shots)==set(hits) and len(observed)==15 and not errors
    browser.close()
