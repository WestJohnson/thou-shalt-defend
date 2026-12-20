/* The orchard of St Spillikin. Offline Canvas painting for the two Vale plates.
   Coordinates in cropped full-bleed plate space. All geography shared between lights. */
function paintVale(night, ss){
'use strict';
const W=1920,H=960,L=172.8,T=192,CW=196.8,RH=145.92,R=W-L,B=921.6;
const foot=r=>T+RH*(r+.85), geo={plots:[],arches:[],intrusion:0};
const {sin,cos,abs,max,min,sqrt,floor,PI}=Math, TAU=PI*2;
let seed=947;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const u=(a,b)=>a+(b-a)*rand(), pick=a=>a[floor(rand()*a.length)], coin=(p=.5)=>rand()<p;
const times=(n,fn)=>{for(let i=0;i<n;i++)fn(i)}, sat=a=>max(0,min(1,a));
function layer(s=ss){const m=document.createElement('canvas');m.width=W*s;m.height=H*s;const g=m.getContext('2d',{willReadFrequently:true});g.scale(s,s);g.lineCap='round';g.lineJoin='round';return g}
const main=layer();let g=main;
const c=(d,n)=>'#'+(night?n:d),ink=c('302033','131332'),deep=c('153f3d','0a1f3d'),ivory=c('fff2ce','b4e7ff'),white=c('fffcda','d8ffff');
const gold=c('ffa92e','dc792c'), goldHi=c('ffeb82','ffcc64'), wine=c('ac263c','75244a'), scarlet=c('f24736','c24151');
function stops(gd,a){a.forEach((v,i)=>gd.addColorStop(i/(a.length-1),v));return gd}
const grad=(x,y,X,Y,...a)=>stops(g.createLinearGradient(x,y,X,Y),a), down=(y,Y,...a)=>grad(0,y,0,Y,...a);
const run=(fn)=>{g.save();fn();g.restore()}, at=(x,y,s,fn,a=0,sy=s)=>run(()=>{g.translate(x,y);g.rotate(a);g.scale(s,sy);fn()}), fade=(a,fn)=>run(()=>{g.globalAlpha*=a;fn()});
function mark(p,f,o,w=2){if(f){g.fillStyle=f;g.fill(p)}if(o){g.lineWidth=w;g.strokeStyle=o;g.stroke(p)}return p}
const path=(d,f,o,w)=>mark(typeof d==='string'?new Path2D(d):d,f,o,w), line=(d,o,w=2)=>path(d,null,o,w);
function poly(a,f,o,w){let p=new Path2D;p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);p.closePath();return mark(p,f,o,w)}
function oval(x,y,w,h,f,o,l,a=0){let p=new Path2D;p.ellipse(x,y,w,h,a,0,TAU);return mark(p,f,o,l)}
function rect(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)}
function wash(x,y,w,h,clr,str=1,a=0){at(x,y,w,()=>{let gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,clr);gr.addColorStop(.47,clr+'96');gr.addColorStop(1,clr+'00');g.globalAlpha*=str;rect(-1,-1,2,2,gr)},a,h)}
function clip(p,fn){run(()=>{g.clip(p);fn()})}
function glow(x,y,w,h,col,str){run(()=>{g.globalCompositeOperation='screen';wash(x,y,w,h,col,str)})}
function stamp(x,y,w,h,col,theta=0){at(x,y,w,()=>{path('M-1 .2 Q-.62 -.57 -.37 -.52 L-.47 -.92 L.76 -.7 L1 -.2 L.68 .26 L.78 .55 L-.4 .94 L-.3 .45Z',col)},theta,h)}
const turf=[c('174a47','141f4b'),c('226949','1e3260'),c('23874b','15497a'),c('41aa42','12678d'),c('71bf39','21859b'),c('9bcc39','31a3a9'),c('bede48','69c8be'),c('e8ed7a','a5e5d6')];
const bladeDark=c('227342','155170'),bladeLite=c('eff66c','78f2cb');
function meadow(){
  // Interpolate a single contiguous carpet, in light steps. Wiggle the seams
  // of the mown patches separately from the warm, worn traces of the lanes.
  times(5,r=>times(8,j=>geo.plots.push([L+CW*j,T+RH*r,CW,RH])));
  const rgb=turf.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
  let a=layer(1),pic=a.createImageData(W,H),p=pic.data;
  const bump=(x,y)=>max(0,1-x*x-y*y)**2;
  for(let y=0,k=0;y<H;y++){
    const sy=sin(y*.051), sy2=sin(y*.115), sy3=sin(y*.29), sx0=sin(y*.012);
    for(let x=0;x<W;x++,k+=4){
      let f=sin(.018*x+.012*y),z=sin(x*.041-y*.048),h=sin(.1*x+.139*y),t=sin(x*.281-y*.202);
      const X=(x-L+5*sy+3*sy2+2*z+1.43*sy3+1.7*t+2.5*h)/CW;
      const Y=(y-T+5*f+3*z+1.8*h+1.5*t)/RH;
      const fy=Y-floor(Y),fx=X-floor(X);
      let col=sat(2.1*sin(PI*X)+.5),row=sat(2.18*sin(PI*Y)+.5);
      let m=4.02+(col-.5)*(row-.5)*2.67+.095*f+.067*z+.054*h+.029*t;
      m+=.245*sin(x*.006+y*.01)+.15*sx0-.145*sy+.184*sin(.014*x-.025*y);
      m+=.75*bump((x-605+y*.42)/550,(y-337)/520)+.6*bump((x-1150+y*.38)/620,(y-842)/530);
      m-=.52*bump((x-1420)/530,(y-499)/270)+.63*sat((x-1145)/605)+.98*sat((x-1500)/375);
      m-=2.0*sat((252-y)/143)+1.06*sat((y-855)/145)+1.28*sat((310-x)/207);
      m-=.54*max(0,1-min(fy,1-fy)*6.5)**1.25;
      m+=.39*max(0,1-abs(fy-.78)*5)*(.83+.41*f+.3*z);
      m+=.11*(1-abs(fx-.5)*2);
      m=max(.02,min(6.96,m)); const idx=floor(m),v=m-idx;
      for(let j=0;j<3;j++)p[k+j]=rgb[idx][j]+(rgb[idx+1][j]-rgb[idx][j])*v;
      p[k+3]=255;
    }
  }
  a.putImageData(pic,0,0);g.drawImage(a.canvas,0,0);
  // Dragged gouache, grouped by root rather than a full-screen texture.
  for(let i=0;i<1750;i++){
    const x=u(68,1850),y=u(144,980),warm=coin(.54), sz=u(7,36),dy=u(-.45,.1);
    fade(u(.026,.096),()=>times(u(2,6),j=>stamp(x+u(-1.2,1.2)*sz,y+u(-.4,.42)*sz,sz*u(.3,1.45),u(1.4,7),warm?bladeLite:bladeDark,dy+u(-.12,.12))));
  }
  for(let r=0;r<5;r++){
    let y=foot(r);
    const dust=c('efc259','94888b');
    for(let s of [-1,1]){
      let v=s>0?1798:120;
      wash(v,y-5,372,55,dust,.26);
      // Edges of worn tracks fracture into little flat colour dabs.
      times(92,()=>{let t=rand()**1.6,x=v-s*t*350;
        fade((1-t*.88)*u(.09,.32),()=>stamp(x,y+sin(x*.042+r)*5+u(-29,12),u(9,48),u(2,14),coin()?dust:c('edd980','6ac2bf'),u(-.14,.1))) });
    }
    for(let j=0;j<19;j++){
      let px=u(265,1625),py=y+u(-13,5),bright=coin(.76);
      fade(u(.05,.13),()=>times(u(3,8),i=>stamp(px+u(-62,62),py+u(-8,6),u(3,29),u(1.3,4.2),bright?c('fff47f','83f0ca'):bladeDark,u(-.13,.11))));
    }
  }
}

