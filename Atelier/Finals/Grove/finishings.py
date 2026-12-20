def dress():
 if I in (3,4,5,7,9,14):return
 J='Chest'
 if I in (0,1,13):
  expression()
  for s in sides:
   for i in range(3):
    x=.132+.037*i
    sweep(gold,[(0,-.207,1.216-.039*i,.004),(s*.094,-.178,1.233-.039*i,.005),(s*x,-.141,1.254-.031*i,.004),(s*(x+.039),-.119,1.349,.004)],J,6)
   for l in range(4):
    x=s*(.173+l*.04);y=-.205+l*.015;h=1.437+.019*l
    plume(bone if I==1 else gold,(x,y,h),(x+s*.063,y-.033,h-(.125 if I==1 else .072)),.018,J,(s*.015,-.012,.009),.49)
   for i in range(6):
    x=s*(.041+i*.02);gem(gold,x,-.196+.044*(i/5)**2,1,.006,.008,.006,'Pelvis',6)
  if I==0:
   for s in sides:
    for l in range(4):
     x=s*(.184+.065*l);plume(leaf if l%2 else cloth,(s*.12,-.074,.961),(x,-.285,.39+.104*l),.079,'Pelvis',(s*.079,-.057,.074),.25)
     sweep(gold,[(s*.131,-.142,.923,.004),(x,-.269,.702+.044*l,.006),(x,-.296,.402+.1*l,.002)],'Pelvis',5)
   for i in range(7):gem(gold,.624+.009*i,-.391,1.536+.026*i,.007,.012,.007,'Asp2',6)
  if I==1:
   for i in range(3):
    sweep(hide,[(-.295,-.116,1.436-.024*i,.046),(-.119,-.2,1.352-.052*i,.048),(.038,-.217,1.259-.061*i,.041),(.184,-.111,1.068-.034*i,.033)],J,8,.36)
   for i in range(9):
    a=i*.34;plume(fur if i%3 else hair,(-.22*cos(a),.177,1.41),(-.319-.25*cos(a),.429,.378+.21*sin(a*4)),.143,J,(-.042,.054,.156),.45)
  if I==13:
   for s in sides:
    for i in range(4):
     z=1.269-i*.067;w=.257-.017*i
     sweep(steel,[(0,-.196+i*.012,z-.047,.041),(s*w*.49,-.178+i*.012,z,.054),(s*w,-.071,z+.037,.033)],J,8,.44,(0,0,1))
    for i in range(5):
     x=s*(.15+i*.054);plume(red,(s*.232,.072,1.438),(x*1.35,.483,.116+.063*cos(i*4)),.14,J,(s*.056,.093,.12),.33)
    for l in range(3):
     z=1.357+l*.041;plume(steel,(-.163,-.046,z),(-.593,-.121,z-.034+l*.064),.109,J,(-.036,-.056,.07),.64)
 if I in (2,6,8):
  J='Grip-1';x=-.526;y=-.326
  sweep(jade if I==6 else red if I==8 else leaf,[(x,y,z,w) for z,w in [(.649,.073),(.682,.092),(.807,.094),(.866,.036),(.987,.027),(1.032,.038)]],J,14)
  ring(gold,x,y,.787,.094,.01,J);sigil(x,y-.1,.76,J,.61)
  if I==2:ring(leaf,0,0,1.85,.188,.025);sprig((-.143,-.109,1.837),(.142,-.187,1.945),'Head')
 if I==10:
  for i in range(7):
   a=i*2.4;plume(rose,(0,-.191,1.863),(.104*sin(a),-.218,1.864+.079*cos(a)),.035,bend=(0,-.026,0))
  gem(gold,0,-.236,1.86,.031,.031,.021)
 folklore()
 # sculpt proportion differences across the entire bind, including controls
 scale={1:(1.09,1,1),2:(1.09,1.13,.91),6:(.92,1,1.061),8:(.87,.94,.72),11:(1.26,1.11,1.02),12:(.911,.84,1.142),13:(1.24,1.08,1.118)}.get(I,(1,1,1))
 def resize(v):return V([x*y for x,y in zip(v,scale)])
 verts[:]=[resize(v) for v in verts]
 for key,(a,c,p) in bones.items():bones[key]=(resize(a),resize(c),p)
 for key in ik:ik[key]=resize(ik[key])
