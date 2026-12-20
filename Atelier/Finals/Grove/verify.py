import bpy as b,ast,sys,os,json,struct,hashlib,numpy as np
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
names=ast.literal_eval(Path('../../forge.py').read_text().split('grove=')[1].splitlines()[0]);ids=sys.argv[sys.argv.index('--')+1:];report=[]
for i in map(int,ids or range(len(names))):
 folder=Path(names[i]);row={'name':names[i]};report.append(row)
 b.ops.wm.open_mainfile(filepath=str((folder/'Studio.blend').resolve()),load_ui=False,use_scripts=False)
 arm=next(o for o in b.context.scene.objects if o.type=='ARMATURE');row['IK']=sum(c.type=='IK' for p in arm.pose.bones for c in p.constraints);assert {a.name for a in b.data.actions}>={'Attack','Idle'}
 for key in ('Hero','Lane'):
  path=folder/(key+'.glb');raw=path.read_bytes();magic,version,size,N=struct.unpack_from('<4sIII',raw);assert magic==b'glTF' and version==2 and len(raw)==size
  doc=json.loads(raw[20:20+N]);assert {a['name'] for a in doc['animations']}=={'Idle','Attack'};assert len(doc['images'])==2 and all('bufferView' in im for im in doc['images']);assert len(doc['skins'])==1
  assert {'baseColorTexture','metallicRoughnessTexture'}<=set(doc['materials'][0]['pbrMetallicRoughness'])
  b.ops.wm.read_factory_settings(use_empty=True);S=b.context.scene;S.render.fps=30;b.ops.import_scene.gltf(filepath=str(path.resolve()));arm=next(o for o in S.objects if o.type=='ARMATURE');m=next(o for o in S.objects if o.type=='MESH');me=m.data;assert len(me.uv_layers)>0 and len(me.materials)==1
  assert all(v.groups and abs(sum(q.weight for q in v.groups)-1)<.0001 for v in me.vertices);assert all(np.isfinite(v.co).all() for v in me.vertices)
  uv=np.empty(len(me.loops)*2,'f');me.uv_layers.active.data.foreach_get('uv',uv);assert np.isfinite(uv).all() and min(uv)>=0 and max(uv)<=1
  me.calc_loop_triangles();r=row[key]={'sha256':hashlib.sha256(raw).hexdigest(),'triangles':len(me.loop_triangles),'vertices':len(me.vertices),'joints':len(doc['skins'][0]['joints']),'bytes':size,'materials':len(doc['materials'])}
  for track in arm.animation_data.nla_tracks:track.mute=True
  for clip in ('Idle','Attack'):
   action=next(a for a in b.data.actions if a.name.startswith(clip));arm.animation_data.action=action;arm.animation_data.action_slot=action.slots[0];frames=[]
   start,end=action.frame_range;print(path,clip,start,end);assert abs(end-start-48)<.01
   for offset in (0,6,12,15,24,36,48):
    S.frame_set(round(start)+offset);dg=b.context.evaluated_depsgraph_get();o=m.evaluated_get(dg);pts=np.empty(len(o.data.vertices)*3,'f');o.data.vertices.foreach_get('co',pts);assert np.isfinite(pts).all();frames.append(pts.reshape(-1,3))
   delta=np.linalg.norm(np.array(frames)-frames[0],axis=2);r[clip]={'max_displacement_m':round(float(delta.max()),5),'loop_error_m':round(float(delta[-1].max()),6)};assert delta.max()>.0001 and delta[-1].max()<.001,(path,clip,r)
 assert row['Hero']['triangles']>row['Lane']['triangles'];print('CHECKED',row,flush=True);(folder/'inspection.json').write_text(json.dumps(row,indent=2))
if not ids:Path('audit.json').write_text(json.dumps(report,indent=2))
