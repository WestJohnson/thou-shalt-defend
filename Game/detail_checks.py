"""Input checks for dispatches and staged health readouts, separate from live play."""
from hashlib import sha256
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parent;file=root/'Defend.html';digest=sha256(file.read_bytes()).hexdigest();out=root/'QA/Live'/('details-'+digest[:10]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu']);rows=[];errors=[]
    for w,h in [(667,375),(932,430),(1440,900),(375,667)]:
        p=b.new_page(viewport=dict(width=w,height=h),has_touch=w<1200,is_mobile=w<1200,device_scale_factor=1,reduced_motion='reduce' if w==932 else 'no-preference');p.set_default_timeout(8500)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
        def go(k):
            el=p.locator(f'[data-do="{k}"]').first
            el.tap() if w<1200 else el.click();p.wait_for_function('!busy')
        def shot(k):
            p.wait_for_timeout(270);p.screenshot(path=out/f'{w}-{k}.png',scale='css')
            assert p.evaluate('''()=>[...document.querySelectorAll('.panel,.newsCopy,button')].every(e=>{if(e.closest('[inert]')||!e.offsetWidth)return true;const r=e.getBoundingClientRect();return r.x>=-0.6 && r.y>=-0.6 && r.right<innerWidth+.6 && r.bottom<innerHeight+.6 && (e.matches('button')?Math.min(r.width,r.height)>=43.9&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)):e.scrollHeight<=e.clientHeight+1)})'''),(w,k)
        p.goto(file.as_uri());p.wait_for_selector('#book[data-loaded=yes]');shot('title')
        assert p.get_by_role('button',name='Announcements',exact=True).count()==1
        go('news');shot('latest');assert 'Keyboard play' in p.get_by_role('dialog').inner_text() and p.get_by_role('tab',selected=True).inner_text()=='Latest'
        p.keyboard.press('ArrowRight');shot('earlier');assert 'Pause when away' in p.get_by_role('tabpanel').inner_text()
        p.keyboard.press('Escape');assert p.evaluate('document.activeElement.dataset.do')=='news'
        p.reload();p.wait_for_selector('#book[data-loaded=yes]');assert not p.locator('.unread').count()
        go('news');go('return:title');go('factions');go('side:0');go('ready');p.evaluate('async()=>{level=1;await ready()}');go('select:2');go('cell:12');go('cell:12');go('cell:12');go('start')
        # A deterministic damage excursion: the actual promoted model and renderer, frozen battle time.
        p.evaluate('''()=>{game.tick=()=>{};toast('');const a=game.towers[0];game.time=2;a.hp=a.max*.63;render()}''');shot('chip')
        assert p.evaluate('()=>{const v=poses.get(game.towers[0]);return reduced?v.trail===v.fraction:v.trail>v.fraction}')
        p.evaluate('game.time=2.6;render()');shot('settled')
        assert p.evaluate('()=>{const v=poses.get(game.towers[0]);return v.trail===v.fraction}')
        p.evaluate('game.time=3;game.towers[0].hp=game.towers[0].max*.13;render();game.time=3.6;render()');shot('low')
        p.evaluate('game.time=4;game.towers[0].hp=game.towers[0].max*.8;render()');shot('heal')
        result=p.evaluate('''()=>{const a=game.towers[0],v=poses.get(a);return [v.fraction,v.trail,a.rank,game.time]}''');assert result==[.8,.8,2,4],result
        rows.append([w,h,result]);p.close()
    b.close();assert not errors,errors;print('Announcements, keyboard, read state, staged health and healing:',rows)
    (out/'report.json').write_text(json.dumps(dict(build=digest,cases=rows,errors=errors),indent=2))
