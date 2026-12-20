"""Probe through normal entry, real touch, focus return and shared game clock."""
from pathlib import Path
from hashlib import sha256
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parent;file=root/'Defend.html';digest=sha256(file.read_bytes()).hexdigest();out=root/'QA/Live';out.mkdir(exist_ok=True,parents=True);results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome');errors=[]
    for w,h in [(667,375),(932,430),(375,667),(768,432),(1440,810)]:
        p=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=2,reduced_motion='reduce' if w==932 else 'no-preference')
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(file.as_uri());p.wait_for_selector('#book[data-loaded=yes]')
        def tap(action):p.locator(f'[data-do="{action}"]').first.tap();p.wait_for_function('!busy')
        def snap(label):p.screenshot(path=out/f'orders-{digest[:8]}-{w}-{label}.png',scale='css')
        tap('factions');tap('side:0');tap('ready');tap('select:2');tap('cell:12');tap('start')
        p.wait_for_function('game.time>3.8');assert p.get_by_role('button',name='Field orders',exact=False).count()==1,'No field orders in live combat'
        # An order granted on a fractional tick must not advertise a bonus second.
        if w==667:
            labels=p.evaluate('''()=>{
              const trial=new Battle(1,7);
              while(trial.time<6.13)trial.tick();
              if(!trial.order('guard',3))throw Error('Guard refused');
              const first=orderStatus(trial);
              for(let i=0;i<60;i++)trial.tick();
              return [first,orderStatus(trial)];
            }''')
            assert labels==['Guard 4 · 10s','Guard 4 · 9s'],labels
        snap('available');tap('orders');clock=p.evaluate('game.time');p.wait_for_timeout(300);assert p.evaluate('game.time')==clock
        assert 'First Bell' in p.get_by_role('dialog').inner_text();assert 'Pincers' in p.get_by_role('dialog').inner_text()
        assert p.get_by_role('button',name='Choose lane 2, 1 enemy',exact=True,pressed=True).count()==1
        boxes=p.evaluate('''()=>{const sheet=document.querySelector('[role=dialog]');if(sheet.scrollHeight>sheet.clientHeight+1)throw Error('scroll');return [...sheet.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();if(r.width<43.95||r.height<43.95||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error(b.outerHTML);return [b.dataset.do,r.width,r.height]})}''')
        snap('choose');p.keyboard.press('Escape');assert p.evaluate('phase==="play" && !game.activeOrder && document.activeElement.dataset.do==="orders"')
        tap('orders');tap('lane:1');tap('order:rally');assert p.evaluate('game.activeOrder.kind==="rally" && game.activeOrder.row===1');p.wait_for_timeout(230);snap('rally')
        tap('orders');assert p.locator('[data-do="order:guard"]').count()==0;tap('dismiss')
        if w==667:
            tap('speed');p.wait_for_function('!game.activeOrder');tap('orders')
            assert 'Order spent' in p.get_by_role('dialog').inner_text();tap('dismiss')
            p.wait_for_function('game.wave===2');tap('orders');assert 'Crown Guard' in p.get_by_role('dialog').inner_text()
            tap('lane:4');tap('order:guard');assert p.evaluate('speed===2 && game.activeOrder.row===4')
        tap('pause');tap('ready');assert p.evaluate('!game.activeOrder')
        p.evaluate('async()=>{level=7;side=1;await ready()}');tap('start');p.evaluate('()=>{while(game.time<6)game.tick();drain();hud();render()}');snap('night');tap('orders');tap('lane:3');tap('order:guard');assert p.evaluate('game.activeOrder.kind==="guard" && game.activeOrder.row===3');p.wait_for_timeout(160);snap('guard')
        results.append(dict(view=[w,h],targets=boxes));print(w,'open, pause time, scout, cancel, order, reset, night guard OK',flush=True);p.close()
    browser.close();assert not errors,errors
assert sha256(file.read_bytes()).hexdigest()==digest
(out/f'orders-{digest[:8]}.json').write_text(json.dumps(dict(build=digest,sizes=results,errors=errors),indent=2))
