"""Check the menu hit regions and the whole campaign path at phone sizes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,hashlib
tag=hashlib.sha256((Path(__file__).resolve().parent/'Defend.html').read_bytes()).hexdigest()[:8]
os.chdir(Path(__file__).parent); out=Path('QA/Live');out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome');errors=[]
    for w,h in [(667,375),(932,430),(812,375)]:
        p=b.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True,device_scale_factor=2)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(Path('Defend.html').resolve().as_uri());p.wait_for_selector('#book[data-loaded=yes]')
        def tap(action):
            p.locator('[data-do="'+action+'"]').first.tap();p.wait_for_function('!busy')
        def check(view):
            p.wait_for_timeout(680)
            assert p.evaluate("()=>Array.from(document.querySelectorAll('#book button:not([disabled])')).filter(n=>n.offsetWidth&&!n.closest('[inert]')).every(n=>{let r=n.getBoundingClientRect();return Math.min(r.height,r.width)>=43.95&&r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&n.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))})"),(w,view)
            p.screenshot(path=out/f'menu-{tag}-{w}-{view}.png',scale='css')
        check('title');tap('help');check('rules');assert 'Orders' in p.locator('.help').inner_text()
        tap('return:title');tap('factions');check('oath')
        assert p.locator('.banner:disabled').count()==1 and p.locator('.banner .pole').count()==3
        tap('side:0');check('route');assert p.locator('.chapter:disabled').count()==7 and p.locator('.episodes .trail').count()==1
        tap('ready');tap('pause');check('pause');tap('map')
        p.evaluate('progress.stars[0]=[1,2,3,3,3,1,2,3];map()');p.wait_for_function('!busy')
        for i in range(8):
            tap('level:'+str(i));assert p.locator('.chapter[aria-current=step]').get_attribute('data-do')=='level:'+str(i)
        check('completed');tap('ready');p.evaluate('game.lives=3;game.result="win";phase="play"')
        p.wait_for_selector('body[data-screen=win]');check('win');p.close();print(w,'menu targets and chapters pass')
    b.close();assert not errors,errors
