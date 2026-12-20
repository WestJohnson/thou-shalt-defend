"""Closing beat, receipt reveal and the one-time upgrade lesson, through real taps/clicks/keys.

STAGED FIXTURE (clearly not real play): after the player places towers by tapping cells and taps
Start, the chapter's spawn plan is cut to two 1-HP invaders standing in front of the placed
shooters, gold is raised to place a full line, and lives are set to the star count under test.
The ordinary frame loop, Battle.tick, Theatre and the real input path then decide the battle.
"""
from pathlib import Path
import hashlib, json, os, sys
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).parent)
page=Path(os.getenv('PLAY','Defend.html')).resolve();rev=hashlib.sha256(page.read_bytes()).hexdigest()[:8]
out=Path('QA/Live')/('victory-'+rev);out.mkdir(parents=True,exist_ok=True)
report={'build':hashlib.sha256(page.read_bytes()).hexdigest(),'fixture':'STAGED: 2 weak invaders, raised gold, preset lives; real taps, real frame loop','runs':[]}
errors=[]
FIT='''()=>[...document.querySelectorAll('#screen button:not([disabled])')].filter(el=>{
 const r=el.getBoundingClientRect();return r.width&&(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||Math.min(r.width,r.height)<43.95||!el.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))
}).map(el=>el.dataset.do)'''
STAGE='''lives=>{ // STAGED FIXTURE, see module docstring
 const shooters=game.towers.filter(t=>t.role==='bolt');if(!shooters.length)throw Error('no shooter placed');
 const sample=game.plan[0];game.plan=game.plan.slice(0,shooters.length).map(p=>({...p,t:0}));game.next=game.plan.length;
 for(const t of shooters){game.spawn({...sample,row:t.row,boss:false});const e=game.enemies.at(-1);e.x=t.x+1.25;e.hp=1}
 game.lives=lives;
}'''
LOSE='''()=>{ // STAGED FIXTURE: one invader already at the gate with one life left
 game.plan=game.plan.slice(0,1).map(p=>({...p,t:0}));game.next=1;game.lives=1;
 game.spawn({...game.plan[0],row:4,boss:false});game.enemies.at(-1).x=.05;
}'''
WATCH='''()=>{window.__screens=[];window.__acts=[];
 new MutationObserver(()=>{const s=document.body.dataset.screen;if(__screens.at(-1)!==s)__screens.push(s)}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
 const h=handle;window.handle=a=>{__acts.push([a,phase]);return h(a)};}'''

