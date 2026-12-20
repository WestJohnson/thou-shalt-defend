"""Focused review of the illustrated campaign book and live attacks. No persistent profile."""
from pathlib import Path
import hashlib, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
page=root/'Defend.html'; rev=hashlib.sha256(page.read_bytes()).hexdigest()[:8]
out=root/'QA/Live'/('folio-'+rev);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu']);errors=[]
    for w,h in [(667,375),(932,430)]:
        opts=pw.devices['iPhone 13'].copy();opts.pop('default_browser_type',None)
        opts.update(viewport=dict(width=w,height=h),screen=dict(width=w,height=h),device_scale_factor=2)
        p=b.new_page(**opts);p.set_default_timeout(6000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:100]) if m.type=='error' else None)
        p.on('request',lambda r:errors.append(r.url[:60]) if r.url.startswith('http') else None)
        def tap(k):
            p.locator(f'[data-do="{k}"]').first.tap();p.wait_for_function('!busy')
        def check(state):
            p.wait_for_timeout(820 if state.startswith('guide') else 415)
            problems=p.evaluate('''()=>[...document.querySelectorAll('#screen button:not([disabled])')].filter(el=>{
             const r=el.getBoundingClientRect();return r.width && (r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||Math.min(r.width,r.height)<43.95||!el.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))
            }).map(el=>el.dataset.do)''')
            p.screenshot(path=out/f'{w}-{state}.png',scale='css');assert not problems,(state,problems)
        def text():return p.locator('#screen').inner_text().lower()
        def result(stars):
            p.evaluate('n=>{game.lives=n;game.result=n?"win":"lose";phase="play"}',stars)
            p.wait_for_function('()=>["win","lose"].includes(phase)&&!busy')
        p.goto(page.as_uri());p.wait_for_selector('#book[data-loaded=yes]');check('title')
        assert p.get_by_role('button',name='Field guide').count()==1,'Missing field guide'
        tap('guide');check('guide');assert 'holy water sprinkler' in text()
        p.evaluate('''()=>{window.pageTurns=0;const enter=Theatre.enter;
          Theatre.enter=(...args)=>{pageTurns++;return enter(...args)}}''')
        tap('leaf:2');assert p.evaluate('pageTurns===0'),'Reloaded the scene on a same-faction inspection'
        assert p.evaluate('getComputedStyle(document.querySelector(".showcase")).backgroundImage!=="none"'),'Missing faction cloth'
        for s in range(3):
            tap(f'volume:{s}')
            for j in range(8):
                tap(f'leaf:{j}'); expected=p.evaluate('([s,j])=>rosters[s][j][0]',[s,j]);assert p.evaluate('names[rosters[guideSide][leaf][0]]').lower() in text()
                assert p.evaluate('id=>holyWellTrace().actors.filter(a=>a.id===id&&a.draws&&a.kind==="menu").length===2',expected)
                if j==7:check('guide-'+str(s))
        tap('closeGuide');tap('factions');check('oaths');tap('side:0');check('map')
        assert 'cathedral bell' in text() and '3 waves' in text()
        tap('preview');assert 'cathedral bell' in text() and 'clear chapter 1' in text();tap('closeGuide')
        assert p.evaluate('document.activeElement.dataset.do==="preview"&&level===0')
        tap('guide');tap('leaf:3');assert 'clear chapter 1' in text();tap('closeGuide');tap('ready');result(2);check('recruit')
        assert 'new defender' in text() and 'cathedral bell' in text() and 'vespers' in text() and '70' in text()
        assert p.evaluate('holyWellTrace().actors.some(a=>a.id===12&&a.draws)')
        tap('inspect');assert 'cathedral bell' in text();tap('closeGuide');assert 'new defender' in text()
        tap('ready');result(1);check('replay');assert 'new defender' not in text() and 'best' in text() and p.evaluate('progress.stars[0][0]')==2
        tap('ready');result(3);assert 'new personal best' in text() and 'new defender' not in text()
        tap('advance');assert p.evaluate('game.deck[3][0]===12');result(0);check('loss');assert 'unlocked' not in text()
        tap('map');tap('factions');tap('title');check('resume');tap('continue');assert p.evaluate('side===0&&level===1')
        for j in (5,6,7):
            p.evaluate('async j=>{progress.stars[0]=stages.map((_,i)=>i<j?3:0);level=j;await ready()}',j)
            result(3);check('late-'+str(j))
            assert ('new campaign' if j==7 else p.evaluate('j=>stages[j+1][0]',j).lower()) in text()
            # Wide landmarks must sit inside the seal, not below an empty ring.
            assert p.evaluate('''()=>{
              const a=holyWellTrace().actors.find(a=>a.kind==='menu'&&a.draws);
              const ring=document.querySelector('.halo').getBoundingClientRect();
              return Math.abs(a.y-a.h/2+book.getBoundingClientRect().top-ring.y-ring.height/2)<ring.height*.12;
            }'''),(w,j,'misaligned prize')
        tap('side:2');assert 'free cities' in text();tap('factions');tap('side:0')
        tap('ready');result(2);assert 'new campaign' not in text()
        tap('factions');assert p.locator('[data-do="side:2"]').is_enabled();tap('side:2');check('cities')
        tap('ready');result(3);assert 'scientific instruments' in text()
        p.reload();p.wait_for_selector('#book[data-loaded=yes]');tap('continue');assert p.evaluate('side===2&&level===1')
        tap('guide');assert 'crossbow' in text();p.keyboard.press('Escape');p.wait_for_function('phase==="map"&&!busy')
        p.close();print(w,'guide, map, first win, replay, loss, continue, late and faction rewards OK')
    b.close();assert not errors,errors
