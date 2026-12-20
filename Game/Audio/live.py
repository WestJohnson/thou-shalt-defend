"""Observe real Web Audio output at the speaker connection, not a simulated audio engine."""
from pathlib import Path
from hashlib import sha256
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]; page=root/'Defend.html'; digest=sha256(page.read_bytes()).hexdigest()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome');p=browser.new_page(has_touch=True,viewport=dict(width=667,height=375));errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:60]) if r.url.startswith('http') else None)
    p.add_init_script('''window.starts=[];const meters=[], decoded=new WeakMap();
    const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start,decode=AudioContext.prototype.decodeAudioData;
    AudioNode.prototype.connect=function(to,...args){
      if(to===this.context.destination){const m=this.context.createAnalyser();m.fftSize=4096;connect.call(this,m);meters.push(m)}
      return connect.call(this,to,...args)};
    AudioContext.prototype.decodeAudioData=async function(data){
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
      const buf=await decode.call(this,data);decoded.set(buf,hash);return buf};
    AudioBufferSourceNode.prototype.start=function(...args){starts.push([decoded.get(this.buffer)||null,this.loop,this.context.currentTime,args[1]||0]);return start.apply(this,args)};
    window.peak=()=>{const a=new Float32Array(4096);let v=0;for(const m of meters){m.getFloatTimeDomainData(a);for(const n of a)v=Math.max(v,Math.abs(n))}return v}
    ''')
    def tap(action):p.locator(f'[data-do="{action}"]').first.tap();p.wait_for_function('!busy')
    p.goto(page.as_uri());p.wait_for_selector('#book[data-loaded=yes]');tap('factions');tap('side:0');tap('ready');tap('select:2');tap('cell:12');tap('select:0');tap('cell:28');tap('select:1');tap('cell:15');tap('start')
    p.wait_for_function('game.time>8.1'); logs=p.evaluate('starts'); bank=json.loads((root/'Audio/bank.json').read_text())['recordings']; ids={v:int(k) for k,v in bank.items()}; observed=[ids[x[0]] for x in logs if x[0]]
    print('real inputs, recordings:',observed,'errors:',errors,flush=True)
    assert {4,5,6,16,18}<=set(observed),'Missing unit recordings on placement, arrival or attack'
    assert observed.count(4)>=2 and any(row[1] for row in logs),'No book strike or instrument loops'
    peak=p.evaluate('peak()');assert .0001<peak<1,peak
    tap('pause');p.wait_for_timeout(390);assert p.evaluate('peak()')<.00001
    tap('sound');tap('resume:play');n=p.evaluate('starts.length');p.wait_for_timeout(420);assert p.evaluate('starts.length')==n
    tap('pause');tap('sound');tap('resume:play');p.wait_for_timeout(420);assert p.evaluate('peak()')>.0001
    p.evaluate('suspendBattle()');p.wait_for_function('phase==="pause" && sound.state==="suspended"');t=p.evaluate('game.time');p.wait_for_timeout(250);assert t==p.evaluate('game.time');tap('resume:play');p.wait_for_function('sound.state==="running" && phase==="play"');p.wait_for_timeout(300);assert p.evaluate('peak()')>.0001
    tap('orders');p.wait_for_timeout(450);assert p.evaluate('peak()')<.00001
    tap('dismiss');p.wait_for_timeout(450);assert p.evaluate('peak()')>.0001
    tap('pause');tap('ready');p.wait_for_timeout(450);assert p.evaluate('peak()')<.00001
    tap('start');p.wait_for_timeout(450);assert p.evaluate('peak()')>.0001
    tap('pause');tap('map');p.wait_for_timeout(500);assert p.evaluate('peak()')<.00001
    # Separate fixture: give each scheduled identity an isolated placement or
    # arrival through the ordinary event queue and read the decoded source hash.
    coverage=p.evaluate('''async()=>{
      const rows=[],seen=new Set();
      for(let f=0;f<3;f++)for(let j=7;j>=0;j--){
        const test=new Battle(f,j),entries=[...test.deck.map((a,i)=>({id:a[0],slot:i})),...test.plan];
        if(entries.every(a=>seen.has(a.id)))continue;
        side=f;level=j;await ready();game.gold=5000;
        for(const a of entries){
          if(seen.has(a.id))continue;
          seen.add(a.id);const k=starts.length;
          if(a.slot!==undefined){if(!game.place(a.slot,a.slot%5,Math.floor(a.slot/5)))throw Error('Placement failed')}
          else game.spawn(a);
          drain();await new Promise(r=>setTimeout(r,80));
          const cues=starts.slice(k).filter(row=>row[0]);
          rows.push({id:a.id,action:a.slot!==undefined?'place':'arrival',cues,peak:peak()});
        }
      }
      return rows;
    }''')
    assert {r['id'] for r in coverage}==set(ids.values()) and len(coverage)==len(ids)
    for r in coverage:
        assert [ids[x[0]] for x in r['cues']]==[r['id']] and 0<r['peak']<1,r
    assert not errors and sha256(page.read_bytes()).hexdigest()==digest,errors
    print('orders, restart, leave and staged sample starts OK:',len(coverage),'max measured peak',max(r['peak'] for r in coverage))
    report=dict(build=digest,browser=browser.version,placement_and_combat=observed,peak=peak,starts=logs,staged=coverage,errors=errors)
    out=root/'QA/Live';out.mkdir(exist_ok=True,parents=True);(out/('audio-'+digest[:8]+'.json')).write_text(json.dumps(report,indent=2));print('score, pause, resume, mute, interruption OK',peak);browser.close()
