"""Test actual slider input, the signal going to the speakers, and return to the paused wave."""
from hashlib import sha256
from pathlib import Path
import argparse,json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1];file=root/'Defend.html'
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--url');parser.add_argument('--short',action='store_true');args=parser.parse_args()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    for width,height in ([(667,375)] if args.short else [(667,375),(1440,900),(375,667)]):
        touch=width!=1440;errors=[];opt=dict(pw.devices['iPhone 13']) if touch else {}
        opt.update(viewport=dict(width=width,height=height),device_scale_factor=1)
        p=browser.new_page(**opt);p.set_default_timeout(9000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        p.add_init_script('''const wire=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(to,...rest){
          if(to===this.context.destination){const m=this.context.createAnalyser();m.fftSize=4096;wire.call(this,m);
           window.peak=()=>{const a=new Float32Array(m.fftSize);m.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))}}
          return wire.call(this,to,...rest)}''')
        res=p.goto(args.url or file.as_uri(),timeout=45000);assert res.status==200
        build=sha256(res.body() if args.url else file.read_bytes()).hexdigest();out=root/'QA/Live'/('levels-'+build[:10])/str(width);out.mkdir(parents=True,exist_ok=True)
        def tap(k):
            el=p.locator(f'[data-do="{k}"]:visible').first
            el.tap() if touch else el.click();p.wait_for_function('!busy')
        def slider(name):return p.get_by_role('slider',name=name,exact=True)
        def shot(k):
            p.wait_for_timeout(280);p.screenshot(path=out/(k+'.png'),scale='css')
            assert p.evaluate('''()=>{const d=document.querySelector('[role=dialog]');return d.clientHeight>=d.scrollHeight-1 && [...d.querySelectorAll('button,input')].every(b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)>=43.9 && r.x>=0 && r.y>=0 && r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})}'''),(width,k)
        def meter():
            # Sample a beat, not one analyser buffer which can land between score notes.
            p.wait_for_timeout(190)
            return p.evaluate("async()=>{let max=0;for(let i=0;i<10;i++){max=Math.max(max,peak());await new Promise(r=>setTimeout(r,52))}return max}")
        def values():return p.get_by_role('slider').evaluate_all('xs=>xs.map(x=>x.valueAsNumber)')
        p.wait_for_selector('#book[data-loaded=yes]');assert p.get_by_role('button',name='Sound settings').count()==1,'No volume settings from title'
        tap('levels');assert values()==[100,100,100]
        away=p.get_by_role('switch',name='Pause when away');assert away.get_attribute('aria-checked')=='true'
        box=away.bounding_box();assert box and min(box['width'],box['height'])>=43.9,(width,box)
        shot('default')
        music=slider('Music');sfx=slider('Effects');master=slider('Master');box=music.bounding_box()
        x=box['x']+box['width']*.5;y=box['y']+box['height']*.5
        if touch:p.touchscreen.tap(x,y)
        else:p.mouse.click(x,y)
        assert 48<=int(music.input_value())<=52,values()
        assert meter()>.0001,'No music preview'
        shot('mix')
        sfx.press('Home');master.press('ArrowLeft');music.press('Home');assert values()==[99,0,0]
        shot('quiet');p.keyboard.press('Escape');assert p.evaluate('document.activeElement.dataset.do')=='levels'
        p.reload();p.wait_for_selector('#book[data-loaded=yes]');tap('levels');assert values()==[99,0,0]
        tap('levelsDone');tap('factions');tap('levels');tap('levelsDone');tap('side:0');tap('ready');tap('start');p.wait_for_function('game.time>.4');silent=meter();assert silent<.00001,silent
        tap('pause');t=p.evaluate('game.time');tap('levels');music.press('End');shot('paused');tap('levelsDone');assert p.evaluate('phase==="pause" && game.time')==t
        tap('resume:play');music_only=meter();assert music_only>.0001,music_only
        tap('pause');tap('levels');master.press('Home');tap('levelsDone');tap('resume:play');zero=meter();assert zero<.00001,zero
        tap('pause');tap('levels');master.press('End');music.press('Home');sfx.press('End');tap('levelsDone');tap('resume:play');p.wait_for_timeout(380)
        tap('select:1');tap('cell:28');p.wait_for_timeout(55);effects_only=p.evaluate('peak()');assert effects_only>.0001,effects_only
        tap('pause');tap('levels');tap('sound');assert p.evaluate('progress.mute') and values()==[100,0,100]
        tap('sound');tap('levelsReset');assert values()==[100,100,100] and not errors,errors
        tap('levelsDone');tap('resume:play');assert meter()>.0001 and not errors,errors
        stats=dict(build=build,viewport=[width,height],touch=touch,silent=silent,musicOnly=music_only,masterOff=zero,effectsOnly=effects_only,errors=errors)
        (out/'report.json').write_text(json.dumps(stats,indent=2));print(stats,flush=True);p.close()
    browser.close()
