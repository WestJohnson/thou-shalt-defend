"""Bundle original Mobile GLB bytes, never rendered actors. Run from Game."""
from pathlib import Path as P
import base64,gzip,hashlib,json,os,struct,sys,subprocess
os.chdir(P(__file__).resolve().parent)
from release_sources import ATELIER as source, SCRIPTS, STYLES, SOUNDS
vendor=source/'node_modules'; test='--encounter' in sys.argv; audit='--models-only' in sys.argv
if '--engine' in sys.argv:
    env=dict(os.environ,NODE_PATH=str(vendor.resolve()))
    subprocess.run([vendor/'.bin/esbuild','engine.js','--bundle','--format=iife','--minify','--outfile=engine.bundle.js','--target=safari17'],env=env,check=True)
    P('THREE-LICENSE.txt').write_bytes((vendor/'three/LICENSE').read_bytes())

def b64(d):return base64.b64encode(d).decode('ascii')
def digest(d):return hashlib.sha256(d).hexdigest()
names=json.loads(P('names.json').read_text()); manifest=json.loads((source/'editions.json').read_text());assert len(names)==len(set(names))==len(manifest)==48 and set(names)==set(manifest)
ids=[4,5,6,15,16,18,21,37,41,42,43,47] if test else range(len(names))
registry={};blocks=[]
for i in ids:
    name=names[i];m=manifest[name]['Mobile'];p=source/m['path'];assert p.resolve().is_relative_to((source/'Finals').resolve())
    d=p.read_bytes();assert digest(d)==m['sha256'] and d[:4]==b'glTF',name
    g=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]])
    clips=[a['name'] for a in g['animations']];assert clips and g['textures'] and g['materials'] and g['meshes']
    assert all('uri' not in k for k in g['buffers']+g['images'])
    registry[i]=dict(id=i,name=name,**m,bytes=len(d),clips=clips,skins=len(g.get('skins',[])),materials=len(g['materials']),textures=len(g['textures']))
    blocks.append(f'<script type="application/octet-stream" id="glb{i}">'+b64(gzip.compress(d,compresslevel=5,mtime=0))+'</script>')
# Rank 2 editions: the same rigs with upgrade parts, kept in Atelier/Rank2 beside (never over) the originals.
# Catalog ids are 100+the original's id; `base` ties each one to its original's rig code and framing.
rank2=json.loads((source/'Rank2/editions.json').read_text())
assert len(rank2)==24 and set(rank2)<=set(manifest), 'Missing or unknown Rank 2 edition'
promoted={}
for i in ([] if audit else ids):
    name=names[i]
    if name not in rank2:continue
    m=rank2[name]['Mobile'];p=source/m['path'];assert p.resolve().is_relative_to((source/'Rank2').resolve())
    d=p.read_bytes();assert digest(d)==m['sha256'] and d[:4]==b'glTF',name
    g=json.loads(d[20:20+struct.unpack_from('<I',d,12)[0]]);base=registry[i]
    clips=[a['name'] for a in g['animations']];assert set(clips)==set(base['clips']),(name,clips,base['clips'])
    assert all('uri' not in k for k in g['buffers']+g['images']) and bool(g.get('skins'))==bool(base['skins']),name
    r=100+i;promoted[i]=r
    registry[r]=dict(id=r,base=i,rank=2,name=name+' · Rank 2',title=rank2[name].get('title',''),**m,bytes=len(d),clips=clips,skins=len(g.get('skins',[])),materials=len(g['materials']),textures=len(g.get('textures',[])))
    blocks.append(f'<script type="application/octet-stream" id="glb{r}">'+b64(gzip.compress(d,compresslevel=5,mtime=0))+'</script>')
bank=json.loads(P('Audio/bank.json').read_text())
prompts=P('Audio/effects.json').read_bytes()
assert digest(prompts)==bank['prompt_sha256']
assert [(a['id'],a['name']) for a in json.loads(prompts)]==[(i,names[i]) for i in SOUNDS]
for i,file in SOUNDS.items():
    data=P(file).read_bytes()
    assert digest(data)==bank['recordings'][str(i)],file
    if i in registry:blocks.append(f'<script type="audio/wav" id="cue{i}">'+b64(data)+'</script>')
assets={}
for key,p in [('sky0',P('Art/sky0.webp')),('sky1',P('Art/sky1.webp'))]+([] if audit else [('field0',P('Folio/vale/day.webp')),('field1',P('Folio/vale/night.webp'))]):
    assets[key]='data:image/webp;base64,'+b64(p.read_bytes())
head='const raw='+json.dumps(assets)+';const names='+json.dumps(names)+';const catalog='+json.dumps(registry)+';const rankTwo='+json.dumps(promoted)+';'
js='\n'.join(P(s).read_text() for s in SCRIPTS)
engine=P('engine.bundle.js').read_text().replace('</script','<\\/script');license=P('THREE-LICENSE.txt').read_text()
terms=P('LICENSE') if P('LICENSE').is_file() else P('../LICENSE')
license+='\n'+terms.read_text()+'\nArt and audio: Thou Shalt Defend contributors, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'
s=P('shell.html').read_text().replace('/*STYLE*/','\n'.join(P(f).read_text() for f in STYLES)).replace('<!--GLBS-->','\n'.join(blocks)).replace('/*ASSETS*/',head).replace('/*ENGINE*/','/*'+license+'*/\n'+engine).replace('/*GAME*/',js)
out=P('QA/Live/Encounter.html' if test else 'QA/Live/MeshAudit.html' if audit else 'Defend.html');out.parent.mkdir(exist_ok=True,parents=True)
out.with_suffix('.tmp').write_text(s);out.with_suffix('.tmp').replace(out)
out.with_suffix('.models.json').write_text(json.dumps(registry,indent=2));print(out,len(registry)-len(promoted),'live models +',len(promoted),'rank 2',out.stat().st_size,'bytes',digest(out.read_bytes()))
