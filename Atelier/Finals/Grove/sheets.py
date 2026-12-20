from pathlib import Path
import subprocess as sp, ast, json,os,hashlib
os.chdir(Path(__file__).resolve().parent)
names=ast.literal_eval(Path('../../forge.py').read_text().split('grove=')[1].splitlines()[0]);order=[0,1,13,2,6,8,3,4,14,5,7,9,10,11,12];report=json.loads(Path('audit.json').read_text());assert len(report)==len(names)==len(set(names))==15
rows=[];manifest={};views=['front','quarter','profile','back','strike','Hero','Lane']
def mag(*args):sp.run(['magick',*map(str,args)],check=True)
for pos,i in enumerate(order):
 d=Path(names[i]);r=report[i];assert r['name']==str(d)
 for k in ('Hero','Lane'):assert hashlib.sha256((d/(k+'.glb')).read_bytes()).hexdigest()==r[k]['sha256']
 pics=[d/(v+'.png') for v in views];manifest[str(d)]={}
 for p in pics:
  info=sp.check_output(['magick','identify','-format','%wx%h %[fx:standard_deviation]',str(p)],text=True).split();assert float(info[1])>.009;manifest[str(d)][str(p)]=[info[0],hashlib.sha256(p.read_bytes()).hexdigest()]
 mag(*pics[:4],'+append',d/'Turnaround.jpg');mag(*pics[4:],'-resize','480x480','+append',d/'Motion-LOD.jpg')
 rows.append(f"{d} | {r['Hero']['triangles']:,} | {r['Lane']['triangles']:,} | {r['Hero']['joints']} | {r['IK']}")
for mode in ['quarter','strike','Motion-LOD','Turnaround']:
 ext='.png' if mode in ('quarter','strike') else '.jpg';w=430 if ext=='.png' else 520
 for j in range(5):mag(*[Path(names[i])/(mode+ext) for i in order[3*j:3*j+3]],'-resize',str(w),'+append',f'grid-{mode}-{j}.jpg')
 mag(*[f'grid-{mode}-{j}.jpg' for j in range(5)],'-append',mode+'-all.jpg')
mag(*[Path(names[i])/'Portrait.png' for i in order[:3]],'-resize','640','+append','Portraits.jpg')
Path('captures.json').write_text(json.dumps(manifest,indent=2));Path('counts.txt').write_text('Asset | Hero triangles | Lane triangles | joints | source IK constraints\n'+'\n'.join(rows));print(*rows,sep='\n');print('assets',len(rows),'verified exports',sum(len([k for k in r if k in ('Hero','Lane')]) for r in report),'IK assets',sum(r['IK']>0 for r in report),'views',sum(map(len,manifest.values())),'max loop m',max(r[k][a]['loop_error_m'] for r in report for k in ['Hero','Lane'] for a in ['Idle','Attack']))
