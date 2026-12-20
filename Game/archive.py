"""Local release only. Fail closed on stale HTML or any different Mobile GLB."""
from pathlib import Path as P
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import os,json,gzip,base64,tempfile,subprocess,sys
os.chdir(P(__file__).resolve().parent)
from release_sources import ATELIER as source, SCRIPTS, STYLES, SOUNDS
files={}
def include(path,key=None):
    path=P(path);key='Defend/'+(key or str(path))
    assert path.is_file() and not path.is_symlink() and key not in files and '..' not in P(key).parts, key
    files[key]=path
for path in ("Defend.html Defend.models.json README.md names.json package.json project.yml "
             "engine.js engine.bundle.js THREE-LICENSE.txt shell.html release_sources.py "
             "test.cjs flights.test.cjs difficulty.test.cjs curve.cjs choices_check.py ledger_check.py detail_checks.py victory_checks.py away_check.py balance.cjs rivals.cjs build.py archive.py campaign.py check.py keys_check.py web_target.py rank2_play.py review_checks.py "
             "field_checks.py lane_checks.py first_fight.py recording.py menu_checks.py folio_checks.py flight_checks.py perf.py provenance.py "
             "Art/sky0.webp Art/sky1.webp "
             "Folio/vale/day.webp Folio/vale/night.webp Folio/vale/paint.js").split():include(path)
for path in STYLES+SCRIPTS+tuple(SOUNDS.values()):include(path)
for path in ('pacing.cjs','orders.test.cjs','orders_checks.py','Audio/forge_bank.py','Audio/live.py','Audio/levels_check.py','Audio/bank.json','Audio/effects.json','Audio/effects.test.cjs','Audio/score.test.cjs','Audio/check_bank.py'):include(path)
for directory in ['Native','UITests','Defend.xcodeproj']:
    for path in P(directory).rglob('*'):
        if path.is_file() and not any(part in ('.DS_Store','xcuserdata') for part in path.parts) and path.suffix in ('.swift','.json','.png','.pbxproj','.xcscheme','.xcworkspacedata'):include(path)
include(source/'editions.json','Atelier/editions.json')
for license in ('LICENSE','ASSETS.md','THIRD_PARTY.md'):
    include(license if P(license).exists() else '../'+license,license)
manifest=json.loads((source/'editions.json').read_text());names=json.loads(P('names.json').read_text())
assert len(manifest)==len(names)==48 and set(names)==set(manifest)
registry=json.loads(P('Defend.models.json').read_text());assert sum('base' not in e for e in registry.values())==len(names)
html=P('Defend.html').read_bytes()
for i,name in enumerate(names):
    ref=manifest[name]['Mobile'];path=source/ref['path'];key=f'id="glb{i}">'.encode()
    assert path.resolve().is_relative_to((source/'Finals').resolve()) and path.suffix=='.glb'
    entry=registry[str(i)];assert entry['name']==name and entry['path']==ref['path']
    data=gzip.decompress(base64.b64decode(html.split(key,1)[1].split(b'</script>',1)[0],validate=True))
    assert data==path.read_bytes() and sha256(data).hexdigest()==entry['sha256']==ref['sha256']
    include(path,'Atelier/'+ref['path'])
rank2=json.loads((source/'Rank2/editions.json').read_text())
assert len(rank2)==24 and len(registry)==72
if rank2:include(source/'Rank2/editions.json','Atelier/Rank2/editions.json')
for key,entry in registry.items():
    if 'base' not in entry:continue
    ref=rank2[names[entry['base']]]['Mobile'];path=source/ref['path'];tag=f'id="glb{key}">'.encode()
    assert path.resolve().is_relative_to((source/'Rank2').resolve()) and entry['path']==ref['path']
    data=gzip.decompress(base64.b64decode(html.split(tag,1)[1].split(b'</script>',1)[0],validate=True))
    assert data==path.read_bytes() and sha256(data).hexdigest()==entry['sha256']==ref['sha256']
    include(path,'Atelier/'+ref['path'])
assert all('Defend/'+k in files for k in ['Native/Defend.swift','Defend.xcodeproj/project.pbxproj','Defend.xcodeproj/xcshareddata/xcschemes/Defend.xcscheme'])
output=P('Thou-Shalt-Defend.zip');candidate=output.with_suffix('.building.zip')
with ZipFile(candidate,'w',ZIP_DEFLATED,compresslevel=5) as z:
    for key,path in sorted(files.items()):z.write(path,key)
with ZipFile(candidate) as z,tempfile.TemporaryDirectory(dir=os.environ.get('TMPDIR')) as temp:
    assert not z.testzip() and len(z.namelist())==len(set(z.namelist()))==len(files)
    for key,path in files.items():assert z.read(key)==path.read_bytes(),key
    if '--smoke' in sys.argv:
        # Exercise the shipped bytes before a clean rebuild can recreate files.
        shipped=P(temp)/'shipped';z.extractall(shipped)
        subprocess.run(['uv','run','--offline','--with','playwright','python','check.py','quick'],cwd=shipped/'Defend',check=True)
    z.extractall(temp);extracted=P(temp)/'Defend'
    subprocess.run([sys.executable,'build.py'],cwd=extracted,check=True)
    for key in ['Defend.html','Defend.models.json']:
        assert (extracted/key).read_bytes()==P(key).read_bytes(),'Stale source: rebuild '+key
    subprocess.run([sys.executable,'Audio/check_bank.py'],cwd=extracted,check=True)
    for suite in ['flights.test.cjs','rivals.cjs','test.cjs','balance.cjs','pacing.cjs','orders.test.cjs','Audio/effects.test.cjs','Audio/score.test.cjs']:
        r=subprocess.run(['node',suite],cwd=extracted,check=True,capture_output=True,text=True);print(suite,r.stdout.strip().splitlines()[-1])
candidate.replace(output)
print(output,len(files),'verified entries;',len(names),'Mobile files match byte for byte (plus',sum('base' in e for e in registry.values()),'Rank 2);',output.stat().st_size,'bytes',sha256(output.read_bytes()).hexdigest())
