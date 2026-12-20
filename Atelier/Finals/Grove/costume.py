def folklore():
 J='Chest';H='Pelvis'
 if I==2:
  # Cellarer's apron, crooked rope, barrel at the hip
  sweep(hide,[(0,-.208,.368,.224,.059),(0,-.184,.465,.251,.102),(0,-.148,.839,.241,.151),(0,-.122,1.043,.202,.123),(0,-.114,1.156,.15,.081)],H,15)
  for l in range(3):ring(gold if l==1 else wood,0,-.091,1+l*.026,.238,.014,H,ry=.188)
  for l in range(8):
   x=.237*cos(l*tau/8);y=.18*sin(l*tau/8);plume(leaf,(x,y-.093,1.033),(x*1.31,y*1.23-.1,.762+.041*sin(l)),.062,H)
  for l in range(9):
   a=tau*l/9;sweep(wood,[(.298+r*cos(a),-.125+r*sin(a),z,.041) for z,r in [(.575,.082),(.69,.104),(.843,.083)]],H,6)
  for z in (.601,.819):ring(steel,.298,-.125,z,.123,.012,H)
  for l in range(7):
   a=l*2.399;gem(red,-.273+.064*sin(a),-.241+.035*cos(a),.921-.023*l,.035,.042,.035,H)
  strike['Chest']=(11,-21,7);strike['Arm-1']=(-38,8,21);strike['Elbow-1']=(-61,0,24)
 if I==6:
  # Marsh veil, willow streamers and crescent charm
  for s in sides:
   for i in range(5):
    x=s*(.195+i*.047);y=.016+i*.047;z=.13+.095*i
    A=joint('Veil'+str(s)+'_'+str(i),(x*.59,y,1.83),(x,y+.18,z),'Head');secondary[A]=3*s+sin(i)
    sweep(cloth if i%2 else ink,[(x*.6,y,1.85,.083,.047),(x*.86,y+.015,1.462,.108,.038),(x,y+.111,1.144,.119,.033),(x*1.19,y+.146,.674,.123,.023),(x*1.38,y+.15,z,.006,.004)],A,8)
    plume(leaf,(x*.6,y-.092,1.83),(x*1.063,y-.082,1.246+.117*cos(i)),.033,A,(.059*s,-.068,.012))
  sweep(bone,[(.273+.091*cos(a),-.332,1.755+.105*sin(a),.014*(.04+sin(pi*i/16))) for i,a in enumerate(np.linspace(1.05,5.21,17))]);gem(jade,.269,-.333,1.732,.019,.04,.015)
  strike['Arm1']=(-42,21,28);strike['Elbow1']=(-4,13,-18);strike['Head']=(-6,14,5)
 if I==8:
  # ivory gills under the cap and a living shelf fungus skirt
  for i in range(22 if not low else 12):
   t=i*tau/(12 if low else 22);plume(bone,(.181*sin(t),.154*cos(t),1.839),(.413*sin(t),.361*cos(t),1.86),.023,'Head',(0,0,-.031),.57)
  for i in range(13):
   t=i*2.4;z=.46+.043*i;x=.298*sin(t);y=.263*cos(t);w=.164-.04*cos(i)
   sweep(bone,[(x*.7,y*.7,z-.13,.039),(x,y,z,.026)],H,7)
   sweep(red if i%2 else hide,[(x,y,z,.054,.044),(x,y,z+.019,w,.78*w),(x,y,z+.066,w*.61,w*.51),(x,y,z+.096,.024,.019)],H,10)
   gem(bone,x,y-w*.5,z+.066,.018,.012,.018,H,6)
  strike['Chest']=(27,7,-5);strike['Arm1']=(-67,-8,11)
 if I==10:
  # Split seed pods and flowering vines
  for s in sides:
   for i in range(4):
    x=s*(.071+.057*i);y=-.23+i*.031;z=.082+.158*i
    plume(leaf,(s*.114,-.087,1.02),(x*1.59,y,z),.093,H,(s*.046,-.15,.13),.38)
    sweep(jade,[(s*.114,-.135,1.01,.005),(s*.167+x*.22,y-.127,.712+.064*i,.008),(x*1.59,y,z,.001)],H,5)
    sprig((s*.121,-.169,1.007),(s*.415,-.189,.611+.175*i),H,4)
   for i in range(5):
    t=i*tau/5;plume(rose,(s*.251,-.194,1.39),(s*.251+.089*cos(t),-.219,1.39+.092*sin(t)),.036,J,(0,-.036,0))
  strike['Arm-1']=(-41,6,-46);strike['Arm1']=(-19,-16,38)
 if I==11:
  # hunched pectoral sweep, belly and digitigrade feet
  for s in sides:
   for i in range(5):
    x=s*(.053+.047*i);plume(fur,(x,-.152,1.438),(x*.64,-.196,1.111+i*.041),.074,J,(s*.039,-.075,.011),.68)
   for l in range(4):
    x=s*(.129+.06*l);plume(hair,(x,-.129,1.489),(x*1.24,-.191,1.283+.03*l),.052,J,(s*.055,-.069,0),.76)
    x=s*(.143+.049*l);plume(ink,(x,-.047,.176),(x,-.239,.029),.061,'Boot'+str(s),(0,-.043,.019),.86);plume(bone,(x,-.172,.075),(x,-.279,.019),.027,'Boot'+str(s),(0,-.032,.016),.8)
  T=joint('Brush',(0,.127,.888),(0,.669,.47),H);secondary[T]=14
  sweep(fur,[(0,.107,.898,.068),(-.12,.377,.63,.096),(-.189,.611,.482,.145),(-.32,.821,.462,.099),(-.453,.952,.516,.005)],T,11)
 if I==12:
  for s in sides:
   for i in range(11):
    x=s*(.08+.013*i);plume(hair,(x,0,.973),(s*(.193+i*.029),-.134,.406+.14*sin(4*i)),.027,H,(s*.027,-.117,.051))
    plume(hair,(s*.416,-.062,1.107),(s*(.52+.13*sin(i)),.04*cos(i)-.171,.903+.086*cos(i)),.016,'Elbow'+str(s))
   sweep(wood,[(0,.122,1.313,.048),(s*.432,.112,1.353,.036),(s*.811,.122,1.391,.023)],J,7)
   for i in range(5):plume(ink,(s*.407,.121,1.353),(s*(.635+.044*i),.138,1.167+.046*i),.043,J)
  strike['Head']=(31,26,42);strike['Arm-1']=(-39,0,-45);strike['Arm1']=(-42,0,44)
