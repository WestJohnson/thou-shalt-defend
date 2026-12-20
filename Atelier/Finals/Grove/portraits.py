palettes={0:{skin:'b9694a',hair:'07353f',cloth:'093639'},1:{skin:'c27a61',hair:'372535',cloth:'522237'},2:{hair:'e3c4a0',skin:'f59867'},3:{fur:'817385',jade:'ff4335'},4:{fur:'fff0cb'},6:{skin:'a4c19d',hair:'bac789',cloth:'3d204c'},8:{cloth:'5b3048',hair:'efb696'},9:{cloth:'87532e',jade:'ff6134'},10:{skin:'bcd487',hair:'218059',cloth:'19513d'},11:{hair:'524560',jade:'ffb537'},12:{cloth:'632651',hair:'eab45c',skin:'c49051',jade:'ff5534'},13:{hair:'e6d3aa',skin:'b86b4f',cloth:'213251',jade:'83eaff'},14:{fur:'4d2d36'}}

def portrait():
 broad=I in (1,2,13);W={1:.151,13:.166,2:.159,6:.128,8:.156,10:.132}.get(I,.142);H={13:1.07,2:.92,8:.91,6:1.08}.get(I,1)
 def shape(v,t,i):
  x,y,z=v;z=1.72+(z-1.72)*H
  if y<0:
   y-=(-sin(t))**3*(.021*exp(-(x/.023)**2-((z-1.686)/.043)**2)-.009*exp(-((abs(x)-.065)/.04)**2-((z-1.727)/.022)**2)+.008*exp(-((z-1.648)/.014)**2))
  return V((x,y,z))
 sweep(skin,[(0,y,z,r*W,d) for z,r,y,d in [(1.555,.17,-.087,.023),(1.573,.45 if broad else .34,-.068,.064),(1.609,.79 if broad else .62,-.035,.108),(1.646,.85,-.018,.133),(1.674,.94,-.012,.143),(1.688,.97,-.009,.149),(1.705,.98,-.003,.151),(1.729,.99,.002,.154),(1.752,1,.003,.159),(1.79,1,.009,.158),(1.84,.9,.015,.14),(1.887,.58,.023,.105),(1.909,.22,.02,.042)]],n=40,custom=shape)
 for s in sides:
  X=s*.064;Z=1.725;size=.78 if broad else 1
  def eye(k,pts,r):sweep(k,[(s*x,y,z,w*r) for x,y,z,w in pts],n=8,axis=(0,0,1))
  eye(bone,[(.019,-.154,Z-.008,.1),(.047,-.151,Z,.84),(.073,-.143,Z+.003,1),(.102,-.125,Z+.009,.5),(.112,-.115,Z+.016,.04)],.019*size)
  for k,offset,w,h in [(ink,0,.018,.021),(jade,.002,.015,.018),(black,.004,.007,.015),(light,.006,.004,.004)]:gem(k,X+(.006 if k==light else 0),-.162-offset,Z+(.01 if k==light else .001),w,h*size,.005)
  eye(black,[(.018,-.16,Z-.006,.1),(.046,-.166,Z+.013*size,.52),(.079,-.155,Z+.021*size,1),(.104,-.134,Z+.019,.78),(.128,-.109,Z+.034,.02)],.0058)
  eye(hair,[(.017,-.162,1.753,.42),(.052,-.154,1.762,.96),(.085,-.137,1.771,.69),(.125,-.095,1.766,.04)],.012 if broad else .007)
  eye(red if I in (0,6,10) else hide,[(.086,-.137,1.705,.75),(.093,-.134,1.686,.46),(.108,-.11,1.661,.03)],.005)
  plume(skin,(s*.115,0,1.686),(s*(.245 if not broad else .177),.024,1.79),.04,bend=(0,-.024,-.021),flat=.5);ring(gold,s*.164,-.026,1.673,.025,.004,vertical=True,N=14);gem(jade,s*.164,-.03,1.628,.009,.025,.01)
  if broad and I!=1:
   for l in range(6):plume(hair,(s*l*.021,-.141+.0017*l*l,1.648+.004*l),(s*(.028+.017*l),-.192,1.54-(.19 if I!=1 else .026)+l*.024),.036,bend=(s*.01,-.033,.012))
   plume(hair,(0,-.163,1.661),(s*.129,-.184,1.599),.022,bend=(s*.009,-.03,.007))
 sweep(hide if broad else red,[(-.044,-.144,1.641,.001),(-.014,-.159,1.644,.004),(0,-.16,1.642,.003),(.02,-.158,1.644,.004),(.042,-.144,1.645,.001)],n=7)
 sweep(hair,[(0,.073,1.61,.136,.108),(0,.063,1.758,.164,.133),(0,.024,1.818,.167,.175),(0,.02,1.897,.124,.139),(0,0,1.93,.045,.06)],n=24)
 for s in sides:
  for l in range(7):
   a=l*.39;plume(hair,(0,.015,1.915),(s*(.17*sin(a)+.042),.17*cos(a),1.19+.085*cos(l*4) if not broad else 1.5+.059*cos(l*4)),.068,bend=(s*.072*sin(a),.087*cos(a),.088),flat=.6)
  for l in range(5):plume(hair,(s*.02,.012,1.903),(s*(.066+l*.024),-.166+.004*l*l,1.801-l*.018),.035,bend=(s*.027,-.083,.04),flat=.45)
  J=joint('Plait'+str(s),(s*.16,-.098,1.75),(s*.196,-.246,1.23),'Head');secondary[J]=s*7
  for l in range(3):
   path=[]
   for t in np.linspace(0,1,19 if low else 39):
    a=t*9*pi+l*tau/3;path.append((s*(.154+.048*sin(t*4)+.021*cos(a)),-.092-.168*t+.013*sin(a),1.775-.54*t,.018*(1.2-.45*t)))
   sweep(hair if l<2 else hide if I==1 else hair,path,J,7)
  ring(gold,s*.118,-.26,1.236,.03,.009,J,N=12);plume(hair,(s*.118,-.26,1.24),(s*.145,-.29,1.107),.032,J)