// Tiny plants and masonry, also used at larger scale as fringing silhouettes.
const leafP=[c('123f40','121b3a'),c('156049','133961'),c('24804a','15557a'),c('4ea841','197c92'),c('8bcc3c','33afab'),c('cdec61','70e1c1')];
function leaf(x,y,s,a,f,b,outline=false){at(x,y,s,()=>{
  path('M0 1 C-6 -3 -11 -12 1 -24 C1 -21 14 -9 0 1Z',f,outline?deep:null,1.6);
  path('M0 0 L1 -20 Q-8 -9 0 0',b);
},a)}
function grass(x,y,s,clr,glint,dir=1){at(x,y,s*dir,()=>{
  path('M-12 2 Q-7 0 -11 -7 Q-6 -6 -4 -3 Q-4 -8 -7 -12 Q0 -10 1 -4 C2 -8 6 -15 11 -15 L6 -5 Q9 -7 15 -7 Q10 -4 9 0 Q3 4 -12 2',clr);
  path('M-9 -6 L-5 -1 L-4 -3Z M1 -4 L3 -1 Q6 -12 11 -15 Q4 -12 1 -4 M6 -5 L8 -4 L13 -7Z',glint);
},0,s)}
function fern(x,y,s,a=0,k=1){at(x,y,s,()=>{
  for(let i=-4;i<=4;i++){
    let z=k+pick([0,0,1]);leaf(0,u(-2,3),(1.45-abs(i)*.16)*u(.65,1.25),i*.34+u(-.2,.2),leafP[z],leafP[z+2],true);
  }
},a)}
function shamrock(x,y,s,dark,lit,shine){at(x,y,s,()=>{
  oval(2,3.5,8,3.8,dark+'85');
  for(let i=0;i<3;i++)at(0,0,1,()=>{
    path('M0 1C-10 -5 -4 -11 .1 -7C5 -11 9 -5 0 1Z',lit,dark,1.08);
    path('M0 -1 Q-6 -6 -3 -7 L0 -5Z',shine);
  },i*TAU/3)
},u(0,TAU),s*.86)}
const petals=[[c('fffbed','d2f9ff'),c('e8bb67','6ba5e9')],[c('fff365','82f7e4'),c('ef8b2c','289abe')],[c('ff7859','ed6589'),c('b93146','973766')],[c('c2d8ff','b8c6ff'),c('726bd9','6e5ae0')]];
function flower(x,y,s,kind=0){at(x,y,s,()=>{
  let [f,lo]=petals[kind];
  oval(1,2,7.2,5.9,deep+'64');
  for(let i=0;i<5;i++)at(0,0,1,()=>{path('M0 0C-3 0 -6 -7 -1 -7C3 -8 5 -2 0 0',f,lo,.83);path('M0 0 L-2 -5 L1 -2Z',lo)},i*TAU/5);
  oval(0,0,2.8,2.4,'#ffbf36','#a85734',.82);oval(-.74,-1,1.6,.95,'#fff6a4');
},u(-1,1),s*.82)}
function bouquet(x,y,s,n,kind=0){
  times(n,i=>{let vx=x+u(-22,22)*s,vy=y+u(-10,11)*s;grass(vx,vy,s*u(.44,.9),leafP[1],leafP[4]);flower(vx,vy-u(4,10)*s,s*u(.54,1.17),kind)})
}
function clump(x,y,s,count,blossom,edge=false){
  const low=edge?leafP[0]:c('347f3f','135779'),mid=edge?leafP[3]:c('67b943','299d9e'), hi=c('bbe957','61d7c1');
  fade(edge?.87:.69,()=>{
    for(let j=0;j<count;j++){
      const a=u(-PI,PI), l=u(.22,1.36), xx=x+cos(a)*28*l*s,yy=y+sin(a)*15*l*s;
      const w=s*u(.6,1.34)*(1.3-.37*l);
      if(coin(.28))grass(xx,yy,w*.76,low,hi,coin()?1:-1);
      else shamrock(xx,yy,w,low,coin(.76)?mid:leafP[3],hi);
    }
  });
  if(blossom>=0)times(u(1,4),()=>flower(x+u(-22,22)*s,y+u(-9,9)*s,.78*u(.53,1.14)*s,blossom));
}
function fieldPlants(){
  // Leave the centres of the 40 placements free for dark-footed models.
  const shoulder=(x,y)=>abs((x-L)/CW-Math.round((x-L)/CW))<.21 || abs((y-T)/RH-Math.round((y-T)/RH))<.117;
  times(1680,i=>{
    let x=u(105,1820),y=u(155,955),s=u(.26,.82),a=shoulder(x,y);
    fade(u(.19,.46)*(a?1:.63),()=>{
      if(coin(.49))grass(x,y,s,bladeDark,bladeLite,coin()?1:-1);
      else times(u(2,5),j=>{let xx=x+u(-10,11),yy=y+u(-4,4);poly([xx-3*s,yy,xx+s,yy-u(5,12)*s,xx+2*s,yy-2*s,xx+6*s,yy-7*s,xx+4*s,yy],coin()?bladeLite:bladeDark)})
    })
  });
  times(6,i=>{
    const y=T+i*RH;
    times(34,j=>{
      const x=u(128,1800),yy=y+u(-5,5)-sin(.018*x+.012*y)*5;
      fade(u(.15,.33),()=>times(u(2,9),j=>grass(x+u(-32,32),yy+u(-6,5),u(.31,.89),bladeDark,bladeLite,coin()?1:-1)))
    });
    times(9,j=>{const x=L+j*CW;if(coin(.71))clump(x+u(-23,25),y+u(-7,8),u(.78,1.44),u(6,15),coin(.49)?pick([0,0,1,1,3]):-1)})
  });
  for(let i=0;i<110;i++){
    let x=u(187,1733),y=u(195,909);
    if(shoulder(x,y))clump(x,y,u(.56,1.08),u(3,10),coin(.29)?pick([0,1,3]):-1);
  }
  for(let [x,y,k] of [[308,368,0],[530,668,1],[356,815,0],[732,302,1],[645,473,1],[946,689,0],[1186,226,1],[1374,526,3],[1063,779,1],[1487,618,0],[1523,826,3],[1610,347,0],[846,896,0]])clump(x,y,1.15,12,k);
}

