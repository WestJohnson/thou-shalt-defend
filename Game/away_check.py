"""Pause when away: default pauses a hidden tab; off keeps the battle running.

Hide is emulated by overriding document.hidden / visibilityState and dispatching
visibilitychange. That is the listener the game actually uses. Playwright's page
stays painted, so requestAnimationFrame still fires and the hidden branch of
frame() runs in real time; a setInterval catch-up covers a truly frozen rAF.
Page.setWebLifecycleState('frozen') is not used: it suspends the page's JS, so
it cannot show mid-hide advancement, and Chrome often rejects it on a focused target.
"""
from hashlib import sha256
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
file=root/'Defend.html'
KEY='tsd.holywell.1.away'

def fits(p):
    return p.evaluate('''()=>{const d=document.querySelector('[role=dialog]');
      if(!d||d.clientHeight<d.scrollHeight-1)return false;
      return [...d.querySelectorAll('button,input')].every(b=>{const r=b.getBoundingClientRect();
        return Math.min(r.width,r.height)>=43.9&&r.x>=-0.5&&r.y>=-0.5&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5
          &&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})}''')

def hide_js(hidden):
    return '''(hidden)=>{
      Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
      Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>hidden?'hidden':'visible'});
      document.dispatchEvent(new Event('visibilitychange'));
    }'''

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    report={}
    # --- phone: default pause, persistence, background catch-up ---
    phone=dict(pw.devices['iPhone 13']);phone.update(viewport=dict(width=667,height=375),device_scale_factor=1)
    ctx=browser.new_context(**phone)
    p=ctx.new_page();p.set_default_timeout(20000);errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    res=p.goto(file.as_uri(),timeout=60000);assert res.status==200
    build=sha256(file.read_bytes()).hexdigest()
    out=root/'QA'/'Live'/('away-'+build[:10]);out.mkdir(parents=True,exist_ok=True)
    touch=True
    def tap(k):
        el=p.locator(f'[data-do="{k}"]:visible').first
        el.tap() if touch else el.click();p.wait_for_function('!busy')
    def switch():return p.get_by_role('switch',name='Pause when away')
    p.evaluate('(k)=>localStorage.removeItem(k)',KEY)
    p.reload();p.wait_for_selector('#book[data-loaded=yes]')
    tap('levels')
    assert switch().get_attribute('aria-checked')=='true'
    assert p.evaluate('(k)=>localStorage.getItem(k)',KEY) is None
    box=switch().bounding_box();assert box and min(box['width'],box['height'])>=43.9,box  # 44px CSS; subpixel layout can report 43.99998
    assert fits(p),'volume dialog overflows at 667×375'
    p.wait_for_timeout(320)
    p.screenshot(path=out/'667x375-on.png',scale='css')
    p.evaluate('(k)=>localStorage.setItem(k,"garbage")',KEY)
    p.reload();p.wait_for_selector('#book[data-loaded=yes]');tap('levels')
    assert switch().get_attribute('aria-checked')=='true','invalid away pref must stay on'
    tap('levelsDone')
    tap('factions');tap('side:0');tap('ready');tap('start')
    p.wait_for_function('game.time>0.4')
    frozen=p.evaluate('game.time')
    p.evaluate('window.dispatchEvent(new Event("blur"))')
    p.wait_for_function('phase==="pause"')
    p.wait_for_timeout(250)
    assert p.evaluate('game.time')==frozen,'blur should pause by default'
    tap('resume:play');p.wait_for_function('phase==="play"')
    p.evaluate(hide_js(True),True)
    p.wait_for_function('phase==="pause"')
    held=p.evaluate('game.time');p.wait_for_timeout(400)
    assert p.evaluate('game.time')==held and p.evaluate('sound?.state')=='suspended','hide should freeze and suspend'
    p.evaluate(hide_js(False),False)
    tap('levels')
    (switch().tap() if touch else switch().click())
    assert switch().get_attribute('aria-checked')=='false'
    assert p.evaluate('(k)=>localStorage.getItem(k)',KEY)=='false'
    p.wait_for_timeout(320)
    p.screenshot(path=out/'667x375-off.png',scale='css')
    tap('levelsDone');tap('resume:play')
    p.reload();p.wait_for_selector('#book[data-loaded=yes]');tap('levels')
    assert switch().get_attribute('aria-checked')=='false','away pref did not persist'
    assert fits(p)
    tap('levelsDone')
    tap('factions');tap('side:0');tap('ready');tap('start')
    p.wait_for_function('game.time>4 && game.enemies.length>0')
    before=p.evaluate('''()=>{const e=game.enemies[0];return {t:game.time,uid:e.uid,x:e.x,speed}}''')
    p.evaluate('window.__t0=performance.now();window.__g0=game.time;window.__uid=game.enemies[0].uid;window.__x=game.enemies[0].x')
    p.evaluate(hide_js(True),True)
    p.wait_for_timeout(300)
    assert p.evaluate('phase==="play" && modal.hidden'),'off should not open pause'
    p.wait_for_timeout(2700)
    mid=p.evaluate('''()=>({phase,advanced:game.time-window.__g0,fx:fx.length,audio:sound&&sound.state})''')
    assert mid['phase']=='play' and mid['audio']!='suspended',mid
    p.evaluate(hide_js(False),False)
    caught=p.evaluate('''()=>{const e=game.enemies.find(x=>x.uid===window.__uid);
      return {wall:(performance.now()-window.__t0)/1000,advanced:game.time-window.__g0,speed,
        x:e&&e.x,from:window.__x,phase,fx:fx.length,audio:sound&&sound.state,paused:!modal.hidden}}''')
    assert caught['phase']=='play' and not caught['paused'],caught
    assert caught['audio']!='suspended',caught
    expect=caught['wall']*caught['speed']
    assert abs(caught['advanced']-expect)<0.45,(caught,before)
    assert caught['x'] is not None and caught['x']<caught['from']-0.35,caught
    assert caught['fx']<80,caught
    # 2× must scale the same catch-up.
    tap('speed');assert p.evaluate('speed')==2
    p.evaluate('window.__t0=performance.now();window.__g0=game.time')
    p.evaluate(hide_js(True),True)
    p.wait_for_timeout(1200)
    p.evaluate(hide_js(False),False)
    fast=p.evaluate('''()=>({wall:(performance.now()-window.__t0)/1000,advanced:game.time-window.__g0,speed,phase})''')
    assert fast['phase']=='play' and fast['speed']==2
    assert abs(fast['advanced']-fast['wall']*2)<0.45,fast
    # Native host calls suspendBattle itself. That path still pauses.
    running=p.evaluate('game.time')
    p.evaluate('suspendBattle()')
    p.wait_for_function('phase==="pause"')
    p.wait_for_timeout(300)
    assert p.evaluate('game.time')==running and p.evaluate('sound.state')=='suspended'
    tap('resume:play');p.wait_for_function('phase==="play" && sound.state==="running"')
    # Battle can end while hidden: no pause dialog. The victory beat holds until the
    # player returns, so they see the celebration, then the result screen opens.
    p.evaluate(hide_js(True),True)
    p.evaluate('game.enemies.length=0;game.next=game.plan.length')
    p.wait_for_function('phase==="victory"',timeout=20000)
    p.wait_for_timeout(800)
    held=p.evaluate('({phase,t:Victory.report().t,dialog:!modal.hidden})')
    assert held['phase']=='victory' and held['t']==0 and not held['dialog'],held
    p.evaluate(hide_js(False),False)
    p.wait_for_function('document.body.dataset.screen==="win"',timeout=20000)
    assert p.evaluate('phase')=='win' and p.evaluate('modal.hidden')
    assert not errors,errors
    report['phone']=dict(build=build,defaultPaused=True,caught=caught,fast=fast,errors=errors)
    print('phone',json.dumps(report['phone']),flush=True)
    p.close();ctx.close()

    # --- mouse: keyboard operates the switch, dialog fits ---
    ctx=browser.new_context(viewport=dict(width=1440,height=900),device_scale_factor=1)
    p=ctx.new_page();p.set_default_timeout(20000);errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.goto(file.as_uri(),timeout=60000);p.wait_for_selector('#book[data-loaded=yes]')
    touch=False
    def tap(k):
        el=p.locator(f'[data-do="{k}"]:visible').first
        el.click();p.wait_for_function('!busy')
    tap('levels')
    p.locator('#level-master').focus()
    for _ in range(3):p.keyboard.press('Tab')
    assert 'awayToggle' in (p.evaluate('document.activeElement.className') or ''),'Tab did not reach the switch'
    p.keyboard.press('Space')
    assert switch().get_attribute('aria-checked')=='false'
    p.keyboard.press('Enter')
    assert switch().get_attribute('aria-checked')=='true'
    box=switch().bounding_box();assert box and min(box['width'],box['height'])>=43.9,box  # 44px CSS; subpixel layout can report 43.99998
    assert fits(p),'volume dialog overflows at 1440×900'
    p.wait_for_timeout(320)
    p.screenshot(path=out/'1440x900-on.png',scale='css')
    assert not errors,errors
    report['mouse']=dict(keyboard=True,box=box,errors=errors)
    print('mouse',report['mouse'],flush=True)
    p.close();ctx.close()

    # --- larger phone screenshot ---
    wide=dict(pw.devices['iPhone 13']);wide.update(viewport=dict(width=932,height=430),device_scale_factor=1)
    ctx=browser.new_context(**wide)
    p=ctx.new_page();p.set_default_timeout(20000);errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.goto(file.as_uri(),timeout=60000);p.wait_for_selector('#book[data-loaded=yes]')
    touch=True
    def tap(k):
        el=p.locator(f'[data-do="{k}"]:visible').first
        el.tap();p.wait_for_function('!busy')
    tap('levels')
    box=switch().bounding_box();assert box and min(box['width'],box['height'])>=43.9 and switch().get_attribute('aria-checked')=='true',box
    assert fits(p),'volume dialog overflows at 932×430'
    p.wait_for_timeout(320)
    p.screenshot(path=out/'932x430-on.png',scale='css')
    assert not errors,errors
    report['large']=dict(box=box,errors=errors)
    print('large',report['large'],flush=True)
    (out/'report.json').write_text(json.dumps(report,indent=2,default=str))
    print('shots',out,flush=True)
    p.close();ctx.close();browser.close()
