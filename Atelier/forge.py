from pathlib import Path
from math import *
from concurrent.futures import ThreadPoolExecutor
import subprocess as sp,json,re,shutil,os
os.chdir(Path(__file__).resolve().parent)
runner=os.environ.get('SCULTA', 'sculta')
orders=['Cinder Seraph','All-Seeing Wheel','Fourfold Guardian','Biblically Accurate Angel','Brother Bonk','Holy Water Sprinkler','Collection Plate','Sister Superior','Confessional Booth','Choir Boys','The Exorcist','Medieval Monk','Cathedral Bell','The Inquisitor','The Popemobile']
grove=['Thorn Regent','The Wolfbound','Mildly Intoxicated Druid','Angry Goat','Sacred Goat','Sacred Oak','Bog Witch','Runestone','Mushroom Shaman','Wicker Giant','Forest Nymph','Werewolf','Possessed Scarecrow','Thunder God','Unreasonably Large Boar']
guild=['Catapult','Crossbow','Gunpowder','Scientific Instruments','Extremely Skeptical Philosopher','Man with a Clipboard','Trebuchet Launcher','Field Engineer','Medieval Surgeon','The Viking Raider','Village Witness','Gothic Cathedral','Monastery','Forest Shrine','Stone Circle','Windlass Trebuchet','Powder Mortar','Armillary Sphere']
roster=orders+grove+guild
G='EEB753';I='FFF0CC';D='211B31';B='69392C';W='AD6137';R='AC2640';V='44306F';T='116456';J='55F4C1';H='9ADDF5';S='EBAB7C';F='344359';L='CED4CF';K='101426';U='ED542A'
def vec(*args):return '('+','.join('%.6f'%x for x in args)+')'
def make(name):
 d=Path('models')/name;d.mkdir(exist_ok=True);src=d/'source.sculta';out=d/'model.glb';parts=[];idx=roster.index(name);fac='Order' if name in orders else 'Grove' if name in grove else 'Landmarks' if 41<=idx<=44 else 'Free Cities'
 def emit(n,c,op):
  rgb=vec(*(int(c[i:i+2],16)/255 for i in range(0,6,2)));metal=.55 if c in (G,L,F) else .02
  parts.append(f'{n}_{len(parts)} = {op} | mat("m{c}",color={rgb},metallic={metal},roughness=0.42)')
 def shape(n,c,op,x,y,z,rx=0,ry=0,rz=0):emit(n,c,op+' | rot'+vec(rx,ry,rz)+' | move'+vec(x,y,z))
 def e(c,x,y,z,a,b=None,h=None,r=0,n='form'):shape(n,c,'sphere(1,segs=16,rings=10) | scale'+vec(a,b or a,h or a),x,y,z,0,r)
 def box(c,x,y,z,a,b,h,r=0,n='panel'):shape(n,c,'box'+vec(a,b,h)+' | bevel(all,'+str(round(min(a,b,h)*.13,5))+')',x,y,z,0,r)
 def rod(c,a,b,w,t=None,n='shaft'):
  x,y,z=[q-p for p,q in zip(a,b)];l=hypot(x,y,z);shape(n,c,f'cone({w},{w if t is None else t},{l:.6f},segs=16)',*[(p+q)/2 for p,q in zip(a,b)],0,degrees(acos(z/l)),degrees(atan2(y,x)))
 def post(c,x,y,z,u,w,t=None,n='pillar'):rod(c,(x,y,z),(x,y,u),w,t,n)
 def ring(c,x,y,z,a,b=.02,r=90,k=0,n='rim'):shape(n,c,f'torus({a},{b},segs=40,rings=8)',x,y,z,r,k)
 def cross(x,y,z,s,c=G):
  box(c,x,y,z,.08*s,.07*s,.57*s);box(c,x,y,z+.081*s,.37*s,.075*s,.079*s);e(R,x,y-.04*s,z+.08*s,.043*s)
 def eye(x,y,z,a,c=J):
  e(G,x,y,z,a*1.18,a*.48,a*.89,n='socket');e(I,x,y-a*.15,z,a,a*.53,a*.7,n='sclera');e(c,x,y-a*.6,z,a*.47,a*.17,a*.52,n='iris');e(K,x,y-a*.74,z,a*.19,a*.08,a*.39,n='pupil');e(I,x-a*.13,y-a*.83,z+a*.2,a*.104)
 def spokes(x,y,z,r,num=12):
  for j in range(num):
   a=tau*j/num;e(G,x+r*sin(a),y,z+r*cos(a),r*.06)
 def book(x,y,z,s=1):
  for i in [-1,1]:box(R,x,y+i*.077*s,z,.44*s,.036*s,.55*s,n='binding')
  box(I,x,y,z,.409*s,.128*s,.51*s,n='pages');box(B,x-.21*s,y,z,.068*s,.20*s,.545*s);cross(x,y-.105*s,z,.68*s)
  for i in [-1,1]:box(G,x,y-.1*s,z+i*.22*s,.38*s,.013*s,.019*s)
 def bottle(c,x,y,z,s=1):
  e(c,x,y,z,.122*s,.12*s,.146*s,n='flask');post(c,x,y,z+.07*s,z+.193*s,.064*s);ring(G,x,y,z+.178*s,.065*s,.015*s,0);post(B,x,y,z+.18*s,z+.226*s,.041*s);e(I,x-.044*s,y-.105*s,z+.05*s,.018*s,.015*s,.036*s)
 def mushroom(x,y,z,s):
  post(I,x,y,z,z+.28*s,.059*s,.04*s);e(R,x,y,z+.279*s,.192*s,.192*s,.109*s,n='cap')
  for j in range(7):e(I,x+.13*s*sin(j*.898),y+.13*s*cos(j*.898),z+.354*s,.027*s)
 def horn(x,y,z,s,m=1):
  a=(x,y,z)
  for j,(dx,dz) in enumerate([(.18,.14),(.27,.3),(.24,.51)]):
   b=(x+s*dx*m,y+.036*j,z+dz*m);rod(I,a,b,(.088-j*.028)*m,(.059-j*.028)*m,'horn');a=b
 def wing(x,y,z,s,m,ang=0):
  for j in range(12):
   t=radians(ang+48-j*6);a=(x,y-j*.009,z);b=(x+s*(1.25-.035*j)*cos(t)*m,a[1],z+(1.25-.035*j)*sin(t)*m);rod(I,a,b,.099*m,.004,'primary');rod(G,(x,a[1]-.052*m,z),((b[0]*.72+x*.28),b[1]-.044*m,(b[2]*.72+z*.28)),.051*m,.002,'filigree')
 def wolf(x,y,z,s=1,c=F):
  e(c,x,y,z,.245*s,.235*s,.26*s);e(L,x,y-.195*s,z-.075*s,.14*s,.18*s,.105*s);e(K,x,y-.35*s,z-.036*s,.084*s,.044*s,.05*s)
  for i in [-1,1]:
   rod(c,(x+i*.148*s,y,z+.134*s),(x+i*.26*s,y+.04*s,z+.416*s),.112*s,.003,'ears');e(G,x+i*.11*s,y-.217*s,z+.037*s,.052*s,.023*s,.024*s,-i*24);post(I,x+i*.088*s,y-.287*s,z-.116*s,z-.232*s,.028*s,.002,'fang')
 def wheel(x,y,z,r):
  for a,c,t in [(r,B,.058),(r*.82,G,.021),(r*.31,G,.027)]:ring(c,x,y,z,a,t,0,90)
  for j in range(8):rod(W,(x,y,z),(x,y+r*cos(pi*j/4),z+r*sin(pi*j/4)),.023)
  rod(F,(x-.09,y,z),(x+.09,y,z),.079)
 def face(x,y,z,s=1,c=B,beard=False):
  e(S,x,y-.02*s,z,.204*s,.186*s,.238*s,n='head');e(c,x,y+.021*s,z+.083*s,.221*s,.201*s,.198*s,n='hair');e(S,x,y-.199*s,z-.043*s,.024*s,.028*s,.032*s)
  for i in [-1,1]:
   e(S,x+i*.193*s,y,z,.038*s,.033*s,.061*s);e(K,x+i*.081*s,y-.191*s,z,.052*s,.018*s,.034*s,-i*10);e(H,x+i*.08*s,y-.206*s,z,.017*s);e(c,x+i*.087*s,y-.189*s,z+.061*s,.066*s,.013*s,.012*s,-i*18)
   for j in range(3):rod(c,(x+i*(.052+.045*j)*s,y-.12*s,z+.186*s),(x+i*(.082+.049*j)*s,y-.172*s,z+(.068-.058*j)*s),.052*s,.002,'locks')
  e(D,x,y-.188*s,z-.10*s,.042*s,.012*s,.009*s)
  if beard:
   for j in range(-3,4):rod(c,(x+j*.042*s,y-.131*s,z-.094*s),(x+j*.053*s,y-.222*s,z-(.46-.071*abs(j))*s),.062*s,.002,'beard')
 def robe(x,y,z,s,c,trim):
  post(c,x,y,z+.1*s,z+.84*s,.355*s,.167*s,'robe');post(c,x,y,z+.76*s,z+1.25*s,.149*s,.268*s,'vest');post(D,x,y,z+.76*s,z+.87*s,.192*s);box(G,x,y-.195*s,z+.817*s,.106*s,.034*s,.085*s);post(S,x,y,z+1.22*s,z+1.452*s,.10*s)
  for h,r in [(.13,.351),(.184,.338),(.86,.19),(1.236,.27)]:ring(trim,x,y,z+h*s,r*s,.014*s,0)
  for j in range(16):
   a=tau*j/16;rod(trim if j%4==0 else c,(x+.168*s*sin(a),y-.168*s*cos(a),z+.76*s),(x+.328*s*sin(a),y-.328*s*cos(a),z+.215*s),.013*s,.028*s,'pleat')
  for i in [-1,1]:
   e(D,x+i*.16*s,y-.105*s,z+.086*s,.101*s,.181*s,.086*s);e(trim,x+i*.261*s,y,z+1.204*s,.123*s,.137*s,.122*s);rod(c,(x+i*.26*s,y,z+1.218*s),(x+i*.45*s,y-.17*s,z+.90*s),.09*s,.135*s,'sleeve');e(S,x+i*.466*s,y-.211*s,z+.871*s,.082*s,.083*s,.103*s)
  e(trim,x,y-.25*s,z+1.15*s,.079*s,.035*s,.095*s);e(J if fac=='Grove' else R,x,y-.275*s,z+1.15*s,.044*s,.023*s,.063*s)
 def hat(c):
  post(c,0,0,1.797,1.842,.42);rod(c,(0,0,1.828),(.046,0,2.10),.231,.122);rod(c,(.046,0,2.1),(.28,.02,2.25),.122,.004);ring(G,0,0,1.865,.221,.019,0);e(G,.284,.02,2.227,.038)
 def human(c,h,beard=False):
  robe(0,0,0,1,c,G);face(0,0,1.565,1,h,beard)
 def staff(c=G):
  post(B,-.484,-.248,.012,1.65,.033);ring(c,-.484,-.248,1.79,.149,.024);e(J,-.484,-.248,1.79,.06,.042,.101)
 if name in ['Cinder Seraph','Thorn Regent']:
  fn='Seraph' if idx==0 else 'Regent';parts=(Path('../References')/(fn+'.sculta')).read_text().splitlines()
  for j in range(24):
   a=tau*j/24;e(G,.349*sin(a),.349*cos(a),.241,.013,.013,.032)
  for i in [-1,1]:
   for j in range(5):e(G,i*(.295+.028*j),-.176,1.36-.018*j,.014)
 elif idx in (1,3):
  for j in range(4):ring([G,R,G,I][j],0,0,1.24,1.123-j*.135,.051,90,45*j)
  for j in range(16):
   a=tau*j/16;x=sin(a);z=cos(a);eye(1.12*x,-.054,1.24+1.12*z,.101,H if idx==1 else R);rod(G,(.67*x,0,1.24+.67*z),(.965*x,0,1.24+.965*z),.035,.005)
  e(D,0,0,1.24,.58);eye(0,-.399,1.24,.513,U);ring(G,0,-.525,1.24,.59);spokes(0,-.55,1.24,.59,28)
  if idx==3:
   for i in [-1,1]:
    for t in [-47,0,48]:wing(i*.84,.24,1.24+i*0+t*.014,i,1.12,t)
 elif idx==2:
  e(R,0,0,.921,.52,.693,.343);e(G,0,0,1.24,.451,.49,.331);ring(G,0,0,2.12,.63,.026,0)
  for i in [-1,1]:
   wing(i*.29,.24,1.14,i,1);wing(i*.31,.29,1.05,i,.76,-57)
   for k in [-1,1]:post(I,i*.31,k*.42,.1,.9,.073,.142);post(G,i*.31,k*.42,0,.16,.12,.084)
  face(0,-.42,1.59,1.18,G);wolf(.38,0,1.57,1.13,W);e(B,-.38,0,1.59,.232,.256,.246);e(S,-.38,-.213,1.49,.178,.12,.10);e(I,0,.392,1.69,.232);rod(G,(0,.55,1.68),(0,.86,1.5),.119,.006)
  for i in [-1,1]:horn(-.38+i*.134,0,1.74,i,.6);e(K,-.38+i*.1,-.219,1.621,.028);e(K,i*.129,.57,1.73,.023)
 elif idx==4:human(R,B,True);book(.46,-.32,1.12,1.55);cross(-.465,-.25,1.122,.78);ring(G,0,0,1.955,.279,.023,0)
 elif idx==5:
  post(F,0,0,0,.21,.588,.412);post(G,0,0,.21,1.16,.202,.12);e(H,0,0,.659,.345,.345,.379);ring(G,0,0,.66,.349,.034,0)
  for j in range(8):
   a=j*pi/4;x=cos(a);y=sin(a);rod(G,(0,0,1.14),(.6*x,.6*y,1.315),.069,.106);rod(H,(.6*x,.6*y,1.315),(.62*x,.62*y,1.321),.078);e(H,.71*x,.71*y,1.359,.038)
  cross(0,0,1.505,.73)
 elif idx==6:
  post(B,0,0,0,.12,.42,.33);post(G,0,0,.12,.58,.126,.084);post(G,0,0,.48,.7,.169,.73);ring(G,0,0,.71,.715,.04,0);post(R,0,0,.697,.708,.691)
  for j in range(27):
   a=j*2.4;r=.106*sqrt(j);x=r*sin(a);y=r*cos(a);z=.753+.028*(j%4);post(G,x,y,.714,z,.095);ring(I,x,y,z,.068,.006,0)
 elif idx==7:
  human(D,I);e(D,0,.125,1.41,.329,.152,.537);box(I,0,-.136,1.736,.443,.134,.096);cross(0,-.264,1.06,.525);box(W,.477,-.313,1.16,.118,.042,1.62)
  for j in range(32):box(D,.451,-.34,.391+j*.049,.059 if j%4==0 else .031,.009,.007)
 elif idx==8:
  box(B,0,0,.929,1.22,.89,1.85);box(D,0,-.452,.937,.854,.033,1.516);box(R,0,-.475,.907,.802,.04,1.444)
  for i in [-1,1]:
   post(W,.52*i,-.46,0,1.88,.09);box(W,.325*i,0,2.093,.887,1.065,.126,38*i);e(G,i*.512,-.46,1.883,.104)
  for j in range(-4,5):box(G,j*.066,-.52,1.245,.017,.017,.455);box(G,0,-.521,1.245+j*.054,.554,.016,.014)
  cross(0,0,2.544,.9);cross(0,-.514,.579,.82)
 elif idx==9:
  for j in [-1,0,1]:
   x=j*.68;y=.21*abs(j);s=.72 if j else .84;robe(x,y,0,s,I,R);face(x,y,1.565*s,s,[B,D,G][j+1]);book(x,y-.302,1.01*s,.61);e(D,x,y-.143*s,1.46*s,.026,.02,.039);ring(G,x,y,1.931*s,.209,.012,0)
 elif idx==10:human(F,D);staff();cross(.45,-.293,1.272,1.58,I);ring(R,0,0,1.217,.301,.049,0)
 elif idx==11:human(B,L,True);bottle(J,.475,-.307,.873);bottle(U,-.465,-.301,.896);ring(B,0,0,1.28,.264,.078,0)
 elif idx==12:
  for i in [-1,1]:box(B,i*.64,0,1,.159,.283,2);box(G,i*.64,0,.119,.295,.525,.208)
  box(W,0,0,1.94,1.73,.29,.19);emit('bell',G,'revolve([(0,1.75),(.23,1.68),(.34,1.53),(.39,.95),(.57,.68),(.57,.6),(.48,.6),(.32,.94),(.25,1.48),(0,1.6)],segs=48)');post(D,0,0,.546,1.62,.046);e(B,0,0,.541,.116);cross(0,-.399,1.275,.77,R)
  for z,a in [(.65,.559),(.84,.458),(1.45,.35)]:ring(B,0,0,z,a,.022,0)
 elif idx==13:human(R,L,True);hat(D);book(-.483,-.3,.879,.79);box(D,0,-.184,1.57,.407,.058,.067);eye(.479,-.303,1.102,.169,U);post(G,.479,-.252,.655,1.094,.026)
 elif idx==14:
  box(I,0,0,.5,1.18,2.21,.466);box(F,0,-1.12,.465,.626,.073,.227);box(I,0,.236,1.532,1.14,1.204,.176);box(H,0,.279,1.116,.95,.996,.801);cross(0,.23,1.882,.947);cross(0,-.27,1.147,.653)
  for i in [-1,1]:
   e(G,i*.452,-1.097,.55,.112)
   for k in [-1,1]:wheel(.594*i,.679*k,.354,.29);post(G,i*.494,.236+k*.524,.726,1.513,.045)
  for j in range(-3,4):box(G,j*.075,-1.17,.477,.021,.02,.185)
 elif idx==16:human(F,L);wolf(0,-.024,1.833,.854);box(B,.496,-.31,1.025,.076,.067,1.503);box(L,.551,-.311,1.651,.432,.106,.325,16);e(G,.505,-.377,1.647,.067)
 elif idx==17:human(T,L,True);staff();bottle(W,.465,-.272,1.071,1.38);ring(T,0,0,1.76,.206,.05,0)
 elif idx in (18,19,29):
  boar=idx==29;c=B if boar else I if idx==19 else '756775';e(c,0,.058,.775,.444,.764,.431);e(c,0,-.599,.978,.353,.315,.337);e(S,0,-.901,.92,.216,.108,.141)
  for i in [-1,1]:
   e(K,i*.078,-1,.93,.034);e(U if idx==18 else G,i*.143,-.884,1.081,.045,.026,.031,-i*17);rod(c,(i*.213,-.6,1.137),(i*.487,-.488,1.26),.1,.009)
   if boar:horn(i*.172,-.91,.801,i,.75)
   elif idx==19:horn(i*.18,-.516,1.196,i,1.24)
   else:ring(W,i*.305,-.608,1.32,.22,.058);ring(G,i*.305,-.608,1.32,.151,.019)
   for k in [-1,1]:post(c,i*.248,k*.415,.121,.736,.07,.131);post(K,i*.248,k*.415,0,.154,.097)
  if boar:
   for j in range(11):rod(D,(0,-.352+j*.084,1.113),(0,-.15+j*.084,1.483-j*.024),.104,.004)
  else:rod(c,(0,-.787,.826),(0,-.77,.469),.142,.004)
  if idx==19:ring(G,0,-.521,1.919,.369,.026,0);ring(G,0,-.948,.776,.083,.017)
 elif idx==20:
  post(B,0,0,.064,1.78,.397,.218);eye(0,-.315,1,.178)
  for j in range(10):
   x=cos(j*.628);y=sin(j*.628);rod(W,(0,0,.407),(.735*x,.735*y,.044),.2,.04);z=1.59+j%3*.245;rod(B,(0,0,1.16),(.657*x,.657*y,z),.139,.061);e(T if j%2 else '499350',.623*x,.623*y,z,.455,.453,.416);e(J,.719*x,.719*y,z-.334,.048)
  e('71AC52',0,0,2.23,.61,.58,.46)
 elif idx==21:human(V,T);hat(V);bottle(J,.48,-.242,.945,1.32);staff(G)
 elif idx==22:
  box(F,0,0,.138,1.175,.73,.266);box(F,0,0,.995,.831,.464,1.624);box(F,0,0,1.791,.585,.446,.585,45);ring(G,0,-.233,1.319,.31,.028);eye(0,-.239,1.312,.195)
  for i in [-1,1]:
   for j in range(3):box(J,.111*i,-.236,.425+.172*j,.042,.031,.282,-i*55)
   box(G,.359*i,-.24,.979,.029,.028,1.297)
 elif idx==23:human(V,I,True);mushroom(0,0,1.317,2.27);staff();mushroom(.469,-.225,.855,1.19)
 elif idx==24:
  for j in range(20):
   a=j*pi/10;x=sin(a);y=cos(a);rod(W,(x*.272,y*.272,.381),(x*.452,y*.452,1.642),.026);ring(B,0,0,.385+j*.064,.271+j*.009,.019,0)
  e(U,0,0,1.009,.237,.237,.524);e(B,0,0,1.968,.334);e(G,0,-.291,1.963,.163,.076,.112)
  for i in [-1,1]:rod(B,(.32*i,0,1.441),(.911*i,0,2.116),.111,.074);post(W,.21*i,0,0,.54,.132);horn(.192*i,0,2.123,i)
 elif idx==25:
  human('4C963E',T);staff();
  for i in [-1,1]:
   for j in range(5):e(J if j%2 else T,i*(.441+.047*j),.198,1.523-.164*j,.131,.053,.562,i*(26+25*j))
   for j in range(4):e('FF87AA',i*.062*j,-.131,1.821-.021*j,.046)
 elif idx==26:
  e(F,0,0,1.064,.375,.267,.573);wolf(0,-.182,1.655,1.37);e(L,0,-.196,1.261,.271,.152,.321)
  for i in [-1,1]:
   rod(F,(i*.278,0,1.322),(i*.609,-.153,.742),.179,.106);e(F,i*.614,-.181,.718,.139);rod(F,(i*.102,0,.768),(i*.298,0,.159),.159,.091);e(D,i*.293,-.084,.109,.152,.21,.105)
   for j in range(3):rod(I,(i*(.52+j*.071),-.245,.691),(i*(.539+j*.086),-.347,.479),.038,.002)
 elif idx==27:
  post(B,0,0,.0,1.882,.064);box(W,0,0,1.222,1.716,.135,.132);post(V,0,0,.579,1.33,.353,.203);e(W,0,0,1.571,.241,.249,.291);hat(B)
  for i in [-1,1]:
   e(U,i*.096,-.228,1.584,.067,.025,.029,-i*27);rod(V,(0,0,1.238),(i*.638,0,1.218),.108,.17)
   for j in range(7):rod(G,(i*.58,0,1.217),(i*.952,.015,1.05+.055*j),.021,.008)
  for j in range(-3,4):box(D,j*.034,-.232,1.451,.013,.021,.06,22)
 elif idx==28:
  human(F,I,True);post(W,.486,-.27,.56,1.561,.04);box(L,.482,-.27,1.54,.568,.272,.311);box(G,.481,-.414,1.537,.177,.023,.18,45)
  for i in [-1,1]:wing(i*.163,.019,1.741,i,.394,15)
 elif idx in (30,31,36):
  for i in [-1,1]:
   box(B,i*.457,0,.365,.154,1.836,.128);box(W,i*.438,0,.811,.113,.138,1.113);rod(B,(i*.46,-.714,.41),(i*.46,0,1.256),.064)
   for j in [-1,1]:wheel(i*.562,j*.605,.31,.253)
  for y in [-.6,.6]:box(W,0,y,.416,1.061,.146,.139)
  box(F,0,0,1.239,1.123,.115,.116)
  if idx==31:
   box(B,0,0,1.28,.146,1.911,.163);rod(L,(0,.79,1.389),(0,-1,1.389),.029);rod(G,(0,-1,1.389),(0,-1.331,1.389),.095,.001)
   for i in [-1,1]:rod(F,(0,-.731,1.259),(1.193*i,-.217,1.28),.07,.026);rod(I,(1.193*i,-.217,1.28),(0,.695,1.391),.011)
  else:
   rod(W,(0,-.562,.71),(0,.917,2.145),.112,.074);e(B,0,.89,2.123,.259,.24,.134);e(F,0,.89,2.23,.177)
   if idx==36:
    box(F,0,-.514,.727,.59,.413,.422);box(W,0,.873,2.443,.451,.536,.058);post(B,0,.872,2.45,2.792,.043);rod(G,(0,.74,2.621),(0,1.098,3.021),.034);e(F,0,1.093,3.025,.066)
 elif idx==32:
  post(W,0,0,.03,1.073,.415);e(B,0,0,.556,.513,.513,.652);box(D,0,-.481,.561,.351,.045,.351,45);e(U,0,-.51,.56,.09,.031,.139)
  for z,a in [(.091,.441),(.27,.481),(.81,.481),(1.009,.443)]:ring(F,0,0,z,a,.045,0)
  rod(I,(0,0,1.17),(.124,0,1.432),.036);e(U,.129,0,1.489,.078,.073,.123)
 elif idx==33:
  for j in range(3):rod(W,(0,0,1.28),(.611*sin(j*tau/3),.611*cos(j*tau/3),.037),.057,.023)
  e(F,0,0,1.289,.16);ring(G,0,0,1.489,.421,.023);spokes(0,0,1.489,.421,20);rod(G,(0,.48,1.289),(0,-.65,1.79),.074,.193);rod(H,(0,-.65,1.79),(0,-.688,1.81),.164)
 elif idx==34:human(I,L,True);book(.445,-.305,1,.83);ring(G,-.08,-.215,1.571,.065,.009);box(F,.084,-.198,1.665,.129,.023,.023,26)
 elif idx==35:
  human(F,B);box(B,.34,-.347,1.048,.458,.054,.59,-9);box(I,.34,-.38,1.048,.397,.022,.521,-9);box(L,.303,-.401,1.293,.169,.033,.074,-9)
  for j in range(6):box(F,.328+j*.008,-.4,1.186-.057*j,.271,.01,.011,-9)
 elif idx==37:
  human(B,'CD6532');post(G,0,0,1.765,1.892,.252,.16);post(F,-.462,-.274,.601,1.396,.035);ring(L,-.462,-.274,1.434,.124,.031)
  for i in [-1,1]:ring(G,.091*i,-.196,1.579,.074,.016);e(H,.091*i,-.197,1.579,.062,.021,.061)
 elif idx==38:
  human('275B60',K);hat(K);rod(I,(0,-.125,1.546),(0,-.52,1.389),.114,.004);bottle(R,-.46,-.254,1);box(L,.467,-.271,1.222,.171,.031,.413)
  for i in [-1,1]:ring(G,i*.087,-.203,1.595,.067,.015)
 elif idx==39:
  human(B,'C55129',True);e(F,0,0,1.788,.258,.24,.171);ring(G,0,0,1.752,.249,.024,0);e(R,.463,-.299,1.041,.393,.078,.393);ring(G,.463,-.369,1.041,.363,.026);e(F,.463,-.397,1.041,.119);spokes(.463,-.379,1.041,.324)
  for i in [-1,1]:horn(.203*i,0,1.836,i,.69)
 elif idx==40:human('A34B2E',B);box(B,0,-.335,.966,.876,.373,.284);[e(R if j%2 else T,j*.15,-.336,1.126,.083) for j in range(-2,3)]
 elif idx in (41,42):
  box(F,0,0,.069,2.94,3.14,.138);box(I,0,0,.961,1.46,2.62,1.669)
  for i in [-1,1]:
   box(R if idx==42 else F,.376*i,0,2.097,1.173,2.9,.133,43*i)
   for j in range(5):
    y=-1.15+.572*j;box(L,i*.766,y,.83,.177,.139,1.44);box(G,i*.766,y,1.521,.198,.189,.08);box(H,i*.748,y+.159,1.13,.06,.152,.684)
   if idx==41:
    x=i*.978;box(L,x,-1,1.296,.553,.654,2.39);post(F,x,-1,2.46,3.563,.455,.005);cross(x,-1,3.642,.45)
    for j in range(4):box(I,x,-1,.235+j*.706,.646,.759,.086)
    for j in [-1,1]:box(D,x+j*.1,-1.339,2.011,.13,.053,.395);box(H,x+j*.1,-1.37,2.012,.073,.02,.321)
   else:
    box(W,i*1.037,0,.601,.612,2.86,.932);box(R,i*1.03,0,1.18,.76,3,.113,i*-19)
  box(B,0,-1.34,.53,.547,.115,.78);e(B,0,-1.34,.919,.275,.067,.267);ring(G,0,-1.414,.921,.253,.024);cross(0,-1.429,.714,.63);e(V,0,-1.33,1.584,.414,.034,.414);ring(G,0,-1.38,1.584,.42,.035)
  for j in range(12):
   a=j*pi/6;e(H if j%2 else R,.241*sin(a),-1.379,1.584+.241*cos(a),.058,.027,.139,j*30)
  cross(0,-1.209,2.674,.796)
 elif idx in (43,44):
  post(T,0,0,0,.138,1.659,1.577);ring(G,0,0,.143,1.422,.019,0);ring(J,0,0,.143,.561,.017,0)
  for j in range(12):
   a=tau*j/12;x=sin(a);y=cos(a);h=1.24+.135*cos(3*a) if idx==44 else .377;post(F,x*1.28,y*1.28,.114,h,.198,.144);ring(G,x*1.28,y*1.28,h-.097,.164,.017,0);e(J,x*1.28,y*1.28,h,.068)
   if j%2==0 and idx==44:rod(L,(1.28*x,y*1.28,h),(1.28*sin(a+pi/6),1.28*cos(a+pi/6),1.24),.151)
   if idx==43:
    rod(W,(0,0,.72),(.82*x,.82*y,.167),.2,.045);rod(B,(0,0,1.018),(1.11*x,1.11*y,2.139),.19,.068);e(T if j%2 else '62983A',1.11*x,1.11*y,2.23,.57,.59,.461);post(G,.974*x,.974*y,1.491,1.963,.012);e(J,.974*x,.974*y,1.467,.041,.035,.091)
  if idx==43:post(B,0,0,.151,2.512,.393,.271);e(T,0,0,2.632,1.097,1.097,.55);eye(0,-.381,1.086,.23)
  else:post(D,0,0,.14,.39,.332);e(J,0,0,.633,.144,.144,.255)
 elif idx in (45,46):
  for i in [-1,1]:
   box(W,i*.421,0,.331,.113,1.81,.123);box(B,0,i*.702,.299,.991,.116,.114);wheel(i*.57,0,.389,.329)
   if idx==45:
    for k in [-1,1]:rod(B,(i*.421,k*.81,.385),(i*.421,0,1.59),.064)
  if idx==45:
   rod(F,(-.57,0,1.559),(.57,0,1.559),.086);rod(W,(0,-.571,1.206),(0,1.57,2.529),.066);box(F,0,-.568,.987,.474,.359,.459)
   for i in [-1,1]:rod(I,(0,1.57,2.529),(.116*i,1.246,1.471),.014)
   e(B,0,1.246,1.446,.189,.19,.069);e(F,0,1.246,1.56,.137)
  else:
   rod(F,(0,.449,.429),(0,-.488,1.488),.226,.316);rod(G,(0,-.452,1.447),(0,-.496,1.499),.338);rod(K,(0,-.496,1.499),(0,-.5,1.505),.261)
   for j in range(3):e(D,0,.26+j*.241,.382,.129)
 elif idx==47:
  post(B,0,0,.05,.29,.552,.217);post(G,0,0,.241,.654,.182,.065);e(H,0,0,1.43,.265)
  for j in range(6):ring(G if j%2 else W,0,0,1.43,.489+j*.066,.022,34*j,23*j)
  for j in range(12):e(I,.671*sin(j*pi/6),0,1.43+.671*cos(j*pi/6),.036)
 # Distinct outer silhouettes, mantle fastenings, braids and vambraces.
 if idx in (4,7,10,11,13,16,17,21,23,25,28,34,35,37,38,39,40):
  coat={4:R,7:D,10:F,11:B,13:V,16:F,17:T,21:V,23:U,25:T,28:F,34:I,35:B,37:'B56028',38:K,39:R,40:W}[idx]
  for i in [-1,1]:
   if idx in (10,13,16,17,21,25,28,39):
    for j in range(5):
     x=i*(.06+.072*j);rod(coat,(i*.205,.10,1.286),(x,.327,.127+.051*j),.102,.111,'cape');e(G,x,.329,.107+.051*j,.021)
   if idx in (4,7,11,13,17,23,34,38):
    rod(I if idx not in (34,7) else G,(i*.125,-.214,1.246),(i*.071,-.171,.826),.037,.033,'stole');rod(G,(i*.071,-.17,.79),(i*.139,-.32,.241),.024,.033,'stole')
   if idx in (16,28,37,39):
    for j in range(3):e(F if j%2==0 else G,i*(.31+.035*j),-.048,1.267-.069*j,.147,.164,.077,-i*22,'armour')
   if idx in (7,21,25):
    for j in range(11):e(I if idx==7 else T,i*(.198+.017*(-1)**j),-.117,1.614-j*.045,.039,.047,.048,n='braid')
   for j in range(4):e(S,i*(.431+j*.023),-.269,.846,.016,.026,.041,n='finger')
  if idx in (4,11,16,17,23,28,39):
   for i in [-1,1]:e(B if idx==4 else I,i*.059,-.201,1.478,.087,.036,.028,i*18,'whiskers')
 if idx==2:
  for j in range(15):
   a=j*tau/15;e(W,.38+.254*sin(a),.051,1.579+.268*cos(a),.093,.176,.126,j*24,'mane')
  e(G,.38,-.15,1.569,.233,.168,.22);e(I,.38,-.322,1.487,.133,.061,.091);e(D,.38,-.376,1.52,.059,.031,.034)
  for i in [-1,1]:e(D,.38+i*.092,-.297,1.588,.034,.025,.021,-i*25)
 if idx in [1,3,22]:
  for j in range(32):
   a=j*tau/32;r=.302 if idx==22 else 1.009;e(G,r*sin(a),-.267 if idx==22 else -.021,(1.318 if idx==22 else 1.24)+r*cos(a),.009,.011,.022,j*11.25,'engraving')
 src.write_text('\n'.join(parts)+'\n');result=sp.run([runner,'eval','--strict','--scene','--out',out,'--render',d/'preview.png','--size','448','--view','iso',src],capture_output=True,text=True)
 if result.returncode:raise ValueError(name+result.stderr[-400:]+result.stdout[-300:])
 result=sp.run([runner,'inspect',out],capture_output=True,text=True);m=re.search(r'V=(\d+) F=(\d+) WT=ok NM=0 .*?size=\[(.*?)\]',result.stdout);assert m,(name,result.stdout[:250]);return dict(name=name,faction=fac,vertices=int(m[1]),triangles=int(m[2]),size=m[3],parts=len(parts))
if __name__=='__main__':
 assert len(set(roster))==len(roster)
 records=list(ThreadPoolExecutor(4).map(make,roster));Path('audit.json').write_text(json.dumps(records,indent=2));print(len(records),'models',sum(x['triangles'] for x in records),'triangles')
