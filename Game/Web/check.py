"""Run against an isolated web export or the HTTPS site. Touch controls, no save injection."""
import argparse,json,hashlib,threading,functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('site',type=Path)
parser.add_argument('--url')
parser.add_argument('--size',default='667x375')
parser.add_argument('--all-models',action='store_true')
parser.add_argument('--movie',action='store_true',help='Record the touch encounter with the game audio mix')
args=parser.parse_args()
site=args.site.resolve()
index=(site/'index.html').read_bytes()
rev=hashlib.sha256(index).hexdigest()
assert len(index)<5_000_000 and b'id="glb0"' not in index, 'Do not send the whole model roster on startup'
assert b'procedural synthesis' in index and b'three.js authors' in index and b'noindex' in index
assert index.count(b'type="audio/wav"')==42
shipped=len(list((site/'models').glob('*.bin')));assert shipped==72, shipped
assert all(f.stat().st_size<25*1024*1024 for f in site.rglob('*') if f.is_file())
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,format,*args):pass
if args.url:
    url=args.url
    assert url.startswith('https://')
else:
    local=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(site)))
    threading.Thread(target=local.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%s/'%local.server_port
w,h=map(int,args.size.split('x'))
out=Path(__file__).resolve().parents[1]/'QA/Live'/('web-'+rev[:10])/('live' if args.url else 'local')/args.size
out.mkdir(exist_ok=True,parents=True)
errors=[]; samples=[]; requests=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    vp=dict(width=w,height=h);opts=dict(pw.devices['iPhone 13']);opts.update(viewport=vp,screen=vp,device_scale_factor=2)
    p=browser.new_page(**opts);p.set_default_timeout(35000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.on('requestfailed',lambda r:errors.append(r.url[:90]+' '+str(r.failure)))
    def received(r):
        if r.url.startswith('http'):
            requests.append(urlsplit(r.url).path)
            if r.status>=400 or urlsplit(r.url).netloc!=urlsplit(url).netloc:errors.append((r.status,r.url[:100]))
    p.on('response',received)
    def snap(name):p.screenshot(path=out/(name+'.png'),scale='css')
    def ready():
        p.wait_for_function('!busy || !document.querySelector("#loading").hidden && document.querySelector("#loading").innerText.includes("Could not")')
        assert p.evaluate('!busy'),(p.locator('#loading').inner_text(),errors)
    def tap(key):
        p.locator('[data-do="'+key+'"]').first.tap();ready()
    response=p.goto(url,wait_until='domcontentloaded',timeout=50000)
    assert response.status==200 and hashlib.sha256(response.body()).hexdigest()==rev, 'Wrong served game'
    ready();p.wait_for_selector('#book[data-loaded=yes]');assert p.evaluate('[innerWidth,innerHeight,isSecureContext]')==[w,h,True]
    assert sorted(p.evaluate('holyWellTrace().loaded'))==[4,18] and sum(s.endswith('.bin') for s in requests)==2
    p.wait_for_timeout(350);snap('cover');startup=p.evaluate('performance.now()')
    if w==667:
        tap('news');p.wait_for_timeout(290);snap('news')
        assert 'Patch notes' in p.get_by_role('tabpanel').inner_text()
        tap('issue:1');assert 'Pause when away' in p.get_by_role('tabpanel').inner_text();tap('return:title')
        tap('help');p.wait_for_timeout(290);snap('manual')
        dialog=p.get_by_role('dialog')
        link=dialog.get_by_role('link',name='Transfer stars')
        assert link.get_attribute('href')=='./progress.html' and link.bounding_box()['height']>=44
        assert dialog.evaluate('e=>e.scrollHeight<=e.clientHeight+1')
        tap('return:title');tap('levels');assert p.get_by_role('slider').count()==3
        p.wait_for_timeout(290);snap('levels');tap('levelsDone')
    for key in ('factions','side:0','ready','select:2','cell:12','select:0','cell:28','select:1','cell:15','start'):tap(key)
    assert p.evaluate('game.towers.map(t=>t.id).join()')=='4,5,6' and p.evaluate('speed===1')
    assert p.evaluate('game.difficulty')=='normal'
    assert p.evaluate('sound.state')=='running'
    if args.movie:
        import sys
        sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
        from recording import Capture
        movie=Capture(p,out/('battle-'+rev[:10]+'.mp4'))
    # Observe the real strike, not the old single-mode arrival schedule.
    p.wait_for_function('game.time>=3.6');samples.append(p.evaluate('holyWellTrace()'));snap('opening')
    p.wait_for_function('game.towers.some(t=>t.id===4&&t.flash>0)',timeout=12000)
    samples.append(p.evaluate('holyWellTrace()'));snap('contact')
    for time,label in [(samples[-1]['time']+.55,'recovery'),(10,'volley')]:
        p.wait_for_function('t=>game.time>=t',arg=time);samples.append(p.evaluate('holyWellTrace()'));snap(label)
    actors=[a for s in samples for a in s['actors'] if a['kind'] in ('invader','defender') and a['draws'] and a['joints'] and a['textures']]
    assert {4,5,6,16,18}<={a['id'] for a in actors}
    assert any(a['clip']=='Attack' and a['id']==4 for a in actors)
    assert len({str(a['pose']) for a in actors if a['id']==4 and a['pose']})>1
    tap('pause');assert p.evaluate('phase')=='pause'
    if args.movie:movie.stop()
    tap('resume:play');assert p.evaluate('phase')=='play'
    count=0
    if args.all_models:
        count=p.evaluate('''async()=>{const ids=Object.keys(catalog);for(let n=0;n<ids.length;n+=4){await Promise.all(ids.slice(n,n+4).map(async i=>{const m=catalog[i],r=await fetch(m.web);if(!r.ok)throw Error(m.name);const d=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==m.sha256)throw Error(m.name)}))}return ids.length}''')
        assert count==shipped,(count,shipped)
    report=dict(url=url,sha256=rev,viewport=vp,touch=True,firstCaptureMs=round(startup),browser=browser.version,requests=requests,errors=errors,modelChecks=count,samples=samples)
    (out/'report.json').write_text(json.dumps(report,indent=2));print(rev[:10],args.size,'1x touch combat, pause, resume; original actor IDs',sorted({a['id'] for a in actors}),'all-model check',count,'errors',errors,'proof',out)
    assert not errors
    browser.close()
if not args.url:local.shutdown();local.server_close()