const stone=[c('5c4651','202044'),c('96715c','3e3963'),c('bc9270','52517c'),c('e2b87e','697ba4'),c('f4d390','8ca1c6'),c('fff1b7','b4d2ec')];
function rock(x,y,w,h,kind=1,strong=true){
  const t=u(-.085,.085), x1=-.52+u(-.06,.08), x2=.52+u(-.05,.05),cut=u(.10,.28),dy=u(-.14,.12);
  const top=kind===0?c('c3c974','54999e'):kind===1?pick([stone[3],stone[4],stone[4],stone[5]]):pick([stone[2],stone[3],stone[4]]);
  at(x,y,1,()=>{
    const d=[x1*w,-.12*h,(x1+cut)*w,-.48*h,.36*w,(-.55+dy)*h,x2*w,-.12*h,.33*w,.25*h,-.29*w,.29*h];
    poly([x1*w,-.12*h,x1*w,.2*h,-.33*w,.53*h,.32*w,.46*h,x2*w,.2*h,x2*w,-.12*h,.05*w,-.4*h],strong?stone[1]:bladeDark,strong?ink:null,1.9);
    poly(d,top,strong?stone[0]:null,1.4);
    poly([d[0]+1,d[1],d[2],d[3]+.8,d[4],d[5]+1,d[4]-.16*w,d[5]+.14*h,d[2]+.07*w,d[3]+.17*h,d[0]+1,d[1]+1],strong?stone[5]:c('f3df83','8dd7c3'));
    if(coin())poly([.34*w,-.31*h,.45*w,-.12*h,.18*w,.12*h,.22*w,-.03*h,.05*w,-.03*h],strong?stone[2]:c('999f58','387786'));
    if(strong&&w>29&&coin(.45))line(`M${-.28*w} ${.24*h}l${.16*w} ${-.29*h}l${-.04*w} ${-.09*h}l${.12*w} ${-.12*h}`,stone[1],1.1);
  },t)
}
function cobbles(){
  for(let r=0;r<5;r++){
    let y=foot(r)-3;
    for(let d of [-1,1]){
      const px=d<0?80:1840;let ext=pick([199,287,233,174,273]);
      for(let j=-1;j<=1;j++){
        for(let t=u(0,38);t<ext;t+=u(35,61)){
          let x=px-d*t, h=y+j*18+sin(x*.051)*5+u(-3,3), s=1-.65*t/ext;
          if(j!==0&&coin(t/ext*.95))continue;
          fade(min(1,1.42-t/ext)*.95,()=>rock(x,h,u(34,58)*s,u(14,20)*s, t>123?0:1, t<117));
          if(coin(.6))fade(.7,()=>grass(x+u(-17,14),h+8,s*u(.4,.9),bladeDark,bladeLite))
        }
      }
      times(9,()=>{let x=px-d*u(118,ext+75);fade(u(.25,.52),()=>rock(x,y+u(-20,21),u(6,20),u(4,10),0,false))});
    }
  }
}
// Flat and bevel of a sandstone voussoir, with chipped corners and lichen.
function ashlar(x,y,w,h,k=0,slant=0){at(x,y,1,()=>{
  let l=u(1.2,4),r=u(2,6),tone=pick([stone[3-k],stone[4-k],stone[4-k],stone[3-k]]);
  poly([0,l,l,0,w-r,-1,w,2,w-1,h-r,w-r,h,l,h-1,0,h-4],tone,stone[0],1.87);
  poly([.6,l,l,.35,w-r,-.24,w-2,1,w-r,3.8,l+1,4,1.7,h-5],stone[5-k]);
  poly([2,h-4,w-r-3,h-5,w-2,5,w-1,h-r,w-r,h-1,l,h-1],stone[2-k]);
  if(w>19){
    if(coin(.38))poly([w*.44,h-2,w*.53,h*.62,w*.61,h*.68,w*.81,h*.35,w*.62,h*.78,w*.53,h*.74,w*.51,h-1],stone[1]);
    times(3,()=>{let xx=u(4,w-6),yy=u(4,h-3);oval(xx,yy,u(.8,2.5),u(.7,1.4),stone[1]+'63')});
  }
},slant)}

// Paint the shadow map on a separate transparent sheet: leaf holes are carved
// out of it, not out of the grass. Two washes, a blue core and a green penumbra.
function boughShade(){
  const paper=g;g=layer(1);
  const tone=c('124448','181950');
  path('M-60 83H1990V1012L1683 996 Q1613 915 1767 852 Q1700 752 1792 658 Q1645 522 1725 491 Q1747 424 1590 385 Q1595 302 1494 320 Q1492 277 1394 267 Q1370 211 1225 241 Q1047 183 886 206 Q671 187 538 225 Q427 189 427 287 Q342 273 315 335 Q230 324 193 413 Q161 512 239 558 Q242 614 166 687 Q181 764 233 760 Q325 839 216 890 L162 1008 H-50Z',tone);
  line('M1802 138 Q1677 381 1455 348 Q1394 338 1361 361 M1607 328 Q1630 389 1513 417 M1583 329 Q1489 320 1452 298 M115 219 Q267 336 477 262 M373 282 Q420 284 446 325',tone,11);
  function billow(x,y,w,h){
    oval(x,y,w*.87,h*.84,tone);
    times(43,()=>{const a=u(0,TAU),r=u(.67,1.14),s=u(.09,.29);oval(x+w*cos(a)*r,y+h*sin(a)*r,w*s,h*s,tone,null,0,u(-.54,.54))});
  }
  const clumps=[[135,257,136,112],[293,231,170,71],[422,236,96,48],[459,318,45,24],[615,189,134,36],[840,178,75,48],[1260,174,127,79],[1378,246,99,53],[1426,349,55,27],[1541,262,128,73],[1683,338,134,98],[1526,411,76,33],[1729,526,121,73],[1793,655,107,44],[1731,794,141,52],[1664,940,168,69],[1229,972,140,51],[210,949,250,79],[126,698,105,75],[155,464,78,111]];
  for(let [x,y,w,h] of clumps)billow(x,y,w,h);
  run(()=>{
    g.globalCompositeOperation='destination-out';
    for(let [x,y,w,h] of clumps)times(11,()=>{const a=u(0,TAU),r=u(.5,1.21),b=x+w*cos(a)*r,q=y+h*sin(a)*r;
      times(u(2,7),i=>oval(b+u(-26,29),q+u(-18,14),u(3,17),u(2,7),tone,null,0,u(-.83,.45)))})
  });
  const sheet=g;g=paper;
  run(()=>{g.filter=`blur(${ss*9}px)`;g.globalAlpha=.22;g.drawImage(sheet.canvas,0,0);g.filter=`blur(${ss*1.6}px)`;g.globalAlpha=.245;g.drawImage(sheet.canvas,0,0)});
  wash(1835,530,347,739,tone,.48);wash(38,651,214,610,tone,.38);
  for(let [x,y,w,h] of clumps)times(6,()=>{const a=u(0,TAU),r=u(.56,1.34),b=x+w*cos(a)*r,q=y+h*sin(a)*r;
    fade(.14,()=>times(u(1,4),i=>oval(b+u(-21,29),q+u(-14,15),u(2,13),u(2,6),bladeLite,null,0,u(-.77,.15))))});
}
// Folded sprays of leaves; big shadow, broken half-light, a few lit tips.
const greenWood=[c('102d38','0c1632'),c('124646','12254a'),c('186554','153d65'),c('239254','185c7b'),c('63ba48','268c9b'),c('a6d844','3bb8b3'),c('dcf368','75e4c5')];
const amberWood=[c('382437','151331'),c('853844','45234e'),c('bd4734','703367'),c('ea652b','a44771'),c('ff972d','be5b7e'),c('ffbd40','e67a84'),c('ffe16b','fcaf98')];
function tuft(x,y,w,h,pal=greenWood,k=0,dir=0){at(x,y,1,()=>{
  const m=new Path2D();m.ellipse(0,0,w*.86,h*.81,0,0,TAU);
  times(17,i=>{let a=i*TAU/17, X=cos(a)*w*u(.6,.95),Y=sin(a)*h*u(.55,.9),r=u(.2,.35);m.moveTo(X+w*r,Y);m.ellipse(X,Y,w*r,h*r,a*.18,0,TAU)});
  mark(m,null,pal[k],3.6);mark(m,pal[k+1]);
  for(let j=0;j<3;j++){
    let clr=pal[k+j+2];
    const q=new Path2D();
    times(11,i=>{const a=u(-3.2,.06), X=cos(a)*w*u(.34,.87)-j*.05*w, Y=sin(a)*h*u(.33,.81)-j*.07*h,r=u(.13,.36)*(1-j*.2);q.moveTo(X+w*r,Y);q.ellipse(X,Y,w*r,h*r,u(-.74,.53),0,TAU)});
    if(j<2)mark(q,clr);
    times(18,i=>{
      const a=u(-PI,.42),r=u(.32,1.13),X=cos(a)*w*r-j*.09*w,Y=sin(a)*h*r+(1-j)*h*.33;
      leaf(X,Y,u(.16,.4)*min(1.7,w/31),a+1.67+u(-.59,.53),pal[k+j+1],clr);
    });
  }
},dir)}
function spray(x,y,w,h,n,k=0,pal=greenWood){
  tuft(x,y,w,h,pal,k);
  for(let j=0;j<n;j++){
    const a=u(-3.3,.7),q=u(.24,.56);
    tuft(x+w*.85*cos(a),y+h*.72*sin(a),w*q,h*q,pal,k,u(-.6,.44));
  }
}
function vine(x,y,h,s){at(x,y,s,()=>{
  let d='M0 0';const n=Math.ceil(h/(s*11));
  for(let i=1;i<=n;i++)d+=`L${sin(i*.94)*4} ${i*10}`;
  line(d,deep,2.1);
  times(n,i=>{let side=(i%2)*2-1;leaf(sin(i*.94)*4,i*10,.68*(1-i/n*.58),2.13*side,leafP[1],leafP[pick([3,4])],true)})
})}

