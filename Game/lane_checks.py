"""Phone-size lane readability, touch aiming and cancellation. Runs on the offline game."""
from pathlib import Path as P
from playwright.sync_api import sync_playwright
from PIL import Image,ImageStat
import io,os,json,hashlib
os.chdir(P(__file__).parent);qa=P('QA/Live');qa.mkdir(exist_ok=True,parents=True)
page=P(os.getenv('PLAY','Defend.html')).resolve();tag=os.getenv('TAG','lanes');report=[];errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
 for w,h in [(667,375),(932,430)]:
  preset=pw.devices['iPhone 13'].copy();preset.pop('default_browser_type',None)
  preset.update(viewport={'width':w,'height':h},screen={'width':w,'height':h},device_scale_factor=2)
  context=b.new_context(**preset);p=context.new_page();p.set_default_timeout(18000)
  p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
  p.goto(page.as_uri());p.wait_for_selector('#book[data-loaded=yes]');cdp=context.new_cdp_session(p)
  def tap(k):p.locator('[data-do="'+k+'"]').first.tap();p.wait_for_function('!busy')
  def point(r,c=3):
   bb=p.get_by_role('button',name=f'Lane {r+1}, tile {c+1}',exact=True).bounding_box()
   return (bb['x']+bb['width']*.5,bb['y']+bb['height']*.5)
  def touch(kind,pt=None):cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=pt[0],y=pt[1],id=1)] if pt else []))
  def snap(label):
   x=p.screenshot(path=qa/f'{tag}-{w}-{label}.png',scale='css');return Image.open(io.BytesIO(x)).convert('L')
  tap('factions');tap('side:0');tap('ready');assert p.evaluate('[innerWidth,innerHeight]')==[w,h]
  for lv in (0,1):
   if lv:p.evaluate('async()=>{level=1;await ready()}')
   im=snap(f'quiet-{lv}');mid=[point(i) for i in range(5)];row=mid[1][1]-mid[0][1]
   def mean(y,t):return round(ImageStat.Stat(im.crop((int(w*.2),round(y-t),int(w*.80),round(y+t)))).mean[0],2)
   # Sample quiet grass away from deployment marks, not the numbered shields.
   lanes=[mean(y+.22*row,.08*row) for x,y in mid];edges=[mean(y+.50*row,.024*row) for x,y in mid[:-1]]
   separation=[round((lanes[i]+lanes[i+1])/2-edges[i],2) for i in range(4)]
   print('size,night,rows,edge contrast',w,lv,lanes,separation,flush=True)
   assert min(separation)>10,'A lane boundary is lost in the grass'
   assert p.locator('[data-lane-mark]').count()==10
   for i in range(5):
    marks=p.locator('[data-lane-mark="'+str(i)+'"]');assert marks.count()==2
    for m in marks.all():
     box=m.bounding_box();assert m.inner_text()==str(i+1) and abs(box['y']+box['height']/2-mid[i][1])<1.5
   touch('Start',mid[0]);touch('Move',mid[3]);p.wait_for_timeout(130);aim=snap(f'aim-{lv}')
   assert p.evaluate('document.querySelector(".grid").dataset.aim')=='3';assert not p.evaluate('game.towers.length')
   touch('End');p.wait_for_timeout(100);assert p.evaluate('game.towers.map(t=>[t.row,t.col])')==[[3,3]]
   touch('Start',mid[1]);touch('Move',(w*.48,h*.09));touch('End');p.wait_for_timeout(90)
   touch('Start',mid[4]);touch('Cancel');p.wait_for_timeout(90);assert p.evaluate('game.towers.length')==1
   tap('cell:0');tap('cell:34');assert p.evaluate('game.towers.map(t=>t.row)')==[3,0,4]
   tap('start');p.wait_for_function('game.time>.35');snap(f'deployed-{lv}');tap('pause');tap('ready')
   # Direct card drag must preview without spending and buy only on release.
   card=p.locator('[data-do="select:2"]').bounding_box();start=(card['x']+card['width']/2,card['y']+card['height']/2)
   touch('Start',start);touch('Move',point(3,5));touch('Move',point(1,5));p.wait_for_timeout(125)
   assert p.evaluate("slot===2&&game.gold===140&&document.querySelector('.grid').dataset.aim==='1'"),'Card drag needs an accurate live preview'
   snap(f'card-{lv}');touch('End');p.wait_for_timeout(120)
   assert p.evaluate('game.towers.map(t=>[t.id,t.row,t.col])')==[[4,1,5]]
   touch('Start',start);touch('Move',point(0,1));touch('Cancel');p.wait_for_timeout(90)
   assert p.evaluate('game.gold===105&&game.towers.length===1');tap('pause');tap('ready')
   report.append({'cardToCell':True,'size':[w,h],'night':bool(lv),'boundaryContrast':separation,'marks':10,'drag':[1,4],'cancel':True})
  context.close()
 b.close()
assert not errors,errors
(qa/f'{tag}.json').write_text(json.dumps({'page':page.name,'sha256':hashlib.sha256(page.read_bytes()).hexdigest(),'checks':report,'errors':errors},indent=2))
