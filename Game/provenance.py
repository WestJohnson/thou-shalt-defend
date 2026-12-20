"""Tie captured frames to runtime draws and immutable source hashes, not just the packaging manifest."""
from pathlib import Path as P
from hashlib import sha256
import json,os,sys,subprocess
os.chdir(P(__file__).resolve().parent)
out=P('QA/Live');catalog=json.loads(P('Defend.models.json').read_text())
from release_sources import ATELIER as source, PORTABLE
manifest=json.loads((source/'editions.json').read_text());names=json.loads(P('names.json').read_text())
html=sha256(P('Defend.html').read_bytes()).hexdigest();assert len(manifest)==len(names)==48==sum('base' not in m for m in catalog.values())
checked={}
for name,entry in manifest.items():
    for edition in ('Master','Mobile'):
        ref=entry[edition];file=source/ref['path']
        if edition=='Master' and PORTABLE and not file.exists():continue
        assert sha256(file.read_bytes()).hexdigest()==ref['sha256'],file
        checked[edition]=checked.get(edition,0)+1
lines=['# The Unpaid Tithe • actual 1× touch play', '', 'Defend.html SHA-256: `'+html+'`', '',
       'Only non-card draws are counted. Each row comes from a skeleton or rigid clip in the live WebGL scene. Paths are relative to Atelier. The app streams exact Mobile bytes from the offline document. Raw samples include row, HP, world head position, local rotation, draw count and clip time.', '',
       'Verified original file hashes: '+str(checked)+'. No source files were rewritten.', '']
for tag in sys.argv[1:] or ['playtest','compact']:
    trace=json.loads((out/(tag+'-trace.json')).read_text());samples=trace['samples'];assert trace['touch'] and trace['file']=='Defend.html' and trace['sha256']==html and not trace['errors']
    rows={};times=[]
    for scene in samples:
        assert scene['speed']==1 and scene['draws'] and scene['triangles'] and (not times or scene['time']>times[-1]);times.append(scene['time'])
        for a in scene['actors']:
            if a['kind']=='card':continue
            i=a['id'];item=catalog[str(i)];key=item if 'base' in item else manifest[names[i]]['Mobile'];assert a['name']==item['name'] and a['source']==key['path'] and a['sha256']==key['sha256']
            assert a['clip'] in item['clips'] and a['textures'] and a['materials'] and a['draws'] and bool(item['skins'])==bool(a['joints'])
            rows.setdefault(i,[]).append(a)
    assert {4,5,6,16,18,41,43}<=rows.keys() and any(a['clip']=='Attack' for a in rows[4])
    for i in (4,18):
        assert len({tuple(round(q,4) for q in a['pose']) for a in rows[i] if a['pose']})>1
    assert len(set(round(a['halo'],5) for a in rows[4]))>1
    lines.extend(['## '+tag+' • '+str(trace['width'])+' × '+str(trace['height']), '',
                  f'{len(times)} scene samples from {times[0]:.2f} to {times[-1]:.2f} s. Bonk and the goat both changed head poses. The halo moved independently on the original gold mesh.', ''])
    if 'result' in trace:lines.append('Observed outcome: '+str(trace['result'])+'\n')
    clip=out/(tag+'.mp4')
    if trace.get('video'):
        assert trace['video']=={'name':clip.name,'sha256':sha256(clip.read_bytes()).hexdigest(),
                                'timestamps':sha256(clip.with_suffix('.times.json').read_bytes()).hexdigest()}, 'Recording and trace differ'
        span=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(clip)]))
        timestamps=json.loads(clip.with_suffix('.times.json').read_text())
        assert timestamps[0]==0 and timestamps==sorted(set(timestamps)), 'Composites not in presentation order'
        assert abs(timestamps[-1]-span)<.1, 'Movie duration differs from compositor clock'
        audio=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name,duration,channels','-of','json',str(clip)]))['streams'][0]
        assert audio['codec_name']=='aac' and audio['channels']==2 and abs(float(audio['duration'])-span)<.15,audio
        lines.append(f'{clip.name} • {span:.2f} s • {len(timestamps)} captured composites, encoded on a 60 Hz timebase. Stereo gameplay mix. SHA-256: `'+sha256(clip.read_bytes()).hexdigest()+'`\n')
    lines+=['| Live role | Source GLB | SHA-256 | Clips sampled | Joints | Textures |','|---|---|---|---|---:|---:|']
    for i,items in sorted(rows.items()):
        a=items[0];clips=sorted({x['clip'] for x in items});lines.append(f"| {a['kind']} | `{a['source']}` | `{a['sha256']}` | {', '.join(clips)} | {a['joints']} | {a['textures']} |")
    lines.append('');print(tag,len(times),'samples, observed',sorted(rows))
print(checked,html);(out/'MODELS.md').write_text('\n'.join(lines)+'\n')