// The valley lies below the terrace. Leave the upper-left landing and the
// opposite ridge open for the real Atelier landmarks, not painted doubles.
function skyline(){
  rect(0,0,W,139,down(0,141,c('43aed1','121843'),c('8de0de','305393'),c('fff7ac','48a4bf')));
  const sunX=night?1075:625;
  glow(sunX,50,176,108,c('fff58f','75e8ff'),.91);
  oval(sunX,50,night?29:34,night?29:34,c('fffbd0','d1ffff'));
  if(night){oval(sunX+12,38,9,5,'#a8e4f9');oval(sunX+19,49,4,4,'#a8e4f9')}
  for(let [x,y,w] of [[355,30,1.1],[495,71,.87],[883,25,.64],[952,61,.8],[1206,44,1.27],[1510,21,.89]])at(x,y,w,()=>{
    path('M-123 9 Q-114 2 -85 3 Q-87 -8 -61 -10 C-50 -13 -46 -36 -22 -33 Q-5 -34 0 -23 Q23 -29 34 -10 Q56 -15 65 0 Q95 -1 111 11 Q41 8 13 14 L45 15 Q-28 24 -123 9',c('fff9c4','587eb7'));
    path('M-79 6 Q-70 -5 -43 -3 Q-25 -21 5 -13 Q13 2 46 0 L86 8 L-37 12Z',c('ceeeda','395890'));
  });
  path('M0 124L225 32L395 70L468 39L534 76L635 54L714 78L759 48L769 52L819 24L868 67L920 60L953 84L1144 52L1180 56L1238 29L1320 64L1441 17L1692 93L1920 18V147H0Z',c('64a8b0','273f79'));
  path('M404 78L468 39L456 61L468 59L448 77 M758 59L819 24L806 46L818 42L786 71L764 77L775 58 M1190 53L1238 29L1220 51L1223 60 M1360 67L1441 17L1421 52L1393 56',c('c6e7d1','5380a5'));
  path('M0 38 Q145 37 333 70 Q542 116 695 87 Q906 58 1054 95 C1214 49 1304 99 1436 78 L1920 15V154H0Z',c('4d997e','265280'));
  path('M109 112Q348 33 667 108Q502 83 395 117 M698 107Q922 67 1124 109Q932 91 875 118 M1011 113 Q1200 45 1397 95 Q1220 68 1159 113',c('a1ce62','40829a'));
  for(let [x,y,s] of [[557,96,.82],[733,99,.87],[991,101,.8],[1187,90,.64]]){
    at(x,y,s,()=>{
      for(let i=0;i<9;i++){
        const X=u(-70,66),Y=u(-8,5);oval(X,Y-7,4,u(10,25),c('317575','204066'));
      }
      for(let i=0;i<6;i++)at(i*21-60,u(-2,8),u(.68,1),()=>{
        poly([-13,5,-12,-13,-5,-23,12,-13,12,5],stone[3]);poly([-13,-13,-4,-27,8,-25,17,-11,-2,-10,-5,-20],wine);
        rect(-10,-8,3,5,c('603d45','ffbf58'));rect(-4,-7,3,6,c('603d45','ffbf58'))
      });
    })
  }
  path('M0 66Q246 104 366 80Q543 119 752 104Q907 109 1063 125Q1366 45 1510 94Q1832 64 1920 22V169H0Z',c('58994a','184865'));
  path('M240 98Q392 69 565 110L499 116Q373 83 240 98 M1087 124Q1329 53 1497 99Q1357 79 1307 104',c('cce553','43a99c'));
  // Slender cypresses pull the distant roofs into the near parapet.
  for(let [x,y,h,w] of [[267,130,90,29],[319,142,62,16],[420,137,121,29],[451,130,70,18],[651,130,44,14],[918,141,60,16],[1239,133,94,22],[1265,129,63,13],[1353,122,102,28]])at(x,y,w/26,()=>{
    path('M-3 8 L-5 -8 Q-20 -13 -13 -27 Q-21 -32 -12 -53 L-14 -58 Q-8 -72 -6 -85 L0 -105 L4 -89 Q14 -64 10 -53 Q20 -39 15 -25 Q22 -12 3 -6 L3 10Z',greenWood[2],deep,2.5);
    path('M-6 -11 Q-18 -20 -11 -26 Q-16 -32 -7 -54 L-9 -59 Q-4 -72 -2 -88 L0 -93 L3 -64 L-1 -69 L0 -55 L-4 -58 L0 -33 L-6 -38Z',greenWood[4]);
  },u(-.085,.085),h/100);
  for(let x=0;x<W;x+=u(24,55))tuft(x,136+sin(x*.014)*8,u(27,62),u(15,27),greenWood,1);
  path('M0 131 Q281 112 456 129 T864 126 Q1302 95 1660 143 V166Q1513 170 1331 163 T867 170 Q567 165 0 177Z',stone[1],ink,2.7);
  for(let j=0;j<2;j++)for(let x=-19-j*35;x<1690;){
    const w=u(36,84),y=131+sin(x*.008+.32)*8+j*17;
    ashlar(x,y,w,19,1,u(-.019,.047));x+=w;
  }
  for(let x=-10;x<1690;){
    let w=u(42,107),y=122+sin(x*.008+.32)*8;
    ashlar(x,y,w,14,0,u(-.04,.04));poly([x,y+1,x+9,y-7,x+w+6,y-6,x+w,y+1],stone[5],stone[1],1);x+=w;
  }
  for(let x=0;x<W;x+=u(12,27)){
    let y=166+6*sin(x*.008+.32)+u(-4,6);
    grass(x,y,u(.75,1.47),leafP[1],leafP[3]); if(coin(.4))fern(x,y,u(.43,.85));
    if(coin(.24))clump(x,y+8,1,8,pick([0,1,2]),true);
  }
  for(let x of [204,291,502,618,770,1187,1250,1456,1550]){
    tuft(x,145,u(23,54),u(20,33),greenWood,1);vine(x+u(-15,14),141,39,.97);
    fern(x+14,180,1.1);bouquet(x-14,165,1.34,6,pick([0,2,3]));
  }
}
const brass=c('a14b25','78314a'),roof=c('5f2337','271439');
function lantern(x,y,s,wall=true){at(x,y,s,()=>{
  if(wall){
    path('M-29 -30L-31 -43L-25 -49L-20 -38 Q11 -49 1 -22 L-5 -23 Q3 -39 -19 -32 L-21 -18L-28 -14Z',brass,ink,3);
    line('M-23 -22 Q-11 -36 -1 -30',ink,3);
  }
  oval(0,-23,5,7,null,ink,3);
  path('M-14 -11L14 -12L10 13L0 20L-11 14Z',down(-12,17,c('f88c2d','ff9b19'),c('fff590','ffffbf'),c('ef9a2a','ffaf1e')),ink,3);
  path('M-2 -20L-17 -12L-14 -8L0 -6L17 -10L12 -15L3 -21Z M-11 11L0 14L11 11L11 16L0 21L-12 15Z',gold,ink,2.5);
  path('M-12 -13L-1 -18L-6 -12L-12 -11Z',ivory);
  line('M-5 -8L-4 13 M6 -7L5 13',brass,1.6);
  path('M0 16C-8 9 3 5 0 -4Q10 5 0 16',night?'#ffffed':'#fff9ba');
  if(night){glow(0,0,113,114,'#ff8124',.63);glow(0,0,41,48,'#ffba27',.92)}
})}
function banner(x,y,s,a){at(x,y,s,()=>{
  line('M-30 2L29 0',ink,8);line('M-27 0L28 -2',gold,3);
  for(let i of [-1,1])oval(i*28,1,5,5,gold,ink,2);
  path('M-22 3L22 2C17 38 39 54 24 95 L3 82L-19 103 C-3 74 -37 39 -22 3Z',wine,ink,3);
  path('M-19 3L15 3C10 32 29 58 19 81L6 73L-11 92 C-1 69 -30 33 -19 3Z',scarlet);
  line('M-16 5C-30 36 -2 71 -12 93 L4 77L21 88Q24 71 21 62',goldHi,2.5);
  path('M-6 15L1 13L0 26L11 23L13 30L2 32L7 58L1 64L-6 34L-16 37L-17 29L-7 27Z',ivory,brass,1.2);
},a)}
function arcade(){
  // A deep-set side wicket above the well, and an old limestone retaining wall.
  path('M-10 114L65 127L69 236L61 352L77 590L72 948L-10 963Z',stone[0],ink,4);
  for(let j=0;j<25;j++){
    const y=127+j*34;
    for(let x=(j%2)*-27-4;x<53;){let w=min(u(45,73),67-x);ashlar(x,y,w,35,1);x+=w}
    if(j%5===1)vine(47,y,78,1.1);
  }
  // Quiet limestone landing for the Atelier cathedral. Retained by worn steps.
  path('M-6 168L105 171L144 215L158 296L138 321L118 331H-5Z',stone[2],stone[0],3);
  for(let j=0;j<6;j++)for(let x=-34+j%2*28;x<111;){let w=min(u(48,79),135-x);ashlar(x,183+22*j,w,23,0);x+=w}
  for(let j=0;j<3;j++)ashlar(-13+j*4,308+j*10,141-j*3,13,0,-.016);
  for(let j=0;j<7;j++)rock(134+u(-4,6),186+20*j,u(18,33),u(12,24));
  for(let j=0;j<4;j++){
    const y=351+j*142;
    ashlar(5,y,71,27);ashlar(4,y+23,73,16,1);ashlar(1,y+37,80,9);
  }
  path('M-25 462L-19 390L18 355L46 378L59 410L62 453Z',deep,ink,4);
  path('M-8 454L-6 396L18 370Q49 391 46 439L49 441Z',roof,ink,3);
  for(let i=0;i<4;i++)line(`M${i*11} 444l-2 -${50+sin(i*.9)*13}`,brass,3);
  for(let i=0;i<5;i++)ashlar(54,378+i*16,17,18,0);
  path('M-14 395 Q-5 371 17 352 Q56 364 67 401 L51 407 Q41 381 18 373 Q0 385 -10 412Z',stone[3],ink,3);
  line('M0 383L9 388M36 365L29 377M54 381L41 389',stone[0],2);
  poly([10,350,27,350,23,371,14,371],gold,ink,2);
  for(let y of [339,627,809]){
    fern(74,y+22,1.2);clump(91,y+21,1.3,19,1,true);bouquet(66,y+9,1.65,6,2);
  }
  banner(30,653,.92,.046);
  banner(24,813,.74,-.074);
  for(let y of [368,688,849]){lantern(93,y,1.02);fern(67,y+47,.76);bouquet(88,y+68,1.12,5,0)}
}

