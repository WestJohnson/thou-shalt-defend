import bpy as b, numpy as np, random,sys,os,json,ast
from math import *
from mathutils import Vector as V
from pathlib import Path
base=Path(__file__).resolve().parent
os.chdir(base)
names=ast.literal_eval(Path('../../forge.py').read_text().split('grove=')[1].splitlines()[0])
ink,hide,gold,bone,jade,leaf,skin,hair,cloth,red,steel,light,wood,fur,rose,black=range(16)
sides=(-1,1)
def atlas():
 colors=['171526','623233','da9145','ffe4b3','35ffcb','44956b','db896d','193643','114447','9e243e','8496a6','faffff','653d2e','43435c','fa6677','090811']
 for k,c in palettes.get(I,{}).items():colors[k]=c
 y,x=np.mgrid[0:256,0:256]/255; rng=np.random.default_rng(65); noise=rng.normal(size=x.shape);a=np.ones((1024,1024,4),'f');orm=a.copy()
 for k,c in enumerate(colors):
  col=np.array(list(bytes.fromhex(c)))/255
  w=x+.009*np.sin(y*10+x*8)+.015*np.sin(y*4);grain=np.sin(322*w)*.06+np.sin(w*89)*.09+noise*.033
  val=.69+.29*y+.095*np.cos(x*6.28)+noise*.018
  if k in (hair,wood,fur,leaf):val+=grain+np.sin(31*w)*.08
  if k in (hide,cloth):val+=noise*.045+.04*np.cos(x*298)*np.sin(y*300)+.23*(abs(y-.07)<.008)+.23*(abs(y-.93)<.008)
  if k in (gold,steel):val+=grain*.47+.27*np.exp(-((y-.8)/.09)**2)+.21*(np.minimum(y,1-y)<.065)
  if k==skin:val=.92+.08*y+.008*noise
  if k in (jade,light):val=.98+noise*.01
  sl=np.s_[k//4*256:k//4*256+256,k%4*256:k%4*256+256,:3];a[sl]=np.clip(col*val[:,:,None],0,1)**1.87
  orm[sl][:,:,1]=np.clip((.33 if k in (gold,steel,jade) else .67)+noise*.04,.17,.9);orm[sl][:,:,2]=.78 if k in (gold,steel) else 0
 m=b.data.materials.new('Verdigris');m.use_nodes=True;n=m.node_tree.nodes;link=m.node_tree.links.new;p=n.get('Principled BSDF');m.use_backface_culling=False
 for key,arr in [('Pigment',a),('ORM',orm)]:
  im=b.data.images.new(key,1024,1024);im.colorspace_settings.name='sRGB' if key=='Pigment' else 'Non-Color';im.pixels.foreach_set(arr.ravel());im.filepath_raw=str(out/(key+'.png'));im.file_format='PNG';im.save();im.pack();t=n.new('ShaderNodeTexImage');t.image=im;t.location=(-680,250 if key=='Pigment' else -180)
  if key=='Pigment':link(t.outputs[0],p.inputs[0])
  else:
   sep=n.new('ShaderNodeSeparateColor');sep.location=(-350,-200);link(t.outputs[0],sep.inputs[0]);link(sep.outputs[1],p.inputs['Roughness']);link(sep.outputs[2],p.inputs['Metallic'])
 return m

def joint(name,start,end,parent='Root'):
 bones[name]=(V(start),V(end),parent);return name

def face(idx,k,uv):
 faces.append(tuple(idx));uvs.extend([((k%4+.035+.93*u)/4,(k//4+.035+.93*v)/4) for u,v in uv])

def sweep(k,path,j='Head',n=10,flat=1,axis=(1,0,0),custom=None):
 # transport cross-sections along a spine, seam along first meridian
 p=[V(q[:3]) for q in path];a=V(axis);start=len(verts);L=len(p);n=max(4,int(n*(.61 if low else 1)))
 for i,(v,q) in enumerate(zip(p,path)):
  d=(p[min(i+1,L-1)]-p[max(0,i-1)]).normalized();a=a-d*a.dot(d);a=a.normalized() if a.length>.001 else d.orthogonal().normalized();h=d.cross(a)
  for l in range(n):
   t=tau*l/n;r=q[3];pt=v+a*(cos(t)*r)+h*(sin(t)*(q[4] if len(q)>4 else r*flat));verts.append(custom(pt,t,i) if custom else pt);weights.append(j[i] if isinstance(j,list) else j)
   if i:
    u=l/n;U=(l+1)/n;z=(i-1)/(L-1);Z=i/(L-1);A=start+i*n+l;B=start+i*n+(l+1)%n;face([A-n,B-n,B,A],k,[(u,z),(U,z),(U,Z),(u,Z)])
 for i in [0,L-1]:
  seq=list(range(n)) if i else list(reversed(range(n)));face([start+i*n+l for l in seq],k,[(.5+.45*cos(tau*l/n),.5+.45*sin(tau*l/n)) for l in seq])

def gem(k,x,y,z,w,h,d,j='Head',n=9):sweep(k,[(x,y,z+h*t,w*r,d*r) for t,r in [(-1,.22),(-.61,.82),(0,1),(.68,.78),(1,.18)]],j,n)
def plume(k,P,Q,w,j='Head',bend=(0,-.04,.045),flat=.28,n=7):
 a=V(P);b=V(Q);sweep(k,[(*(a.lerp(b,t)+V(bend)*sin(pi*t)),w*r) for t,r in [(0,.28),(.28,.96),(.57,.85),(.82,.42),(1,.018)]],j,n,flat)
def ring(k,x,y,z,r,d,j='Head',vertical=False,ry=None,N=24):
 sweep(k,[(x+r*cos(t),y if vertical else y+(ry or r)*sin(t),z+r*sin(t) if vertical else z,d) for t in np.linspace(0,tau,N+1 if not low else N//2+1)],j,6,1,(0,1,0) if vertical else (0,0,1))
def sigil(x,y,z,j,scale=1):
 off=len(verts);loc=[]
 for ln in Path('signet.obj').read_text().splitlines():
  if ln.startswith('v '):
   v=V(tuple(map(float,ln.split()[1:4])));loc.append(v);verts.append(V((x,y,z))+scale*v);weights.append(j)
  if ln.startswith('f '):
   ix=[int(t.split('/')[0])-1 for t in ln.split()[1:]];face([off+i for i in ix],gold,[(.5+loc[i].x*8,.5+loc[i].z*7) for i in ix])

def sprig(P,Q,j,count=6):
 a=V(P);b=V(Q);sweep(wood,[(*a,.012),(*a.lerp(b,.5),.008),(*b,.002)],j,6)
 for i in range(count):
  c=a.lerp(b,i/count);plume(leaf if i%3 else jade,c,c+V(((-1)**i*.096,-.035,.077)),.031,j,(0,-.012,.016),.21,5)
  if i%3==0:gem(red,*c,.021,.024,.02,j,6)

def load(src):exec((base/src).read_text(),globals())
load('costume.py');load('expressions.py');load('portraits.py');load('wild.py');load('kin.py');load('finishings.py');load('stage.py')
for I in map(int,sys.argv[sys.argv.index('--')+1:]):
 name=names[I];out=base/name;out.mkdir(exist_ok=True)
 for low in (False,True):
  random.seed(491+I);b.ops.wm.read_factory_settings(use_empty=True);S=b.context.scene;S.render.fps=30;S.frame_end=49
  verts=[];faces=[];weights=[];uvs=[];bones={};ik={};secondary={};strike={};joint('Root',(0,0,0),(0,0,.15),None)
  if I in (3,4,14):beast()
  elif I in (5,7):shrine()
  else:person()
  finish()
