import bpy as b,os,ast,sys
from pathlib import Path
from mathutils import Vector
os.chdir(Path(__file__).resolve().parent)
names=ast.literal_eval(Path('../../forge.py').read_text().split('grove=')[1].splitlines()[0])
for i in map(int,sys.argv[sys.argv.index('--')+1:]):
 d=Path(names[i]).resolve();b.ops.wm.open_mainfile(filepath=str(d/'Studio.blend'),use_scripts=False,load_ui=False);S=b.context.scene;cam=S.camera
 for o in list(S.objects):
  if o.type in ('MESH','ARMATURE'):b.data.objects.remove(o,do_unlink=True)
 for action in list(b.data.actions):b.data.actions.remove(action)
 for mode in ['Hero','Lane']:
  b.ops.import_scene.gltf(filepath=str(d/(mode+'.glb')));rig=next(o for o in S.objects if o.type=='ARMATURE');S.frame_set(1);S.render.resolution_x=S.render.resolution_y=480;S.cycles.samples=4;S.render.filepath=str(d/(mode+'.png'));b.ops.render.render(write_still=True)
  if mode=='Hero' and i in (0,1,13):
   x=cam.matrix_world.copy();span=cam.data.ortho_scale;center=Vector((0,-.045,1.965 if i==13 else 1.777));cam.location=center+Vector((1.32,-5,.19));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=.844;S.cycles.samples=18;S.render.resolution_x=S.render.resolution_y=1100;S.render.filepath=str(d/'Portrait.png');b.ops.render.render(write_still=True);cam.matrix_world=x;cam.data.ortho_scale=span
  for o in list(S.objects):
   if o.type in ('MESH','ARMATURE'):b.data.objects.remove(o,do_unlink=True)