function holyWell(){
  // The abbey's spring. A scalloped cistern, fluted brass uprights and a
  // canopy of red fish-scale tiles. Not a soldier, tower or Atelier landmark.
  at(79,575,1,()=>{
    const azure=c('0c8199','0869b3'),aqua=c('37e6ec','20efff'),spark='#d6ffff';
    oval(13,45,94,23,deep+'8a');
    path('M-79 19 L-73 1L-51 -9H48L74 2L79 22L69 45L30 58H-32L-69 44Z',stone[1],ink,4);
    path('M-79 19 L-72 -1L-51 -9H48L74 2L79 16L63 34L31 44L-30 45L-65 34Z',stone[4],ink,2.6);
    path('M-72 -2Q-64 -23 3 -22Q66 -20 72 -2L65 20Q55 38 0 38Q-57 37 -65 18Z',stone[2],ink,3.7);
    for(let i=-3;i<=3;i++){
      let x=i*19,j=1-(i/4)**2;
      at(x,26*j,1,()=>{
        poly([-10,-14,10,-14,9,7,4,10,-9,8],stone[i>1?2:4],stone[0],1.55);
        poly([-9,-11,1,-11,-7,4],stone[5]);
      },-i*.22)
    }
    oval(0,-2,73,28,gold,ink,3.4);
    oval(-1,-6,73,27,stone[5],stone[0],2.3);
    oval(0,-7,60,19,azure,ink,2.2);
    oval(0,-4,56,14,aqua);
    path('M-56 -4Q-35 -12 -18 -7Q-39 -5 -33 -1L-20 3Q-52 3 -56 -4M10 6 Q34 8 52 -3 Q47 8 10 6',spark);
    for(let d of [-1,1])at(52*d,-51,1,()=>{
      path('M-7 48L-5 -47H8L10 46Z',brass,ink,2.4);
      path('M-6 46L-4 -45L3 -46L3 42Z',gold);
      line('M-4 36L-2 -43',goldHi,2);
      for(let j of [-37,36])path(`M-10 ${j} h22l2 8l-11 4l-14 -4Z`,gold,ink,2);
      path('M-9 -44L-18 -47L-17 -32L-10 -28Z',gold,ink,2);
    },0,1);
    path('M-36 -83L-41 -56L-16 -80L11 -80L35 -56L37 -83Z',roof,ink,2.7);
    line('M0 -80V-54',gold,3);
    path('M-9 -48L0 -58L9 -48L5 -40L0 -38L-6 -42Z',gold,ink,2);
    path('M0 -55L5 -48L0 -43L-4 -48Z',aqua);
    // A bright veil of water and reflected ripples against the shaded recess.
    path('M-6 -39L8 -39Q6 -7 19 -5Q10 2 -17 -4Q-4 -12 -6 -39Z',azure);
    path('M-5 -39L5 -39Q2 -13 12 -5 C3 -2 -8 -1 -19 -6L-13 -6Q-14 -13 -20 -14Q-11 -15 -8 -10Q-4 -17 -5 -39Z',aqua);
    line('M-3 -36Q-1 -12 -7 -6 M8 -9Q17 -22 20 -14 M-18 -3Q-4 3 24 -5 M-11 4 Q-3 6 8 4',spark,2.7);
    for(let d of [-1,1]){
      at(d*31,13,1,()=>{path('M-4 0 Q-1 8 -4 19 Q-4 29 1 27 C7 26 1 16 6 0Z',aqua,azure,1.5);line('M0 3 L-1 19',spark,1.6)});
    }
    // Winged abbot's seal set in the lip of the bowl.
    path('M0 35 Q-18 41 -26 23 L-21 25L-23 19Q-11 26 0 20Q13 25 24 20L21 26L26 24Q17 40 0 35Z',gold,ink,2);
    poly([0,12,13,26,0,42,-13,26],goldHi,ink,2.3);poly([0,18,6,27,0,35,-6,26],aqua,azure,1.8);
    // Peaked, bell-shaped roof with a swept, uneven brim.
    path('M-77 -76Q-57 -88 -40 -107L0 -145 Q41 -112 53 -95Q64 -84 77 -81L71 -71Q51 -65 35 -69L0 -91L-32 -68Q-54 -63 -73 -69Z',roof,ink,4.6);
    const dome=path('M-76 -78Q-40 -97 -8 -145L0 -152L9 -142Q36 -97 76 -81L60 -76L28 -81L0 -99L-30 -79L-58 -74Z',wine,ink,2.9);
    clip(dome,()=>{
      path('M-76 -76Q-52 -116 -4 -152L1 -102L-39 -70Z',scarlet);
      for(let j=0;j<5;j++){
        const y=-134+j*14;
        for(let i=-4;i<5;i++){
          const x=i*18+(j%2)*9;
          at(x,y+abs(x)*.12,1,()=>{
            path('M-7 -12L-10 0 Q-8 6 -1 5 Q9 5 9 1L6 -13',x>0?wine:scarlet,roof,1.7);
            path('M-8 0L-4 -8L-5 0L0 3L-6 2Z',x>0?scarlet:gold);
          },i*.087)
        }
      }
    });
    path('M-74 -79Q-55 -79 -41 -88Q-22 -99 0 -129Q19 -99 39 -89Q56 -81 76 -83L73 -75Q46 -75 27 -84L0 -111L-32 -81Q-57 -69 -73 -73Z',gold,ink,2.7);
    line('M-66 -77Q-28 -81 0 -126L12 -111',goldHi,3);
    path('M-30 -82Q-14 -96 0 -114 L30 -82Q3 -92 -30 -82Z',grad(-7,-102,14,-87,stone[5],stone[3]),ink,2.4);
    oval(0,-96,7,7,azure,ink,2);poly([0,-102,5,-96,0,-91,-5,-96],aqua);
    path('M-11 -143L-4 -151V-162L-15 -162L-17 -170L-5 -169L-6 -182L5 -182L4 -170L16 -171L15 -162L5 -163L5 -151L12 -144Z',gold,ink,2.75);
    line('M-2 -178V-152 M-12 -167H10',goldHi,2.7);
    for(let d of [-1,1]){oval(71*d,-78,4,6,gold,ink,1.9);vine(d*64,-75,d>0?24:48,.84)}
    glow(1,-6,63,46,'#33f8ff',night?.84:.34);glow(1,24,26,24,'#40ffff',night?.47:.16);
  });
  fern(16,625,1.2);bouquet(36,628,1.1,6,2);fern(136,624,.95);bouquet(132,616,1.07,4,0);
}

