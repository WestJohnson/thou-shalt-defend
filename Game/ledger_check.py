"""Exercise the field ledger through real controls. Fixtures for late hands are labelled separately."""
from pathlib import Path
import argparse,hashlib,json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url');parser.add_argument('--short',action='store_true')
parser.add_argument('--movie',action='store_true')
args=parser.parse_args();file=root/'Defend.html';failures=[];matrix=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    views=[(667,375,False),(932,430,True),(1024,768,False),(1440,900,False),(375,667,False),(874,402,False)]
    for w,h,quiet in (views[:1] if args.short else views):
        touch=w<1200;vp=dict(width=w,height=h)
        opt=dict(pw.devices['iPhone 13']) if touch else {}
        opt.update(viewport=vp,screen=vp,device_scale_factor=1,reduced_motion='reduce' if quiet else 'no-preference')
        p=browser.new_page(**opt);p.set_default_timeout(12500)
        p.on('pageerror',lambda e:failures.append(str(e)))
        p.on('console',lambda m:failures.append(m.text[:160]) if m.type=='error' else None)
        p.on('requestfailed',lambda r:failures.append(r.failure))
        p.add_init_script('window.shifts=0;new PerformanceObserver(z=>{for(const e of z.getEntries())if(!e.hadRecentInput)shifts+=e.value}).observe({type:"layout-shift",buffered:true})')
        response=p.goto(args.url or file.as_uri(),timeout=50000);assert response.status==200
        rev=hashlib.sha256(response.body() if args.url else file.read_bytes()).hexdigest()
        out=root/'QA/Live'/('ledger-'+rev[:10])/str(w);out.mkdir(parents=True,exist_ok=True)
        p.wait_for_selector('#book[data-loaded=yes]');assert p.evaluate('[innerWidth,innerHeight]')==[w,h]
        def key(s):return p.locator('[data-do="'+s+'"]').first
        def tap(s):
            key(s).tap() if touch else key(s).click();p.wait_for_function('!busy')
        def shot(tag):
            p.wait_for_timeout(290);p.screenshot(path=out/(tag+'.png'),scale='css')
            bad=p.evaluate('''()=>[...document.querySelectorAll('.fieldNotes,#tip,.noteTitle,.track,#notification.show,.panel,.ledgerStats,.ledgerEffect,.moreInfo,.waveHead')].filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)).map(e=>[e.className,e.id,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])''')
            assert not bad,(w,tag,bad)
        record=args.movie and w==667
        if record:
            from recording import Capture
            tap('news');p.wait_for_function('sound.state==="running"')
            movie=Capture(p,out/('ledger-'+rev[:10]+'.mp4'));p.wait_for_timeout(2100)
            tap('return:title');p.wait_for_timeout(740)
        tap('factions');tap('difficulty:hard');tap('side:1');tap('ready');p.evaluate('async()=>{level=1;await ready()}');tap('select:2');shot('oak')
        assert '15' in p.locator('#tip').inner_text() and '0.95' in p.locator('#tip').inner_text()
        assert p.locator('[role=progressbar][aria-label="Wave arrivals"]').count()==1,'No accessible wave indicator'
        assert p.locator('#waves').inner_text()=='3 waves' and p.locator('.waveLeg').count()==3
        assert p.evaluate('shifts')<=.1
        assert p.evaluate('''()=>{const f=document.querySelector('.fieldNotes').getBoundingClientRect(),b=document.querySelector('[data-do="cell:34"]').getBoundingClientRect();return innerWidth>innerHeight ? f.y>=b.bottom-.5 : f.right<=b.x+.5}''')
        born=p.evaluate('''()=>document.querySelector('.fieldNotes').getAnimations({subtree:true}).map(a=>[a.animationName,a.currentTime])''')
        assert bool(born)!=quiet,(w,born)
        if record:p.wait_for_timeout(1050)
        tap('select:1');shot('rune');assert 'Offerings' in p.locator('#tip').inner_text()
        tap('insight');shot('details');assert p.get_by_role('dialog').is_visible()
        assert p.evaluate('game.time===0 && game.gold===140')
        if record:p.wait_for_timeout(1300)
        p.keyboard.press('Escape');assert p.evaluate('document.activeElement.dataset.do')=='insight'
        tap('cell:28');tap('select:2');tap('cell:12');tap('cell:12');tap('cell:12');shot('promote')
        assert 'Oak upgraded' in p.locator('#notification').inner_text()
        tap('sell');shot('sell');assert p.get_by_role('button',name='Cancel sale').is_visible()
        gold=p.evaluate('game.gold');tap('cancelSale');assert p.evaluate('game.gold')==gold and key('insight').is_visible()
        tap('start');p.wait_for_function('game.time>3.86');shot('wave')
        assert p.locator('#waves').inner_text()=='Wave 1 / 3'
        assert int(p.get_by_role('progressbar').get_attribute('aria-valuenow'))>0
        tap('orders');shot('orders');tap('lane:2')
        if record:p.wait_for_timeout(1050)
        tap('order:guard')
        if record:p.wait_for_function('game.time>10')
        tap('pause');shot('pause')
        if record:
            p.wait_for_timeout(680);tap('levels');p.wait_for_timeout(500)
            bounds=p.get_by_role('slider',name='Music').bounding_box()
            p.touchscreen.tap(bounds['x']+bounds['width']*.5,bounds['y']+bounds['height']*.5)
            p.wait_for_timeout(1750);tap('levelsDone');p.wait_for_timeout(410)
        p.keyboard.press('Escape');assert p.evaluate('document.activeElement.dataset.do')=='pause'
        p.wait_for_function('game.time>6.4');shot('action')
        if record:
            p.wait_for_timeout(2300);tap('pause');movie.stop()
        if not args.url and w in (667,874,932,1440):
            # Day/night and the full roster, separately from the real play above.
            if w==874:
                # Browser emulation alone reports zero safe-area insets. Reserve the
                # landscape gutters seen in the Simulator before checking the type.
                p.add_style_tag(content='#book.inBattle{--gutter:62px!important}')
            for s in range(3):
                p.evaluate('async s=>{side=s;level=7;await ready()}',s)
                assert p.locator('.waveLeg').count()==5
                for i in range(8):
                    tap('select:'+str(i));assert p.evaluate('''()=>['#tip','.ledgerStats','.ledgerEffect','.noteTitle'].every(q=>{const e=document.querySelector(q);return e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1})'''),(w,s,i)
                    if w==874:
                        gap=p.evaluate('''()=>document.querySelector('.moreInfo').getBoundingClientRect().left-document.querySelector('.ledgerStats span:last-child').getBoundingClientRect().right''')
                        assert gap>=4,('HP under Details',w,s,i,gap)
                        if i==1:shot('fixture-inset-'+str(s))
                if s==2:shot('fixture-night')
        assert not failures,failures
        matrix.append(dict(w=w,h=h,touch=touch,reduced=quiet,animations=born,build=rev,url=p.url));print(w,rev[:10],'ledger, wave, promotion, menus and focus OK',flush=True);p.close()
    browser.close()
    (out.parent/'evidence.json').write_text(json.dumps(matrix,indent=2))