def crown():
 for s in sides:
  path=[(.092,.02,1.831,.05),(.174,.045,1.996,.044),(.32,.042,2.066,.039),(.481,.014,2.13,.03),(.59,.02,2.25,.022),(.625,.04,2.39,.012),(.583,.036,2.51,.001)]
  def tine(P,k=wood):sweep(k,[(s*x,y,z,r) for x,y,z,r in P],n=11,axis=(0,1,0))
  tine(path)
  for l,(x,y,z,r) in enumerate(path[1:5]):
   u=.17+.05*sin(l*3+s);tine([(x,y,z,r*.87),(x-.027,y-.02,z+.09,r*.6),(x-.089,y-.036,z+u,r*.31),(x-.081,y,z+u+.114,.001)],bone)
   tine([(x,y,z,r*.79),(x+.088,y+.048,z+.017,r*.51),(x+.147,y+.05,z+.101,.001)])
   if l%2: sprig((s*x,y,z),(s*(x+.12),y-.028,z+.115),'Head',4)
  ring(gold,s*.4,0,2.032,.053,.008,vertical=True);gem(jade,s*.4,0,1.94,.017,.051,.016)
  sweep(gold,[(0,-.186,1.776,.009),(s*.082,-.165,1.825,.008),(s*.169,-.07,1.829,.006)])
 sigil(0,-.185,1.828,'Head',.77)

def mantle(s,J,k,R,z):
 for row in range(3):
  for l in range(6 if not low else 4):
   a=-1.3+l*(2.6/(5 if not low else 3));x=s*R*cos(a);y=R*sin(a);h=z-row*.052
   plume(k if row!=1 else (hair if k==fur else leaf),(x*.63,y*.64,h),(x*1.55+.053*s,y*1.41,h+.205-row*.115 if I in (0,10) else h-.235+.04*cos(l*7)),.067,J,(x*.34,y*.36,.075),.44)

def robe(slim):
 J='Chest';W=.24 if slim else .313
 sweep(cloth,[(0,0,z,w,d) for z,w,d in [(.8,.227,.158),(.986,.165,.128),(1.09,.18,.135),(1.21,W*.86,.16),(1.335,W,.195),(1.394,W,.178),(1.46,W*.8,.116),(1.513,.093,.083)]],['Pelvis','Pelvis',{'Chest':.55,'Pelvis':.45},J,J,J,J,J],24)
 sweep(skin,[(0,0,1.436,.106),(0,0,1.553,.076),(0,0,1.658,.086)],'Neck',15)
 for i in range(3):ring(gold,0,0,1.455+i*.03,.173-i*.021,.013,J,ry=.142-i*.015)
 for s in sides:
  for i in range(3):
   sweep(gold if i==0 else hide,[(s*W*.7,-.093,1.448-i*.036,.019),(s*.126,-.18,1.371-i*.044,.021),(0,-.203+i*.008,1.322-i*.054,.025),(-s*.172,-.093,1.176-i*.042,.013)],J,8,.44)
  mantle(s,J,leaf if I in (0,10) else fur if I in (1,11,13) else cloth,W+.037,1.448)
 sigil(0,-.23,1.33,J,1.13);gem(jade,0,-.242,1.256,.022,.04,.019,J)
 for i in range(3):ring(hide if i==1 else gold,0,0,.96+i*.05,.196 if i==1 else .21,.046 if i==1 else .009,'Pelvis',ry=.146 if i==1 else .174)
 sigil(0,-.201,1.01,'Pelvis')
 for i in range(14):
  a=i*tau/14;x=sin(a);y=-cos(a);J=joint('Hem'+str(i),(x*.2,y*.15,.97),(x*.35,y*.28,.32),'Pelvis');secondary[J]=4*cos(a)
  z=.28+.13*cos(a*3)+(.28 if I==0 or I in (1,11,13) and y<-.42 else 0)
  for k,w,dr in [(gold,1,.0),(cloth if i%3 else hide,.93,.012)]:
   if low and k==gold:continue
   sweep(k,[(x*(r+dr),y*(r*.84+dr),h,width*w,.017) for r,h,width in [(.2,.971,.057),(.25,.84,.071),(.297,.69,.082),(.362,z+.084,.078),(.39,z+dr,.009)]],J,8,axis=(cos(a),sin(a),0))