const bark=[ink,c('42273a','18163c'),c('63343b','26204b'),c('8d4940','393664'),c('b66b42','525586'),c('ebab57','927bae')];
function fungus(x,y,s,flip=1){at(x,y,s*flip,()=>{
  path('M-9 0Q-1 -8 -6 -24L6 -26Q3 -10 8 -4Q11 0 4 2Z',stone[5],ink,2.3);
  path('M-4 -24L5 -24L3 -7L6 -2L2 -1Z',stone[2]);
  path('M-19 -20 C-19 -33 -8 -45 6 -43 Q20 -42 22 -28Q20 -19 6 -16Q-11 -10 -19 -20',c('f07e36','c34770'),ink,2.6);
  path('M-18 -23Q-14 -42 5 -41 Q13 -40 15 -35Q4 -39 -1 -30Z',c('ffbc39','ff8277'));
  path('M-17 -19 Q6 -17 20 -29 Q18 -20 3 -17Q-9 -13 -17 -19',goldHi);
  oval(-6,-33,4.8,3.1,ivory);oval(5,-37,2.6,1.9,ivory);oval(9,-28,3.5,2.2,ivory);
},flip*.17,s)}
function treePass(x,y,r){at(x,y,[.91,.92,1,.92,1.03][r],()=>{
  const flip=r%2?1:-1;
  // Five linked root tunnels. The main fork, broken tooth and support root
  // alternate sides; the depths and road remain aligned with the landing.
  const pool=c('41b58a','14d6ce');
  const hole=path('M-51 -20 C-52 -65 -18 -111 8 -116 Q75 -102 80 -53L71 -5 Q13 12 -51 -20Z',down(-128,9,ink,deep,c('338e72','1266a0')));
  clip(hole,()=>{
    wash(7,-31,59,66,pool,.82);
    for(let j=-4;j<5;j++)at(j*14+u(-4,5),-23+u(-6,7),u(.53,1.07),()=>{
      path('M-13 6Q-4 -3 -6 -27L-20 -42L-8 -34L-6 -37L-9 -88L1 -88L6 -47L22 -67L7 -34Q3 -4 13 4Z',c('133d48','122258')+(j%2?'b1':'69'))
    },u(-.2,.22));
    path('M-60 -27Q-17 -10 35 -33Q53 -43 81 -34V-1L32 2L-74 -6Z',deep);
    path('M-42 0 Q-24 -19 12 -20 Q40 -21 24 -27 Q45 -25 34 -20 Q14 -14 9 -4L44 -2Z',c('91c372','3ed3d2'));
    for(let i=0;i<10;i++){let a=u(-46,69);grass(a,-16,u(.4,.85),deep,leafP[2])}
  });
  // A roughly S-shaped bark column with a sawn limb and a deep spiral hollow.
  at(0,0,flip,()=>{
    path('M68 1 Q51 -12 51 -36 Q54 -78 19 -90 Q-2 -104 -34 -96 L-65 -79L-62 -118 Q-19 -153 14 -141 Q39 -136 56 -146 Q74 -158 72 -181 L92 -170 Q81 -145 97 -122 C119 -98 81 -76 99 -46 Q113 -29 91 -28 Q93 -10 108 -6 Q95 7 85 4 L92 16 Q66 10 68 1Z',bark[1],ink,4.3);
    path('M80 -4 C48 -37 90 -56 35 -94 Q-15 -115 -46 -93 Q-25 -136 6 -130 Q28 -125 57 -137 L86 -157 Q101 -118 79 -80 C110 -63 75 -49 101 -27 Q79 -33 80 -4Z',bark[3],bark[0],2.8);
    path('M59 -43C57 -82 35 -91 13 -101C55 -91 68 -70 69 -41 Q82 -62 72 -93 Q89 -72 80 -53L77 -30L94 -11Z',bark[2]);
    path('M-51 -104 Q-11 -141 18 -123 Q50 -108 77 -144 Q67 -113 45 -111L53 -106 Q29 -108 13 -113 Q-9 -124 -51 -104Z',bark[4]);
    path('M-48 -92Q-4 -120 30 -96Q10 -112 -17 -109Z M39 -96Q63 -91 69 -68 Q69 -80 66 -91 L75 -76Q70 -99 60 -104Z',bark[1]);
    line('M92 -135Q53 -105 82 -87Q104 -75 87 -50M-11 -118Q23 -104 36 -105',bark[1],2.4);
    path('M62 -106 C69 -120 77 -125 90 -120Q110 -99 91 -85Q73 -83 62 -106Z',bark[2],bark[1],2);
    line('M68 -108 Q83 -127 92 -109 C100 -87 70 -90 77 -107 Q83 -114 85 -104',bark[4],3);
    // Gnarled limb reaches the opposite bank, curling back underneath itself.
    path('M-94 12 C-59 -28 -97 -42 -70 -80 Q-88 -114 -59 -147 L-22 -130Q-60 -110 -43 -97 Q-11 -110 6 -91 Q24 -82 11 -69 C-5 -58 -17 -81 1 -83 Q-12 -94 -31 -75 C-65 -48 -30 -34 -57 -8 L-65 0Z',bark[2],ink,3.7);
    path('M-67 -2 Q-44 -32 -71 -55 Q-49 -36 -56 -18 Q-36 -50 -49 -53 Q-62 -70 -50 -80 Q-33 -90 -25 -87 Q-49 -96 -66 -76 Q-88 -54 -69 -35Z',bark[3]);
    path('M-62 -50 C-68 -70 -44 -95 -17 -90 Q-42 -95 -56 -85 Q-77 -95 -66 -118 Q-57 -131 -38 -134L-46 -141 Q-80 -118 -73 -93 Q-68 -77 -76 -69Z',bark[4]);
    line('M-68 -19Q-82 -55 -67 -70 M-58 -83 Q-31 -102 -7 -93 M-19 -91 Q-4 -97 7 -85Q16 -71 2 -73',bark[1],2.2);
    // Root lips follow paths around stones, not across the playable ground.
    path('M-70 -57 Q-76 -33 -59 -32 Q-32 -29 -26 -13 Q-17 -1 -6 -8 Q-12 3 -23 1 Q-36 2 -47 -9 Q-52 -3 -50 7L-58 4 Q-62 -4 -72 3 L-90 14 Q-93 0 -79 -12 Q-70 -20 -77 -37Z',bark[3],ink,2.8);
    path('M-88 7Q-58 -24 -67 -32Q-58 -20 -60 -16Q-47 -23 -33 -12L-47 -14Q-66 -12 -88 7Z',bark[4]);
    path('M78 -49 Q54 -37 48 -20 Q44 -4 19 0 Q40 4 50 -2 Q54 8 30 15 Q58 18 68 8 Q79 6 90 12 L103 -18Z',bark[3],ink,3);
    line('M100 6Q76 -18 55 4 M54 -9Q69 -39 87 -31',bark[1],3);
  },0,1);
  // Individual moss loads, dangling ropes, ferns and orange shelf mushrooms.
  for(let i=0;i<7;i++){
    let a=u(-65,62);vine(a,-113+abs(a)*.18,u(11,48),u(.46,.86))
  }
  for(let j=0;j<5;j++)tuft(-61+j*32,-113+u(-7,4),u(21,38),u(13,21),greenWood,j%2);
  for(let d of [-1,1]){
    let xx=d*u(61,76);
    tuft(xx,-25,u(20,35),14,greenWood,0);fern(xx,1,u(.93,1.23),d*.39);
    if(r===2||r===4||d===flip){fungus(xx,-6,u(.61,.83),d);fungus(xx+u(-24,-11)*d,-4,u(.4,.61),-d)}
    if(coin(.7))bouquet(xx+3,4,.79,4,3)
  }
  if(r===1||r===3){
    const ax=r===1?-33:37;
    line(`M${ax} -108v32`,bark[0],3);lantern(ax,-62,.69,false);
    if(night)glow(ax,-11,75,24,'#ff931b',.5);
  }
  if(night)glow(7,-24,43,61,'#0a8ccc',.51);
},0,1)}
function wildwood(){
  // A darker treeline behind the entry. A live landmark can occupy the
  // opening above the first row without losing the exit at y=316.032.
  path('M1820 81L1922 61V966H1809 Q1730 937 1829 889 Q1782 817 1818 772 Q1744 752 1823 741 Q1781 707 1817 645 Q1751 626 1830 594 Q1787 540 1810 475 Q1758 469 1821 437 Q1808 368 1816 329 Q1771 324 1822 301Z',deep);
  for(let r=0;r<5;r++){
    const x=[1862,1847,1870,1857,1871][r], y=foot(r);geo.arches.push([x,y]);treePass(x,y,r);
  }
  // A few long curling root tendrils bind adjacent arches.
  for(let [x,y,s] of [[1811,377,1],[1897,516,-1],[1808,653,1],[1904,784,-1]])at(x,y,s,()=>{
    path('M0 -34 Q-43 -16 -27 11 Q-15 29 -23 45 C-24 28 -50 18 -34 -16 L-47 -12 Q-42 -20 -35 -22 Q-25 -43 -10 -46Z',bark[3],ink,2.7);
    line('M-31 3Q-36 -20 -9 -35',bark[4],2.7);
    fern(-25,-12,.8);vine(-32,-12,32,.63)
  },0,1);
  // Veil the upper entrance with a low-contrast evergreen recess for the mesh.
  wash(1840,219,98,115,deep,.78);
}
function canopy(){
  // Thick tree arms occlude parts of the horizon; their cut shadows fall
  // across the upper lawn rather than forming a straight frame.
  path('M-14 208Q52 195 66 112 Q232 125 268 39Q350 40 379 -5L316 -12 Q230 51 145 6 L-7 -6Z',bark[2],ink,6);
  path('M27 159Q84 77 128 90Q165 97 222 63 Q195 104 75 105 Q60 144 27 159Z',bark[4]);
  path('M1940 208 C1851 150 1669 189 1609 95 Q1542 119 1452 75 Q1326 81 1345 3Q1377 46 1432 49 Q1510 36 1560 -15L1955 -24Z',bark[2],ink,5);
  path('M1920 133Q1778 161 1662 92Q1602 48 1599 14Q1643 66 1698 85 Q1642 80 1638 76Q1748 144 1920 133',bark[4]);
  line('M1871 153Q1683 149 1609 62 M1530 19Q1512 60 1436 62',bark[1],4);
  for(let [x,y,h] of [[92,95,74],[257,69,64],[1455,57,82],[1496,24,128],[1628,95,62],[1701,116,88],[1896,115,66]])vine(x,y,h,1.26);
  for(let [x,y,w,h,k] of [[34,97,133,51,0],[144,79,102,38,1],[266,40,78,52,0],[338,22,85,36,1],[1406,33,89,35,1],[1505,56,103,44,0],[1588,91,78,37,1],[1698,111,93,42,0],[1811,92,128,43,0],[1912,119,116,47,0]])spray(x,y,w,h,5,k);
  for(let [x,y,w,h] of [[1,16,130,79],[130,21,126,58],[207,27,55,50],[276,-9,81,44],[1502,4,112,51],[1646,29,108,46],[1772,39,78,53],[1899,29,138,71]])spray(x,y,w,h,6,1,x<500?amberWood:greenWood);
  // Hand-hung lamps and one long pennant on the parapet.
  banner(342,105,.71,-.14);
  for(let [x,y] of [[247,132],[816,145],[1336,126],[1589,146]]){
    ashlar(x-20,y-31,40,63,1);ashlar(x-24,y-37,48,13);ashlar(x-21,y+21,43,11);lantern(x,y,.88,false);fern(x-17,y+40,.65)
  }
}
function lip(){
  // Near bank rises just through the bottom 4%. Vary the silhouette rather
  // than cropping the playfield with a continuous opaque strip.
  path('M-4 968V915L239 930Q388 955 569 944T865 970Q1051 930 1201 956T1401 961Q1671 913 1927 918V991Z',deep);
  for(let x=12;x<1940;){
    let y=952+11*sin(x*.009-1)+7*cos(x*.024);
    if(x>509&&x<857||x>1060&&x<1235){
      rock(x,y,92,38,1);x+=70;
    }else{
      tuft(x,y+5,u(32,67),u(14,28),greenWood,0);x+=u(22,49);
    }
  }
  for(let i=0;i<135;i++){
    let x=u(0,1920),y=963+u(-11,14)+sin(x*.009-1)*10;
    if(x>490&&x<838||x>1030&&x<1250){if(coin(.72))continue}
    fern(x,y,u(.7,1.65),u(-.74,.45),pick([0,1,1,2]));
    if(coin(.32))bouquet(x,y-12,u(.8,1.68),u(2,6),pick([0,0,1,2,3]));
  }
  for(let x of [257,1021,1328,1813]){fungus(x,972,1.07);fungus(x-34,966,.81,-1)}
  for(let d of [-1,1])at(d<0?0:W,947,-d,()=>{
    spray(25,1,112,47,6,0);fern(66,-3,2.05);fern(122,13,1.58);bouquet(66,-19,1.85,7,d<0?2:3);fungus(11,-18,1.23);
  },0,1)
}
function sunPools(){
  // Light interacts with paths and grass before covering them with silhouettes.
  if(night){
    for(let [x,y,rx,ry] of [[231,204,193,113],[817,204,279,144],[1319,201,156,96],[1589,221,159,93],[116,407,222,128],[107,726,268,109],[107,886,185,94]]){
      wash(x,y,rx,ry,'#f98727',.56,.19);glow(x,y,rx*.72,ry*.8,'#ffc133',.45);
      times(21,()=>stamp(x+u(-.63,.63)*rx,y+u(-.5,.48)*ry,u(3,21),u(2,5),'#ffca492c',u(-.4,.14)))
    }
    glow(108,599,183,88,'#23c8f4',.69);glow(847,568,657,285,'#2da8ea',.16,-.3);
  }else{
    glow(624,340,452,241,'#ffe453',.15);glow(1082,761,337,124,'#fff45d',.11)
  }
}

