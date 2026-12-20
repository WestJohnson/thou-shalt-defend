def canine(z,r):
 y=-.102 if I==1 else -.14
 def point(x,d,h):return (x*r,y+d*r,z+h*r)
 sweep(fur,[(*point(0,d,h),w*r,a*r) for d,h,w,a in [(.24,0,.051,.081),(.135,.017,.181,.171),(-.015,.018,.19,.159),(-.115,0,.141,.121),(-.174,-.036,.091,.075),(-.28,-.066,.075,.055),(-.314,-.068,.049,.037)]],n=18)
 gem(black,*point(0,-.308,-.051),.058*r,.037*r,.038*r)
 for s in sides:
  for k,l in [(fur,1),(hide,.62)]:
   sweep(k,[(*point(s*x,d-(.069 if k==hide else 0),h),w*l*r,q*l*r) for x,d,h,w,q in [(.122,.05,.094,.077,.067),(.144,.033,.176,.069,.053),(.181,.052,.306,.006,.005)]])
  for l in range(5):plume(fur if l<3 else bone,point(s*.102,0,.098-.035*l),point(s*(.304-.019*l),.044,-.031-.049*l),.062*r,bend=(s*.035,-.072,.028),flat=.6)
  for k,u in [(black,1),(jade,.69)]:sweep(k,[(*point(s*x,d-(.008 if k==jade else 0),h),w*u*r) for x,d,h,w in [(.048,-.185,.011,.001),(.091,-.16,.027,.024),(.146,-.11,.065,.001)]],n=9,axis=(0,0,1))
  plume(bone,point(s*.061,-.257,-.081),point(s*.058,-.26,-.193),.017*r,bend=(0,-.013,0),flat=.9)
 if I==11:
  J=joint('Jaw',point(0,0,-.074),point(0,-.244,-.139),'Head');strike[J]=(24,0,0);sweep(ink,[(*point(0,0,-.075),.143,.076),(*point(0,-.13,-.148),.098,.043),(*point(0,-.279,-.162),.054,.026)],J)

def weapon(J,p):
 x,y,z=p
 if I==0:
  path=[(.545,-.32,1.123),(.644,-.349,1.253),(.54,-.332,1.349),(.541,-.31,1.507),(.714,-.337,1.589),(.728,-.369,1.739),(.641,-.419,1.796)];chain=[]
  for i in range(3):
   J=joint('Asp'+str(i),path[2*i],path[2*i+2],J);chain.extend([J,J]);secondary[J]=9-i;strike[J]=(13,-7,14)
  smooth=[];links=[]
  for i in range(6):
   a,b,c,d=[V(path[max(0,min(6,q))]) for q in (i-1,i,i+1,i+2)]
   for t in (0,.25,.5,.75):
    v=b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)));smooth.append((*v,.029+.006*cos((i+t)*1.5)));links.append(chain[i])
  sweep(leaf,smooth+[(*path[-1],.031)],links+[J],12);gem(jade,*path[-1],.063,.043,.055,J);gem(black,.638,-.47,1.81,.009,.013,.005,J)
  for i in (1,3,5):ring(gold,*path[i],.036,.006,chain[i],N=12)
 if I in (1,13,2,6,8,10):
  y-=.028;h=1.534;sweep(wood,[(x,y,.399 if I in (1,13) else .06,.026),(x,y,.937,.033),(x,y,1.293,.031),(x,y,h,.044),(x,y,h+.156,.021)],J,11)
  for a in (.46,.87,1.143,1.374,1.661):ring(gold,x,y,a,.037,.01,J,N=12)
  if I in (1,13):
   def blade(k,prof):sweep(k,[(x+u,y,h+dz,w,d) for u,dz,w,d in prof],J,8,axis=(0,0,1))
   if I==1:
    blade(steel,[(-.106,0,.074,.047),(0,0,.097,.067),(.139,.031,.092,.039),(.221,.012,.174,.026),(.283,-.027,.253,.005)])
    blade(bone,[(.237,0,.192,.021),(.284,-.027,.255,.005),(.303,-.03,.227,.001)])
   else:
    blade(steel,[(-.264,0,.122,.097),(-.23,0,.162,.128),(.23,0,.162,.128),(.264,0,.122,.097)])
    for s in sides:
     a=s*.192;blade(gold,[(a-.024,0,.163,.132),(a,0,.177,.145),(a+.024,0,.163,.132)])
     for q in range(3):plume(jade,(x+s*(.04+q*.037),y-.134,h-.046),(x+s*(.07+q*.037),y-.132,h+.046),.009,J,(0,0,0))
   sigil(x,y-(.082 if I==1 else .143),h,J,1.5)
  else:
   ring(gold,x,y,1.669,.118,.016,J,True);gem(jade if I!=2 else red,x,y,1.657,.045,.086,.041,J);sprig((x,y,1.51),(x+.146,y,1.866),J)

def hat():
 k=red if I==8 else cloth
 sweep(k,[(x,0,z,w,w*.89) for x,z,w in [(0,1.832,.195),(0,1.844,.406),(0,1.875,.444),(.024,1.956,.302),(.053,2.051,.257 if I==8 else .152),(.117,2.127,.143 if I==8 else .078),(.18 if I==8 else .394,2.161 if I==8 else 2.078,.012)]],n=25)
 ring(bone if I==8 else gold,0,0,1.868,.439,.012,ry=.39)
 if I==8:
  for i in range(12):
   a=tau*i/12;gem(bone,.034+.291*cos(a),.267*sin(a),1.979,.046,.027,.046,n=7)
 else:sprig((-.114,-.27,1.93),(-.32,-.119,2.202),'Head')
