"""1x, normal game entry, touch only. Record the actual browser viewport, not a model viewer."""
from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,os,sys,hashlib,subprocess
os.chdir(P(__file__).parent)
out=P('QA/Live');out.mkdir(exist_ok=True,parents=True)
html=P(os.getenv('PLAY','Defend.html')).resolve()
build_hash=hashlib.sha256(html.read_bytes()).hexdigest()
w,h=map(int,os.getenv('SIZE','932x430').split('x'));tag=os.getenv('TAG','first')
with sync_playwright() as pw:
    headed=os.getenv('FOREGROUND')=='1'
    browser=pw.chromium.launch(channel='chrome',headless=not headed,args=['--enable-gpu'])
    preset=pw.devices['iPhone 13'].copy();preset.pop('default_browser_type',None)
    preset.update(viewport={'width':w,'height':h},screen={'width':w,'height':h},device_scale_factor=2)
    from recording import Capture
    cap=None
    session=browser.new_context(**preset);p=session.new_page();errors=[];p.set_default_timeout(15000)
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
    p.on('request',lambda req:errors.append('network '+req.url[:60]) if req.url.startswith('http') else None)
    def tap(s):p.locator('[data-do="'+s+'"]').first.tap();p.wait_for_function('!busy')
    def snap(s):p.screenshot(path=out/(tag+'-'+s+'.png'),scale='css')
    try:
        p.goto(html.as_uri());p.wait_for_selector('#book[data-loaded=yes]');assert p.evaluate('innerWidth')==w
        print(p.evaluate('''()=>{const g=document.createElement('canvas').getContext('webgl2');return g&&[g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),!!window.DecompressionStream,!!crypto.subtle]}'''))
        snap('boot');tap('factions')
        # Full scripted purchases reproduce the original Easy run. The short
        # encounter exercises the default Normal game unless explicitly changed.
        mode=os.getenv('DIFFICULTY','easy' if 'run' in sys.argv else 'normal')
        if mode!='normal':tap('difficulty:'+mode)
        tap('side:0');tap('ready');snap('before');assert p.evaluate('game.difficulty')==mode
        if 'run' in sys.argv:
            # Record the actual holds and releases, then keep recording right through the result.
            cap=Capture(p,out/(tag+'.mp4'))
            def drag(card,cell):
                def center(key):
                    rect=p.locator('[data-do="'+key+'"]').bounding_box()
                    return [rect['x']+rect['width']/2,rect['y']+rect['height']/2]
                start=center('select:'+str(card));target=center('cell:'+str(cell))
                for i in range(10):
                    x,y=[a+(b-a)*i/9 for a,b in zip(start,target)]
                    cap.cdp.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',touchPoints=[dict(x=x,y=y,id=1)]))
                    p.wait_for_timeout(36)
                p.wait_for_timeout(270)
                cap.cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]));p.wait_for_timeout(225)
            drag(2,12);drag(0,28);drag(1,15)
        else:
            tap('select:2');tap('cell:12');tap('select:0');tap('cell:28');tap('select:1');tap('cell:15')
        snap('opening')
        assert p.evaluate('!!document.querySelector("canvas#actors")?.getContext("webgl2")'), 'Gameplay must use live GLBs in WebGL2'
        assert p.evaluate('game.towers.map(t=>t.id).join()')=='4,5,6';tap('start');assert p.evaluate('speed===1')
        samples=[]
        if 'movie' in sys.argv and 'run' not in sys.argv:
            p.wait_for_function('game.time>3.35');cap=Capture(p,out/(tag+'.mp4'))
        for t in [3.9,5.4,6.45,7.15,7.55,7.7,8.15,8.41,9.33,9.9,11.5,13.6]:
            p.wait_for_function('(t)=>game.time>=t',arg=t);
            if not cap:snap(str(t))
            samples.append(p.evaluate('window.holyWellTrace()'))
            if 'zoom' in sys.argv and t in (6.45,9.9):tap('lens')
            if 'run' in sys.argv and t==9.9:break
        if 'run' not in sys.argv:
            if cap:cap.stop()
            p.screenshot(path=out/(tag+'-retina.png'));tap('pause')
        trace={'browser':browser.version,'foreground':headed,'width':w,'height':h,'file':html.name,'sha256':build_hash,'difficulty':mode,'touch':True,'mobileUA':preset['user_agent'],'samples':samples,'errors':errors}
        if 'run' in sys.argv:
            # Only observe state. Every purchase goes through normal touch input, no test budget or clock.
            for due,cell in [(10.5,17),(12,0),(15,21),(20,8),(23,14),(28,29),(32,16)]:
                p.wait_for_function('t=>game.time>=t&&game.gold>=45',arg=due)
                if due==10.5:tap('select:0')
                tap('cell:'+str(cell));assert p.evaluate('n=>!!game.has(Math.floor(n/7),n%7)',cell)
                samples.append(p.evaluate('window.holyWellTrace()'))
            p.wait_for_function('game.time>35.2&&game.charge>=100')
            samples.append(p.evaluate('window.holyWellTrace()'));tap('power')
            p.wait_for_function('game.time>35.43');samples.append(p.evaluate('window.holyWellTrace()'))
            for due in [36.3,45,53,64,72,77,79]:
                p.wait_for_function('t=>game.time>=t||!!game.result',arg=due,timeout=20000)
                if p.evaluate('!!game.result'):break
                samples.append(p.evaluate('window.holyWellTrace()'))
                if due in [36.3,53,77]:snap(str(due))
            p.wait_for_selector('body[data-screen=win]',timeout=25000);p.wait_for_timeout(1100)
            trace['result']=p.evaluate('({result:game.result,lives:game.lives,time:game.time,kills:game.kills,speed})')
            print('Touch playthrough:',trace['result']);assert trace['result']['speed']==1
            # Exercise the reward while the page is live, before blocking on video encoding.
            p.wait_for_function('phase==="win"&&!busy');snap('win')
            p.get_by_role('button',name='Next chapter',exact=True).tap()
            p.wait_for_function('phase==="ready"&&!busy&&level===1&&game.deck[3][0]===12')
            snap('vespers');cap.stop();p.reload();p.wait_for_selector('#book[data-loaded=yes]')
            assert p.evaluate('progress.stars[0][0]')==trace['result']['lives'];print('stars retained on reload')
        print('times, actors, draws',[(round(s['time'],2),len(s['actors']),s['draws']) for s in samples]);assert not errors
        ids={a['id'] for s in samples for a in s['actors'] if a['kind'] in ('invader','defender') and a['draws']>0 and a['joints']>0 and a['textures']>0};assert {4,5,6,18,16}<=ids,ids
        assert any(a['id']==4 and a['clip']=='Attack' for s in samples for a in s['actors']), 'No book attack observed'
        assert hashlib.sha256(html.read_bytes()).hexdigest()==build_hash,'Build changed during play'
        if cap:
            video=out/(tag+'.mp4')
            stream=subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name','-of','csv=p=0',str(video)])
            assert stream.strip()==b'aac','No gameplay mix in recording'
            trace['video']={'name':video.name,'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),
                            'timestamps':hashlib.sha256(video.with_suffix('.times.json').read_bytes()).hexdigest()}
        (out/(tag+'-trace.json')).write_text(json.dumps(trace,indent=2))
    finally:
        print('errors:',errors);session.close();browser.close()