// Cold reflected light flows from the tunnels onto the last stepping stones.
// Striations run into the grass, tapering before the centre of the entry cell.
function margins(){
  for(let r=0;r<5;r++){
    let y=foot(r);
    wash(1776,y-32,136,104,deep,.49);
    wash(1798,y-5,171,36,c('d59a51','45a6aa'),.42,-.12);
    for(let j=0;j<36;j++){
      let d=u(8,146),x=1844-d;
      fade(u(.1,.4)*(1-d/157),()=>stamp(x,y+u(-15,16),u(3,21),u(1,4),c('ffee99','b0fcf9'),u(-.24,.1)));
    }
    // A tufted bend in the path, backed by shadow, keys each entrance.
    for(let side of [-1,1]){
      let px=side<0?u(115,190):u(1734,1770),py=y+u(14,25);
      wash(px,py,96,35,deep,.34);
      clump(px,py,1.27,17,coin(.5)?-1:side<0?1:3,false);
    }
  }
  for(let [x,y,w,h] of [[148,277,83,158],[123,525,101,146],[112,390,107,77],[158,616,116,47],[103,714,95,83],[113,855,104,123],[710,970,288,53],[1360,979,513,81]])wash(x,y,w,h,deep,.37);
  for(let [x,y,w,h] of [[87,250,135,129],[376,156,242,46],[818,164,156,56],[1410,159,297,73],[1631,170,216,61],[1729,953,333,80],[135,961,328,74]])wash(x,y,w,h,deep,.44,.07);
}
function ivy(x,y,s,a,k=0){at(x,y,s,()=>{
  path('M0 5 C-17 7 -21 -4 -18 -12L-8 -10Q-9 -19 0 -24Q8 -19 9 -11L18 -15Q20 1 0 5Z',leafP[k+1],deep,2);
  path('M0 4L0 -21L-4 -7L-15 -10Q-9 2 0 4Z M1 1L13 -10L5 1Z',leafP[k+3]);
  line('M0 2L-8 -6M0 4V-19M1 2L9 -7',leafP[k+2],1.2);
},a)}
function fringe(){
  // Broad leaves intercept the light on the three-dimensional inner lips.
  for(let [x,y,s] of [[200,106,1.2],[498,161,.75],[597,160,.69],[1160,154,.7],[1484,144,.85],[1672,161,1.1],[1609,82,1],[1455,51,.87],[1863,152,1.34]]){
    for(let j=0;j<6;j++)ivy(x+u(-27,25)*s,y+u(-16,7)*s,u(.56,1.14)*s,u(1.6,4.8),j%2);
  }
  // On the back court, soft vine shade and worn flagstones behind the model.
  wash(46,234,123,116,c('78444a','211d54'),.53);
  for(let [x,y,h] of [[9,173,94],[33,170,62],[62,173,55],[105,169,34],[20,482,58],[16,749,75],[58,779,64]])vine(x,y,h,.93);
  for(let j=0;j<12;j++)ivy(u(-6,101),u(159,190),u(.55,1.24),u(1.6,4.15),j%2);
  for(let [x,y,k] of [[139,209,0],[134,264,0],[41,334,2],[43,466,1],[127,643,0],[58,791,0],[103,912,1]]){
    fern(x,y,u(.59,.93)); bouquet(x,y-3,.96,4,k);
  }
  // Ivy and sage hide the trailing edge of the side buttresses.
  for(let j=0;j<12;j++){
    let x=u(56,82),y=u(727,818);ivy(x,y,u(.49,.99),u(-.6,1.7),j%2);
  }
  for(let [x,y,s] of [[119,473,.78],[91,788,1.13],[109,333,.71],[83,906,1.22]]){
    tuft(x,y,29*s,15*s,greenWood,1);fern(x+15,y+5,s*.81);bouquet(x-5,y-2,s*.97,6,2);
  }
  // A copper-leafed maple in the top corner, lit on the upper left.
  for(let i=0;i<47;i++){
    const x=u(-8,342), y=82-x*.26+u(-27,24);
    at(x,y,u(.43,1.23),()=>{
      path('M0 3L-4 -1L-17 0L-13 -7L-20 -16L-9 -13L-8 -20L-5 -16L0 -32L6 -16L12 -21L10 -9L20 -13L15 -3L18 0L4 0Z',amberWood[pick([2,3,4])],bark[1],1.7);
      path('M0 3L-4 -12L0 -26L2 -12L10 -13L0 -5Z M-11 -4L-16 -12L-4 -4Z',amberWood[5]);
      line('M0 8V-17',amberWood[2],1.2);
    },u(-1.9,2.3))
  }
  // Folds of turf between the roots; their lips undulate inward and outward.
  for(let [x,y,s,h] of [[1789,313,.74,36],[1788,446,.94,74],[1810,593,1.28,33],[1788,740,.93,68],[1800,891,1.11,50]]){
    at(x,y,s,()=>{
      path('M53 -124 Q-14 -94 1 -61 C-7 -79 -20 -68 -23 -54 Q-9 -66 -14 -44 Q-8 -23 -26 -18 C-18 -9 -5 -24 2 -27 Q3 -9 -19 0Q2 1 14 -9Q33 -5 48 6 L89 -2 Q20 -16 24 -39 Q-4 -96 53 -124Z',bark[2],ink,3.6);
      path('M7 -77Q-2 -65 6 -49 Q10 -33 -9 -24Q6 -28 9 -34Q9 -22 3 -16 Q24 -27 14 -50Q9 -70 28 -92Z M12 -13Q27 -18 39 -10L64 -2 Q29 -3 12 -13Z',bark[4]);
      path('M-11 -54Q-7 -35 -15 -25 Q-3 -36 -5 -51Z M6 -5 Q28 -10 35 -4 Q14 -3 10 1Z',bark[1]);
      for(let i=0;i<4;i++)leaf(5,-71-i*6,u(.51,.98),u(-2.43,-.4),greenWood[1],greenWood[4],true);
      vine(16,-77,h,.91);fern(2,0,.97);ivy(-9,-11,.84,-.85,1);
      if(s>.9)fungus(4,-3,.6,-1);
    },0,1)
  }
  for(let [x,y,k] of [[1786,200,1],[1791,350,0],[1804,491,1],[1783,657,1],[1791,807,0],[1904,791,0]]){
    tuft(x,y,28,17,greenWood,k);vine(x-4,y,u(32,56),.72);fern(x+19,y+9,.86);
    if(k===1)bouquet(x-6,y+6,.93,5,3)
  }
  for(let [x,y] of [[1822,315],[1838,457],[1853,600],[1833,751],[1854,894]]){
    // Stray ribbons of track colour link each tunnel mouth to the road.
    wash(x,y+1,68,15,c('dfbf68','36d2d6'),.46);
    for(let j=0;j<12;j++)fade(u(.18,.55),()=>stamp(x+u(-38,23),y+u(-7,6),u(3,14),u(1,3),coin()?c('ffea74','89fdff'):deep,u(-.23,.09)));
  }
}

