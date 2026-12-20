"""Run the game's ordinary renderer on a staged matrix, independent of the real-time recording.
Money and spawn timing are test fixtures; units and landmark selection come from the chapter.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,hashlib,os,sys
os.chdir(Path(__file__).parent)
page=Path(os.getenv('PLAY','Defend.html')).resolve();tag=os.getenv('TAG','field');qa=Path('QA/Live');qa.mkdir(exist_ok=True,parents=True)
from release_sources import ATELIER as atelier
manifest=json.loads((atelier/'editions.json').read_text());names=json.loads(Path('names.json').read_text())
result={'build':hashlib.sha256(page.read_bytes()).hexdigest(),'fixture':'accelerated spawn, full budget, actual game renderer','sizes':{}}
problems=[];errors=[]
targets='''()=>{
 const bad=[],hit=[...document.querySelectorAll('.grid button,.rail button')].filter(e=>e.offsetWidth);
 for(const b of hit){const r=b.getBoundingClientRect();
 const over=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button');
 if(over!==b||r.width<43.95||r.height<43.95||r.x<0||r.right>innerWidth)bad.push([b.dataset.do,r.width,r.height,over?.dataset.do]);}
 const c=$('actors'),gl=c.getContext('webgl2');render();
 const pixels=new Uint8Array(c.height*4);
 for(const col of [0,c.width-1]){gl.readPixels(col,0,1,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 if(pixels.some((v,i)=>i%4===3&&v>200))bad.push(['clipped landmark',col])}
 return {bad,cells:hit.filter(e=>e.dataset.do.startsWith('cell')).length,cards:hit.filter(e=>e.dataset.do.startsWith('select')).length};
}'''
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu']);result['browser']=b.version
    for width,height in [(667,375),(932,430)]:
        preset=pw.devices['iPhone 13'].copy();preset.pop('default_browser_type',None)
        preset.update(viewport={'width':width,'height':height},screen={'width':width,'height':height},device_scale_factor=2)
        ctx=b.new_context(**preset);p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
        p.on('request',lambda r:errors.append(r.url[:90]) if r.url.startswith('http') else None)
        p.goto(page.as_uri());p.wait_for_selector('#book[data-loaded=yes]');assert p.evaluate('[innerWidth,innerHeight]')==[width,height]
        def shot(s):p.screenshot(path=qa/f'{tag}-{width}-{s}.png',scale='css')
        seen={};chapters=[]
        cases=[(0,0),(0,7)] if 'quick' in sys.argv else [(f,j) for f in range(3) for j in (0,1,2,3,4,5,6,7)]
        for f,j in cases:
            p.evaluate('async ([f,j])=>{side=f;level=j;await ready();if(busy)throw Error($("loading").textContent)}',[f,j])
            def check(phase):
                h=p.evaluate(targets)
                if h['bad'] or h['cells']!=35 or h['cards']!=min(8,3+j):problems.append((width,f,j,phase,h))
            check('ready')
            if f==0 and j in [0,7]:shot(f'ready-{j}')
            p.evaluate('''()=>{game.gold=4000;game.deck.forEach((_,i)=>{if(!game.place(i,i%5,i<5?1:3))throw Error('deploy')});drain();hud();render()}''')
            if j==0:
                p.wait_for_timeout(380);shot(f'idle-{f}');p.wait_for_timeout(520);shot(f'idle-b-{f}')
                assert p.evaluate("game.time===0 && !fx.some(e=>e.kind==='place')"), 'Deployment obscures idle actors'
            # Simulate a short battle in a single task; hold the rendering clock while inspecting each state.
            p.evaluate('''()=>{handle('start');const distinct=[...new Map(game.plan.map(v=>[v.id,v])).values()];
              distinct.forEach((v,i)=>{game.spawn({...v,row:i%5});game.enemies.at(-1).x=4.85+1.38*Math.floor(i/5)+.064*(i%3)});
              for(let k=0;k<10;k++)game.tick();drain();hud();render();phase='fixture'}''')
            assert p.get_by_role('button',name='Field orders').is_visible(),'Missing live orders in staged HUD'
            check('play');trace=p.evaluate('holyWellTrace()');assert trace['draws']>0 and trace['triangles']>0
            expected=p.evaluate('[...new Set([...game.deck.map(d=>d[0]),...game.plan.map(e=>e.id),...activeSites.map(s=>s[0])])]')
            observed=set()
            for a in trace['actors']:
                if a['kind'] not in ('defender','invader','landmark'):continue
                i=a['id'];m=manifest[names[i]]['Mobile'];assert a['draws']>0 and a['textures']>0 and a['materials']>0 and a['clip']
                assert (a['name'],a['source'],a['sha256'])==(names[i],m['path'],m['sha256'])
                assert p.evaluate('([id,clip,joints])=>catalog[id].clips.includes(clip)&&!!catalog[id].skins===!!joints',[i,a['clip'],a['joints']])
                observed.add(i);seen.setdefault(i,{'source':a['source'],'sha256':a['sha256'],'joints':a['joints'],'played':[]})
                played=seen[i]['played']
                for clip in trace['played'][a['kind']+':'+str(i)]:
                    if clip not in played:played.append(clip)
            # From chapter 2 the hand's Rank 2 editions are preloaded for promotion; they are drawn only once a tower is upgraded.
            standby=p.evaluate('upgradesOpen()?game.deck.map(d=>rankTwo[d[0]]).filter(Boolean):[]')
            assert set(trace['loaded'])==observed|set(standby) and observed==set(expected),(f,j,observed,expected,standby)
            chapters.append(dict(side=f,level=j,draws=trace['draws'],triangles=trace['triangles'],ids=sorted(observed)))
            if j in (0,6,7):shot(f'fight-{f}-{j}')
            if j==7:
                p.evaluate("game.charge=100;handle('power');render()")
                assert p.evaluate('game.charge===0');shot(f'power-{f}')
                p.evaluate('for(let i=0;i<56;i++)game.tick();drain();hud();render()');shot(f'after-{f}')
                assert p.evaluate("ctx.globalAlpha===1&&!fx.some(f=>f.kind==='power')")
        print(width,len(chapters),'encounters',len(seen),'IDs; missing',sorted(set(range(48))-set(seen)))
        if 'quick' not in sys.argv:assert set(seen)==set(range(48))
        result['sizes'][width]={'height':height,'mobileUA':preset['user_agent'],'touch':True,'models':seen,'runs':chapters};ctx.close()
    b.close()
result.update(errors=errors,problems=problems);(qa/f'{tag}.json').write_text(json.dumps(result,indent=2))
print('errors',errors[:3],'layout issues',len(problems),problems[:4]);assert not errors and not problems
