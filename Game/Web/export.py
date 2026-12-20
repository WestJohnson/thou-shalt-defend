"""Make a static-only release from a tested standalone build. Never upload the checkout."""
import argparse,base64,hashlib,json,re
from pathlib import Path

from PIL import Image

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('output',type=Path,help='A new, empty deployment directory outside the checkout')
parser.add_argument('--origin',default='',help='Canonical HTTPS origin for social previews')
args=parser.parse_args();output=args.output.resolve();origin=args.origin.rstrip('/')
if origin and not re.fullmatch(r'https://[a-z0-9.-]+(?:/[a-z0-9_-]+)*',origin):parser.error('Expected an HTTPS origin')
if output.is_relative_to(root.parent) or output.exists():parser.error('Use a fresh staging directory outside the project')
source=(root/'Defend.html').read_bytes();version=hashlib.sha256(source).hexdigest()
html=source.decode();catalog=json.loads((root/'Defend.models.json').read_text())
old='const catalog='+json.dumps(catalog)+';'
originals=[k for k,m in catalog.items() if 'base' not in m];assert len(originals)==48 and all(str(m['base']) in catalog for m in catalog.values() if 'base' in m) and html.count(old)==1 and (root/'THREE-LICENSE.txt').read_text() in html
assert html.count('type="audio/wav"')==42 and len(catalog)==72
assert 'CC BY 4.0' in html and 'Thou Shalt Defend contributors' in html
assert not any(t in html for t in ('/'+'Users/', '.mobileprovision', '.'+'hermes/', 'xi-'+'api-key', '-----BEGIN '+'PRIVATE KEY', 'file:'+'///'))
models=output/'models';models.mkdir(parents=True)

def extract(match):
    actor=catalog[match[1]]
    # Keep the exact gzip payload. The existing runtime checks the original GLB hash before use.
    data=base64.b64decode(match[2],validate=True)
    if not data.startswith(b'\x1f\x8b') or 'web' in actor:raise ValueError('Invalid model block')
    name=f"{actor['id']}-{actor['sha256'][:20]}.bin"
    (models/name).write_bytes(data);actor['web']='models/'+name
    return ''
html,count=re.subn(r'<script type="application/octet-stream" id="glb(\d+)">([A-Za-z0-9+/=]+)</script>',extract,html)
assert count==len(catalog) and all('web' in m for m in catalog.values())

def swap(before,after):
    global html
    if html.count(before)!=1:raise ValueError('Unexpected offline template: '+before[:55])
    html=html.replace(before,after)
swap(old,'const catalog='+json.dumps(catalog)+';')
swap("const bytes=Uint8Array.from(atob(document.getElementById('glb'+id).textContent),ch=>ch.charCodeAt(0));",'''let bytes;
  for(let attempt=0;attempt<2;attempt++){
   try{
    const res=await fetch(m.web,{cache:attempt?'reload':'default'});
    if(!res.ok)throw Error('HTTP '+res.status);
    bytes=await res.arrayBuffer();break;
   }catch(err){
    if(attempt)throw Object.assign(Error('Could not load '+m.name+'. Check your connection, then retry.'),{download:true});
    await new Promise(done=>setTimeout(done,500));
   }
  }''')
swap('function fatal(err){busy=true;', '''function fatal(err){if(err.download){
 busy=true;screenEl.inert=true;const layer=$('loading');layer.hidden=false;
 const retry=document.createElement('button');retry.textContent='Retry';retry.className='primary';
 retry.onclick=()=>location.reload();layer.replaceChildren(err.message,retry);return;
 }busy=true;''')
# Offer the ledger only from the title manual; never navigate away from a running wave.
manual_exit="${btn('return:'+phase,'Understood','primary')}"
ledger="""${phase==='title'?'<a href="./progress.html" style="display:grid;align-items:center;min-height:44px;padding:0 .6em;color:#512811;font-weight:700">Transfer stars</a>':''}"""
swap(manual_exit, '<div class="row">'+ledger+manual_exit+'</div>')
swap('</title>',f'''</title>
<meta name="robots" content="noindex, nofollow">
<meta name="game-build" content="{version}">
<meta name="description" content="Defend the Holy Well across five lanes and three campaigns. Play in landscape. Sound: procedural synthesis.">
<meta property="og:title" content="Thou Shalt Defend">
<meta property="og:type" content="website">
<meta property="og:description" content="One well. Two religions. No drinking water. Play the 3D lane-defense game in your browser.">
<meta property="og:image" content="{origin or '.'}/cover.jpg">
<meta property="og:image:alt" content="Thou Shalt Defend game emblem.">
<meta name="twitter:card" content="summary_large_image">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Thou Shalt Defend">
<link rel="icon" href="./icon.png" type="image/png"><link rel="apple-touch-icon" href="./icon.png">
''')
# Set an initial size before JS runs, then let the existing JS own the measured board.
swap('</style>','#loading{flex-direction:column;text-align:center;gap:5cqh;padding:8cqh}#book:not([style]){inset:0;width:100%;height:100%}</style>')
with Image.open(root/'Native/Assets.xcassets/AppIcon.appiconset/AppIcon.png') as img:
    img.convert('RGB').resize((180,180),Image.Resampling.LANCZOS).save(output/'icon.png',optimize=True)
with Image.open(root/'Native/Assets.xcassets/AppIcon.appiconset/AppIcon.png') as img:
    img.convert('RGB').save(output/'cover.jpg',quality=90,optimize=True)
(output/'.nojekyll').touch()
(output/'progress.html').write_bytes((root/'Web/progress.html').read_bytes())
(output/'index.html').write_text(html)
files=[p for p in output.rglob('*') if p.is_file()]
assert len(files)==count+5 and max(p.stat().st_size for p in files)<25*1024*1024
print('Source:',version,'Web:',hashlib.sha256(html.encode()).hexdigest(),'Index:',len(html.encode()),'models:',count,'bytes including assets:',sum(p.stat().st_size for p in files))