function atmosphere(){
  if(night){
    for(let [x,y] of [[94,368],[94,688],[94,849],[247,132],[816,145],[1336,126],[1589,146]]){
      glow(x,y+7,96,79,'#ff7626',.44);glow(x,y+6,33,46,'#ffbc25',.51)
    }
    glow(855,307,613,215,'#3374cc',.14,-.32);
  }else{
    glow(557,97,531,143,'#ffdb69',.18);glow(102,320,164,265,'#ffa84e',.13);
  }
}
seed=120416;meadow();fieldPlants();boughShade();cobbles();seed=936;margins();sunPools();
// Opaque art is checked separately from ground colour and the shadow map.
// Keep the architecture, cliffs and lip outside the exact actor rectangle.
const front=layer();g=front;seed=741021;
run(()=>{
  const border=new Path2D();border.rect(0,0,W,H);border.rect(L,T,R-L,B-T);g.clip(border,'evenodd');
  skyline();arcade();holyWell();wildwood();canopy();seed=325;fringe();
  at(0,272,1,lip,0,.72);
});
const box=g.getImageData(Math.ceil(ss*L),Math.ceil(ss*T),Math.floor(ss*R)-Math.ceil(ss*L),Math.floor(ss*B)-Math.ceil(ss*T));
for(let i=3;i<box.data.length;i+=4)if(box.data[i])geo.intrusion++;
g=main;g.drawImage(front.canvas,0,0,W,H);atmosphere();
return {geometry:geo,png:g.canvas.toDataURL('image/png')};
}
