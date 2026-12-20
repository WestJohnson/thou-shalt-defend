"""Observe RAF delivery in Chrome without a screencast. No physical-device claims."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from web_target import navigate
from hashlib import sha256
import json, os, math, statistics
os.chdir(Path(__file__).parent)
page=Path('Defend.html').resolve();out=Path('QA/Live');out.mkdir(exist_ok=True,parents=True)
result={'build':sha256(page.read_bytes()).hexdigest(),'foreground':os.getenv('FOREGROUND')=='1','scenes':[]}
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=not result['foreground'],args=['--enable-gpu']);result['browser']=b.version
    preset=pw.devices['iPhone 13'].copy();preset.pop('default_browser_type',None)
    preset.update(viewport={'width':932,'height':430},screen={'width':932,'height':430},device_scale_factor=2)
    p=b.new_page(**preset);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    # Reference RAF cadence in the same Chrome process, touch viewport and display.
    blank=p.evaluate("""()=>new Promise(resolve=>{const s=[];function frame(t){s.push(t);if(t-s[0]<3000)requestAnimationFrame(frame);else resolve(s)}requestAnimationFrame(frame)})""")
    result['blankRAF']=round(1000*(len(blank)-1)/(blank[-1]-blank[0]),2);print('Blank page RAF/sec:',result['blankRAF'])
    navigate(p, page);p.wait_for_selector('#book[data-loaded=yes]')
    p.locator('[data-do=factions]').tap();p.wait_for_function('!busy && sound.state==="running"')
    result['renderer']=p.evaluate("()=>{const gl=$('actors').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}")
    for crowded in [False,True]:
        p.evaluate("""async stress=>{
          side=0;level=stress?7:0;await ready();
          if(stress){
           game.gold=6000;
           for(let i=0;i<20;i++)game.place(i%8,i%5,Math.floor(i/5));
           for(let i=0;i<10;i++)game.spawn({...game.plan[i],row:i%5});
           game.enemies.forEach((e,i)=>e.x=6.3+Math.floor(i/5));
          }else{game.place(2,1,5);game.place(0,4,0);game.place(1,2,1)}
          drain();hud();handle('start');
        }""",crowded)
        p.wait_for_function('game.time>1.3' if crowded else 'game.time>4')
        p.evaluate('intervals.length=0');p.wait_for_timeout(6700)
        elapsed,trace,count=p.evaluate('[intervals.slice(),holyWellTrace(),game.towers.length+game.enemies.length]')
        assert trace['speed']==1 and len(elapsed)>20 and not errors,errors
        assert p.evaluate('!progress.mute && sound.state==="running" && !!mix')
        result['audio']='enabled, running'
        series=sorted(elapsed)
        timings={f'p{pct}':round(series[math.ceil(len(series)*pct/100)-1],2) for pct in (50,95,99)}
        row=dict(scene='staged late game, 20 defenders + 10 initial attackers' if crowded else 'opening',frames=len(series),
                 ms=timings,avgFPS=round(1000/statistics.mean(series),2),over33ms=sum(v>33.5 for v in series),
                 lastActors=count,draws=trace['draws'],triangles=trace['triangles'],backing=trace['backing'])
        print(result['renderer'],row);result['scenes'].append({**row,'intervals':elapsed});p.evaluate('pause()')
    b.close()
(out/(os.getenv('TAG','performance')+'.json')).write_text(json.dumps(result,indent=2))