def run(pw,b,name,w,h,touch=True,reduced=False,faction=0):
    if touch:
        o=pw.devices['iPhone 13'].copy();o.pop('default_browser_type',None)
        o.update(viewport=dict(width=w,height=h),screen=dict(width=w,height=h),device_scale_factor=2)
    else:o=dict(viewport=dict(width=w,height=h),device_scale_factor=1)
    if reduced:o['reduced_motion']='reduce'
    ctx=b.new_context(**o);p=ctx.new_page();p.set_default_timeout(9000)
    p.on('pageerror',lambda e:errors.append((name,str(e))))
    p.on('console',lambda m:errors.append((name,m.text[:200])) if m.type=='error' else None)
    rec={'name':name,'size':[w,h],'touch':touch,'reduced':reduced,'faction':faction}
    def press(k):
        loc=p.locator(f'[data-do="{k}"]').first
        loc.tap() if touch else loc.click()
        p.wait_for_function('!busy')
    def point(x,y):p.touchscreen.tap(x,y) if touch else p.mouse.click(x,y)
    def centre(sel):
        r=p.locator(sel).first.bounding_box();return r['x']+r['width']/2,r['y']+r['height']/2
    def battle(placements):
        p.evaluate('game.gold=4000')  # STAGED: enough to place a full test line
        for slot,cell in placements:
            press(f'select:{slot}');point(*centre(f'[data-do="cell:{cell}"]'))
        assert p.evaluate('game.towers.length')==len(placements),'taps did not place towers'
        press('start');p.evaluate(WATCH)
    def beat():
        p.wait_for_function('Victory.active',timeout=6000)
        return p.evaluate('({phase,screen:document.body.dataset.screen,receipt:!!document.querySelector(".receipt"),overlay:getComputedStyle($("victory")).display,towers:game.towers.length,gold:game.gold,cls:$("victory").className})')
    def settle(kind='win'):
        p.wait_for_function(f'phase==="{kind}"&&!busy',timeout=8000);p.wait_for_timeout(1300)
        return p.evaluate('Victory.report().last')
    p.goto(page.as_uri());p.wait_for_selector('#book[data-loaded=yes]')
    press('factions');press(f'side:{faction}');assert p.evaluate('level===0')
    press('ready')
    # Shooters in lanes 1-3, the blocker and collector behind: all salute with their own clips.
    battle([(0,1),(0,8),(0,15),(2,23),(1,28)])
    lives=2 if name.startswith('667') else 3
    p.evaluate(STAGE,lives)
    first=beat();rec['first']=first
    assert first['phase']=='victory' and not first['receipt'] and first['overlay']!='none',first
    # Stray taps in the first instants land on the overlay, never on a cell, the rack or Pause.
    cell=centre('[data-do="cell:30"]');pause=centre('[data-do="pause"]')
    assert p.evaluate('([x,y])=>!!document.elementFromPoint(x,y).closest("#victory")',list(cell))
    point(*cell);point(*pause)
    assert p.evaluate('Victory.active&&!Victory.report().last'),'early tap skipped or ended the beat'
    seals=p.evaluate('[...document.querySelectorAll("#victory .seals i.earned")].length')
    assert seals==lives,(seals,lives)
    frames=[]
    if not reduced:
        for t in (.12,.5,.85,1.2,1.5,1.85,2.25):
            try:p.wait_for_function(f'Victory.report().t>={t}',timeout=4000)
            except Exception:break
            info=p.evaluate('Victory.report()')
            if not info['active']:break
            f=out/f'{name}-beat-{info["t"]:.2f}.png';p.screenshot(path=f,scale='css');frames.append([round(info['t'],3),info['parts'],str(f.resolve())])
    else:
        p.wait_for_timeout(250);info=p.evaluate('Victory.report()')
        f=out/f'{name}-beat-{info["t"]:.2f}.png';p.screenshot(path=f,scale='css');frames.append([round(info['t'],3),info['parts'],str(f.resolve())])
        anim=p.evaluate('[getComputedStyle(document.querySelector("#victory .crest")).animationName,[...document.querySelectorAll("#victory .seals i.on")].length]')
        assert anim==['none',3],anim
    rec['frames']=frames
    last=settle();rec['natural']=last
    acts=p.evaluate('__acts');screens=p.evaluate('__screens')
    rec['screens']=screens
    assert not [a for a in acts if a[1]=='victory'],('input leaked during the beat',acts)
    assert p.evaluate('game.towers.length')==first['towers'] and p.evaluate('game.gold')==first['gold']
    assert screens[:2]==['victory','win'],screens
    assert last['won'] and last['lives']==lives and not last['skipped'],last
    lo,hi=(1.1,1.6) if reduced else (2.3,3.0)
    assert lo<=last['seconds']<=hi,('beat length',last)
    if not reduced:assert 'Attack' in last['clips'],('defenders did not salute with Attack',last)
    if reduced:assert max(f[1] for f in frames)==0,'particles in reduced motion'
    else:assert max(f[1] for f in frames)>10,'no coin shower'
    # Receipt: stars match lives, first clear lesson present and inside the page with the buttons.
    assert p.evaluate('document.querySelector(".trophy").getAttribute("aria-label")')==f'{lives} of 3 stars'
    assert p.evaluate('document.querySelector(".receipt").classList.contains("flourish")'),'first clear lacks its flourish'
    assert p.locator('.lesson').count()==1 and 'upgrades unlocked' in p.locator('.lesson').inner_text().lower()
    geo=p.evaluate('''()=>{const v=document.querySelector('.verdict').getBoundingClientRect(),l=document.querySelector('.lesson').getBoundingClientRect(),r=document.querySelector('.verdict .row').getBoundingClientRect(),s=document.querySelector('.verdict');
     return {lessonInside:l.top>=v.top-.5&&l.bottom<=r.top+.5,rowInside:r.bottom<=v.bottom+.5,overflow:s.scrollHeight-s.clientHeight,primary:document.querySelector('.verdict .row .primary').dataset.do}}''')
    rec['firstReceipt']=geo
    assert geo['lessonInside'] and geo['rowInside'] and geo['overflow']<=1 and geo['primary']=='advance',geo
    problems=p.evaluate(FIT);assert not problems,(name,'first receipt',problems)
    p.screenshot(path=out/f'{name}-receipt-first.png',scale='css');rec['receiptFirst']=str((out/f'{name}-receipt-first.png').resolve())
    # Replay: no lesson, no flourish. Skip the beat by tap (touch) or keyboard (mouse) on a cell.
    press('ready');battle([(0,1),(0,8)]);p.evaluate(STAGE,3);beat()
    p.wait_for_function('Victory.report().t>=.6')
    if touch:point(*centre('[data-do="cell:30"]'))
    else:p.keyboard.press('Escape' if w>1000 else 'Enter')
    last=settle();rec['skipped']=last
    assert last['skipped'] and last['seconds']<1.3,last
    assert not [a for a in p.evaluate('__acts') if a[1]=='victory'],'skip tap leaked to the field'
    assert p.locator('.lesson').count()==0,'lesson repeated on replay'
    # 2 → 3 stars is a new personal best (flourish); a 3 → 3 replay stays modest.
    flourish=p.evaluate('document.querySelector(".receipt").classList.contains("flourish")')
    assert flourish==(lives<3),('replay flourish',lives,flourish)
    problems=p.evaluate(FIT);assert not problems,(name,'replay receipt',problems)
    p.screenshot(path=out/f'{name}-receipt-replay.png',scale='css')
    # Defeat keeps a short, sombre beat: no seals, no shower, no fanfare classes.
    press('ready');battle([(1,0)]);p.evaluate(LOSE)
    lost=beat();assert 'lost' in lost['cls'],lost
    p.wait_for_function('Victory.report().t>=.4');p.screenshot(path=out/f'{name}-loss-beat.png',scale='css')
    assert p.evaluate('Victory.report().parts')==0 and p.locator('#victory .seals').count()==0
    last=settle('lose');rec['loss']=last
    assert not last['won'] and .9<=last['seconds']<=1.4,last
    problems=p.evaluate(FIT);assert not problems,(name,'loss receipt',problems)
    # The lesson belongs to chapter 1 only: a first clear of chapter 2 shows none.
    press('map');press('level:1');press('ready');battle([(0,1)]);p.evaluate(STAGE,3);beat()
    last=settle();assert p.locator('.lesson').count()==0,'lesson outside chapter 1'
    problems=p.evaluate(FIT);assert not problems,(name,'chapter 2 receipt',problems)
    report['runs'].append(rec);ctx.close();print(name,'OK',json.dumps({k:rec[k] for k in ('natural','skipped','loss')}),flush=True)

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu']);report['browser']=b.version
    only=sys.argv[1:]
    for args in [('667-touch',667,375,True,False,0),('932-touch',932,430,True,False,1),('1440-mouse',1440,900,False,False,0),('667-reduced',667,375,True,True,0)]:
        if only and args[0] not in only:continue
        run(pw,b,*args)
    b.close()
report['errors']=errors;(out/'report.json').write_text(json.dumps(report,indent=2))
print('report',(out/'report.json').resolve(),'errors',errors[:4]);assert not errors