def person():
 slim=I in (0,6,8,10,12);J=joint('Pelvis',(0,0,.84),(0,0,1.04));joint('Chest',(0,0,1.04),(0,0,1.47),J);joint('Neck',(0,0,1.47),(0,0,1.595),'Chest');joint('Head',(0,0,1.595),(0,0,1.92),'Neck');strike.update(Chest=(14,0,11),Head=(-12,0,-9))
 if I==9:return wicker()
 robe(slim)
 if I==11:canine(1.735,1.24)
 elif I==12:straw()
 else:portrait()
 if I==0:crown();strike['Arm1']=(-24,0,21);strike['Elbow1']=(-37,11,6)
 if I==13:strike['Arm1']=(-74,12,22);strike['Chest']=(24,0,18)
 if I==11:strike['Arm-1']=(-63,-12,-17);strike['Chest']=(27,0,0)
 if I==1:canine(1.95,.92)
 if I==13:
  for s in sides:
   for l in range(8):plume(bone if l%2 else gold,(s*.144,-.026,1.792),(s*(.239+l*.027),.091,2.17-.044*l),.03,bend=(s*.037,0,-.04))
 if I in (6,8,12):hat()
 if I==10:
  for s in sides:
   sprig((0,-.185,1.807),(s*.204,-.113,1.94),'Head')
   for l in range(4):plume(leaf,(s*.103,.1,1.22),(s*(.53+.133*sin(l)),.29,1.956-l*.329),.12,'Chest',(s*.137,0,.113))
 for s in sides:
  t=str(s);a=(s*.137,0,.874);k=(s*.21,-.09,.49);p=(s*.22,0,.129)
  if I==0:k=(s*.366,-.134,.615);p=(-s*.135,-.312,.52+.052*s)
  A=joint('Thigh'+t,a,k,J);B=joint('Calf'+t,k,p,A);F=joint('Boot'+t,p,(p[0],p[1]-.16,p[2]-.05),B);ik[B]=p
  sweep(ink,[(*a,.116),(*V(a).lerp(V(k),.44),.126),(*k,.093),(*V(k).lerp(V(p),.34),.095),(*p,.056)],[A,A,{A:.5,B:.5},B,B],14)
  x,y,z=p;sweep(hide,[(x,y,z+.1,.086,.087),(x,y,z,.077,.087),(x,y-.048,z-.068,.091,.151),(x,y-.061,z-.125,.089,.17)],F,13);ring(gold,x,y,z+.09,.087,.008,F)
  a=(s*(.245 if slim else .31),0,1.396);e=(s*.433,-.041,1.101);p=(s*.525,-.285,1.014 if I!=0 else 1.216)
  A=joint('Arm'+t,a,e,'Chest');B=joint('Elbow'+t,e,p,A);F=joint('Grip'+t,p,(p[0],p[1],p[2]-.124),B);strike.setdefault(A,(-46 if s==1 else 14,s*11,s*9));strike.setdefault(B,(-29 if s==1 else -15,0,0));strike[F]=(22,0,0)
  r=.078 if slim else .112
  sweep(fur if I==11 else skin if I in (1,10,13) else cloth,[(*a,r),(*V(a).lerp(V(e),.23),r*1.23),(*V(a).lerp(V(e),.56),r*1.12),(*V(a).lerp(V(e),.84),r*.82),(*e,r*.81),(*V(e).lerp(V(p),.32),r*.93),(*p,.046)],[A,A,A,A,{A:.48,B:.52},B,B],14)
  for l in range(5):
   c=V(e).lerp(V(p),.24+l*.163);d=V(e).lerp(V(p),.42+l*.163);w=r*(1.11-l*.115);sweep(gold if l in (0,4) else hide,[(*c,w),(*c.lerp(d,.25),w+.006),(*d,w-.008)],B,12)
  x,y,z=p;K=fur if I==11 else hide;gem(K,x,y,z-.047,.065,.091,.057,F)
  for l in range(4):
   h=z-.011-l*.031;sweep(K,[(x+s*.042,y,h,.02),(x+s*.036,y-.062,h,.019),(x-s*.021,y-.074,h-.007,.015),(x-s*.043,y-.052,h-.014,.009)],F,7)
   if I==11:plume(bone,(x+s*.037,y-.053,h),(x+s*.13,y-.201,h-.066),.021,F)
  plume(K,(x-s*.05,y,z),(x+s*.012,y-.083,z-.041),.023,F,(-s*.016,-.016,.01),.9)
  if s==1:weapon(F,p)
 if I==0:
  for l in range(3):ring(gold if l==1 else leaf,0,0,.037+l*.028,.42-l*.063,.013,'Root',N=40)
  for l in range(9):
   a=l*tau/9;sprig((.34*cos(a),.34*sin(a),.054),(.494*cos(a),.494*sin(a),.226),'Root',4)
