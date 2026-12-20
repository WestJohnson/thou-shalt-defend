"""Focused clean-profile gameplay and reflow check for the published or standalone game."""
import argparse, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url',default=(root/'Defend.html').as_uri())
parser.add_argument('--compact',action='store_true')
args=parser.parse_args()
errors=[]
local=(root/'Defend.html').as_uri()
local_rev=hashlib.sha256((root/'Defend.html').read_bytes()).hexdigest()[:10] if args.url==local else None
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    for w,h,touch in ([(667,375,True)] if args.compact else [(667,375,True),(1024,768,True),(1440,900,False)]):
        vp=dict(width=w,height=h)
        p=b.new_page(viewport=vp,screen=vp,has_touch=touch,is_mobile=touch,device_scale_factor=1)
        p.set_default_timeout(8000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda e:errors.append(e.text[:150]) if e.type=='error' else None)
        response=p.goto(args.url,timeout=35000)
        rev=local_rev or hashlib.sha256(response.body()).hexdigest()[:10]
        out=root/'QA/Live'/('choices-'+rev)/str(w);out.mkdir(parents=True,exist_ok=True)
        p.wait_for_selector('#book[data-loaded=yes]')
        def key(s):return p.locator('[data-do="'+s+'"]').first
        def tap(s):
            button=key(s)
            button.tap() if touch else button.click()
            p.wait_for_function('!busy')
        def shot(name):
            p.wait_for_timeout(240)
            p.screenshot(path=out/(name+'.png'),scale='css')
            if key('insight').count():
                assert not p.evaluate('''()=>{const tip=document.querySelector('#tip'),label=document.querySelector('#unitName');return tip.innerText.startsWith(label.innerText+' · ')}'''),(name,'duplicate tower label')
            if p.locator('.insight').count():
                assert p.evaluate('''()=>{const panel=document.querySelector('#modal .panel');return panel.scrollHeight<=panel.clientHeight+1&&panel.scrollWidth<=panel.clientWidth+1}'''),(name,'clipped details')
            issues=p.evaluate('''()=>[...document.querySelectorAll('button:not(:disabled)')].flatMap(b=>{
              if(b.closest('[inert]')||!b.offsetWidth||b.getClientRects().length===0)return [];
              const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
              return r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||!b.contains(document.elementFromPoint(x,y))||Math.min(r.height,r.width)<43.9?[[b.dataset.do,Math.round(r.width),Math.round(r.height)]]:[]
            })''')
            assert not issues,(name,issues)
        shot('title');tap('factions')
        assert p.get_by_role('button',name='Normal',exact=True,pressed=True).count()==1,'Missing default Normal'
        shot('factions');tap('difficulty:hard');tap('side:1')
        assert key('difficulty:hard').get_attribute('aria-pressed')=='true'
        shot('map');tap('ready');assert p.evaluate('game.difficulty')=='hard'
        tap('select:1');shot('rune')
        assert 'offering' in p.locator('#tip').inner_text().lower()
        before=p.evaluate('[game.gold,game.time,slot]');tap('insight');shot('rune-details')
        txt=p.get_by_role('dialog').inner_text().lower()
        assert all(k in txt for k in ('16','4','5','offering')),txt
        assert p.evaluate('[game.gold,game.time,slot]')==before
        tap('resume:ready');tap('cell:28');assert p.evaluate('game.towers[0].id')==22
        # Chapter 1: upgrades are locked and say so instead of quoting a price.
        tap('cell:28');assert 'chapter 2' in p.locator('#notification').inner_text() and p.evaluate('game.towers[0].rank')!=2
        assert 'chapter 2' in key('cell:28').get_attribute('aria-label')
        # Labelled fixture: jump straight to chapter 2 (the real unlock path needs a full win).
        p.evaluate('async()=>{level=1;await ready()}');tap('select:1');tap('cell:28');assert p.evaluate('game.towers[0].id')==22
        notice=p.locator('#notification')
        tap('cell:28');assert '★ 2' in notice.inner_text() and '35' in notice.inner_text() and 'tap again' in notice.inner_text()
        tap('cell:28');assert 'Rune upgraded' in notice.inner_text() and '3s' in notice.inner_text()
        assert p.evaluate('[game.gold,game.towers[0].rank,game.towers[0].cd]')==[70,2,3]
        assert 'Level 2' in key('cell:28').get_attribute('aria-label')
        shot('promoted')
        tap('insight');shot('upgraded-details');live=p.locator('.insight .live').inner_text()
        assert '+4' in live and '1 at ★ Level 2' in live
        tap('resume:ready')
        tap('select:2');tap('cell:12');tap('cell:11');tap('cell:12');tap('cell:12')
        assert 'Need' in notice.inner_text() and p.evaluate('!game.has(1,5).rank && game.gold===0')
        tap('cell:28');assert 'max' in notice.inner_text().lower() and p.evaluate('game.gold===0')
        tap('sell');tap('cell:28');assert 'Level 2' not in key('cell:28').get_attribute('aria-label')
        tap('cell:12');tap('cell:12');assert 'Oak upgraded' in notice.inner_text()
        tap('select:2');tap('start');p.wait_for_function('game.time>2.6');shot('veteran')
        assert 'Level 2' in key('cell:12').get_attribute('aria-label') and 'Level 2' not in key('cell:11').get_attribute('aria-label')
        tap('insight');t=p.evaluate('game.time')
        assert p.evaluate('''()=>document.querySelector('.insight .live').textContent.includes(Math.ceil(game.deck[slot][4]/((20+game.level*2)*game.tuning.hit))+' hits')'''),'Wrong tier in survival estimate'
        p.wait_for_timeout(180);assert p.evaluate('game.time')==t
        p.keyboard.press('Escape');p.wait_for_function('phase==="play" && game.time>'+str(t))
        p.wait_for_function('game.gold>=35');tap('cell:11');tap('cell:11')
        assert 'Oak upgraded' in notice.inner_text() and p.evaluate('game.towers.every(t=>t.rank===2)')
        shot('midwave-upgrade')
        tap('pause');tap('ready');assert p.evaluate('[game.difficulty,game.towers.length]')==['hard',0]
        assert 'Level 2' not in key('cell:11').get_attribute('aria-label')
        tap('pause');tap('map');tap('difficulty:easy');tap('ready');assert p.evaluate('game.difficulty')=='easy'
        p.reload(timeout=35000);p.wait_for_selector('#book[data-loaded=yes]');tap('factions')
        assert key('difficulty:easy').get_attribute('aria-pressed')=='true'
        tap('difficulty:normal');tap('side:0');tap('ready');assert p.evaluate('game.difficulty')=='normal'
        if not args.compact:
            # Late-campaign fixture, kept separate from the real inputs above.
            p.evaluate('async()=>{level=7;await ready()}');assert p.locator('#tray .card').count()==8
            rack='''()=>[...document.querySelectorAll('#tray .card')].map(b=>[b.offsetLeft,b.offsetWidth])'''
            mounts=p.evaluate(rack)
            for i in range(8):
                tap('select:'+str(i));tap('insight');assert p.get_by_role('dialog').is_visible()
                assert p.evaluate(rack)==mounts,(w,i,'toolbar moved under modal')
                assert p.evaluate('''()=>{const panel=document.querySelector('#modal .panel');return panel.scrollHeight<=panel.clientHeight+1&&[...panel.querySelectorAll('dt,dd')].every(e=>e.scrollWidth<=e.clientWidth+1)}'''),(w,i,'details overflow')
                if i==7:shot('storm')
                tap('resume:ready')
            shot('full-hand');tap('start');shot('playing')
            if touch:
                p.set_viewport_size(dict(width=h,height=w));shot('portrait')
        assert not errors,errors
        print(rev,w,h,'touch' if touch else 'mouse','modes, persistence, promotion, denial, sell, inspect, resume, restart, fit OK')
        p.close()
    b.close()
