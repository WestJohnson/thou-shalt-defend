"""Review regressions exercise the shipped offline file in clean, shared storage."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

url = (Path(__file__).parent / os.getenv('PLAY','Defend.html')).resolve().as_uri()
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    context = b.new_context(viewport={'width':874,'height':402})
    evidence = Path(__file__).resolve().parent / 'QA'
    evidence.mkdir(exist_ok=True)
    first, stale = context.new_page(), context.new_page()
    for page in (first, stale):
        page.goto(url)
        page.wait_for_selector('#book[data-loaded=yes]')
    first.bring_to_front()
    result = first.evaluate('''async() => {
        await ready();game.place(0,0,0);game.spawn(game.plan[0]);game.charge=100;
        if(!game.power())throw Error('No power fired');drain();
        game.time=.815;render();const last=ctx.globalAlpha;
        game.time=1.2;render();const next=ctx.globalAlpha;
        // Read the defender itself on the WebGL layer before swap, never an opaque background.
        const alpha=()=>{
            const c=$('actors'),gl=c.getContext('webgl2'),d=c.width/book.clientWidth;
            const a=Theatre.report().actors.find(a=>a.kind==='defender');
            const bytes=new Uint8Array(20*20*4);
            gl.readPixels(Math.floor(a.x*d)-10,Math.floor(c.height-(a.y-a.h*.5)*d)-10,20,20,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
            return Math.max(...bytes.filter((_,i)=>i%4===3));
        };
        const onScreen=alpha();ctx.globalAlpha=.06;render();
        return [last,next,ctx.globalAlpha,onScreen,alpha()]
    }''')
    first.screenshot(path=evidence/(os.getenv('PREFIX','')+'after-power.png'))
    first.evaluate('progress.stars[0][0]=3;save()')
    assert stale.evaluate('JSON.parse(localStorage.getItem(key)).stars[0][0]')==3
    stale.bring_to_front()
    stale.locator('[data-do=sound]').click()
    stars=stale.evaluate('JSON.parse(localStorage.getItem(key)).stars[0][0]')
    assert first.evaluate('!progress.mute'), 'First tab must still have its old sound setting'
    # A victory from an older window must not revert the other tab's newer score or sound setting.
    stale.evaluate('progress.stars[0][0]=2;progress.stars[1][0]=2;save()')
    first.evaluate('progress.stars[0][1]=1;save()')
    first.bring_to_front();first.reload()
    merged = first.evaluate('[progress.stars[0][0],progress.stars[0][1],progress.stars[1][0],progress.mute]')
    print('merged stars and mute', merged)
    first.evaluate('localStorage.setItem(key,JSON.stringify({stars:[[0,0,0,0,0,0,0,3],[3,3,3,3,3,3,1.5,3]]}))')
    first.reload();first.locator('[data-do=factions]').click()
    locked=first.locator('[data-do="side:2"]').is_disabled()
    first.evaluate('localStorage.setItem(key,JSON.stringify({stars:[[],[3,1,1,1,2,3,2,1]]}))')
    first.reload();legit=first.evaluate('!!openCities()')
    b.close()
    print('opacity [power, next, dirty input, defender, dirty defender]', result, 'retained stars',stars,'invalid locked',locked,'legit unlocked',legit)
    assert result == [1,1,1,255,255], 'Power left the next frame translucent'
    assert stars == 3 and merged == [3,1,2,True], 'Stale save overwrote progress or mute'
    assert locked and legit, 'Unlock requires all eight legitimate clears on one side'
