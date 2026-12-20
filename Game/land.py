from PIL import Image,ImageDraw,ImageFilter,ImageOps,ImageColor
from math import *
import random,os
from pathlib import Path as P
os.chdir(P(__file__).resolve().parent)
W,H=2200,1200
random.seed(7);rnd=random.randint;choice=random.choice
def rgb(c):return ImageColor.getrgb('#'+c)
def mix(a,b,f):return tuple(round(x+(y-x)*f) for x,y in zip(a,b))
def poly(xy,c):d.polygon(xy,c)
def ellipse(x,y,r,c,ry=None):v=ry or r;d.ellipse((x-r,y-v,x+r,y+v),c)
def tree(x,y,h,c):
 w=h*.21;d.rectangle((x-h*.02,y-h*.88,x+h*.02,y),c)
 for k in range(5):
  Y=y-h*.15*k;v=w*(1-.13*k);poly([(x,Y-h*.43),(x-v,Y-6),(x-v*.49,Y-h*.062),(x-v*.72,Y),(x+v*.13,Y-8),(x+v,Y-2),(x+v*.59,Y-h*.09),(x+v*.79,Y-h*.061)],c)
def citadel(x,y,h,c):
 for i in range(11):
  a=x+(i-5)*h*.105;b=h*(1-abs(i-5)*.102)*choice([.66,.84,1]);w=h*.071;v=y-b*.66
  d.rectangle((a-w,v,a+w,y),c);poly([(a-w*1.25,v),(a,y-b),(a+w*1.25,v)],c);d.line((a,y-b-14,a,v),c,3)
  if i%3==1:poly([(a,y-b-14),(a+39,y-b-4),(a,y-b+4)],'#ad4c41')
  for j in range(2):d.rectangle((a-4+j*10,v+10,a+j*10,v+23),'#ffd796')
for night in [0,1]:
 im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im)
 steps=['14122e','232756','495683','8f8197','9ba1ae'] if night else ['22213e','774460','de7765','ffb670','ffdf94'];colors=list(map(rgb,steps))
 for y in range(H):
  k=min(3.99,y/201);d.line((0,y,W,y),mix(colors[int(k)],colors[int(k)+1],k%1))
 for i in range(1300):
  x=rnd(0,W);y=rnd(0,468);r=choice([1,1,1,2,3]);ellipse(x,y,r,mix(im.getpixel((min(x,W-1),y)),rgb('fff9cd'),random.random()))
  if r==3 and i%4==0:d.line((x-7,y,x+7,y),'#fff0c6');d.line((x,y-11,x,y+11),'#fff0c6')
 for r in range(440,130,-2):
  col=mix(rgb('5b6199' if night else 'ef8863'),rgb('ffedaf'),(440-r)/310);layer=Image.new('L',im.size,0) if r==440 else layer
  ImageDraw.Draw(layer).ellipse((1100-r,478-r,1100+r,478+r),int((440-r)/310*181))
 im.paste('#b6eeff' if night else '#ffeb9b',mask=layer);d=ImageDraw.Draw(im);ellipse(1100,478,162,'#f9ffe2');ellipse(1100,470,151,'#39315e' if night else '#9d4552');
 for r in [183,193,298,305,405]:d.ellipse((1100-r,478-r,1100+r,478+r),outline='#f7cb8c',width=2)
 for i in range(72):
  a=i*tau/72;v=304+(29 if i%6==0 else 9);d.line((1100+296*sin(a),478+296*cos(a),1100+v*sin(a),478+v*cos(a)),'#ffdf9b',3)
 for i,c in enumerate(['#886078','#654b6b','#433659','#27263f','#171b2a'] if not night else ['#716a93','#50577f','#344366','#242946','#12192a']):
  ybase=624+i*101; pts=[(x,ybase+70*sin(x/174+2*i)+51*cos(x/118+i)-abs(1100-x)*.19+rnd(-20,20)) for x in range(-20,W+38,27)];poly([(-20,H)]+pts+[(W+24,H)],c)
  if i==1:citadel(324,584,367,c);citadel(1680,679,173,c)
  if i>=2:
   for x,y in pts:
    tree(x,y+60,rnd(65,90*i),c)
    if i==4 and (x<130 or x>2070):tree(x,y+55,rnd(380,1000),c)
 for i in range(17):
  x=rnd(290,1930);y=rnd(150,551);v=rnd(5,15);d.line((x-v,y-6,x,y,x+v,y-7),'#312039',3)
 for i in range(360):
  x=rnd(0,W);y=rnd(720,H);ellipse(x,y,choice([1,2,3]),'#ffbf69')
 im.save('Art/sky%d.webp'%night,quality=93)
 # Eight columns of old processional stone between moss and inlaid bronze.
 im=Image.new('RGB',(1920,1080),'#253947' if night else '#455944');d=ImageDraw.Draw(im)
 for y in range(5):
  for x in range(8):
   a=x*240;b=y*216;z=x+y;col=rgb((['485473','3f4e6a'] if night else ['81916d','79896a'])[z%2]);
   d.rounded_rectangle((a+1,b+1,a+238,b+214),19,'#192e35');d.rounded_rectangle((a+3,b+2,a+236,b+208),18,mix(col,(255,230,176),.34));d.rounded_rectangle((a+4,b+7,a+235,b+207),17,col)
   for j in range(130):
    X=rnd(a+12,a+226);Y=rnd(b+12,b+199);r=rnd(1,7);ellipse(X,Y,r,mix(col,choice([(0,0,0),(255,255,255)]),random.uniform(0,.112)),r*.62)
   c=mix(col,(230,231,194),.23);v=a+120;w=b+108;d.line([(v-25,w),(v,w-17),(v+25,w),(v,w+17),(v-25,w)],c,2);ellipse(v,w,4,c)
   if x==7:poly([(a+76,w),(a+134,w-34),(a+111,w),(a+134,w+34)],'#bf8264' if not night else '#997280')
   for i in range(18):
    X=choice([a+12,a+224])+rnd(-11,11);Y=choice([b+12,b+202])+rnd(-12,12);r=rnd(5,17);c=mix(col,rgb('20442e'),random.uniform(.2,.72));ellipse(X,Y,r,c,r*.64);d.line((X,Y,X+rnd(-8,8),Y-r),mix(c,(222,254,154),.46),3)
   if rnd(0,2)==1:
    X=a+rnd(36,164);d.line((X,b+4,X+11,b+20,X+6,b+32,X+24,b+52),mix(col,(33,49,47),.39),3)
 im.save('Art/field%d.webp'%night,quality=89)
