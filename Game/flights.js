// Painted combat effects, not actor art. All lengths are in 1/60ths of a lane.
// Simulation owns X and contact. The guide and battlefield share these designs.
const Flights=(()=>{
 const ink='#24172f',light='#fffbe2';
 // name, enamel, highlight, lift, kind of fragment
 const art={
   5:['Holy water','#23cfff','#d8ffff',5,'spray'],
  12:['Peal of frost','#65e9ff','#ffe992',0,'rings'],
   0:['Cinder plume','#ff5924','#ffec68',12,'ember'],
   1:['Solar wheel','#ffc325','#fff5b8',0,'rays'],
   3:['Feather of light','#ffabe7','#fff9eb',4,'plume'],
  21:['Bogbrew flask','#9dff36','#efff98',10,'spray'],
  27:['Hex stitch','#ce72ff','#ffd875',2,'stitch'],
  23:['Puffball','#ff6278','#ffeb9a',12,'spores'],
  15:['Briar lance','#34dc84','#dfff7b',0,'leaf'],
  28:['Forked lightning','#6896ff','#efffff',0,'fork'],
  31:['Steel quarrel','#ec7731','#e9f8ff',0,'splinter'],
  33:['Prism ray','#5cdcff','#ffffff',0,'facet'],
  30:['Quarry stone','#8c8295','#f6d7ac',14,'stone'],
  46:['Black powder shell','#f97b29','#fff38e',1,'smoke'],
  36:['Firepot','#ff9841','#fff88a',12,'spark'],
  13:['Wax seal','#e6304d','#ffda67',0,'rays'],
  19:['Moon horn','#fdd15b','#fff3cc',3,'rings'],
  37:['Hot rivet','#f76834','#fff5b2',1,'spark']
 };
 const paths=new Map();
 function shape(d,fill,edge=ink,w=1.65){
  let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p)}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.stroke(p)}
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
 }
 function dot(x,y,r,c){oval(ctx,x,y,r,r,c)}
 function slash(x,y,a,b,c,w=1.5){line(ctx,x,y,a,b,c,w)}
 function ring(x,y,r,c,w=1.45,start=0,end=tau){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke()}
 function star(x,y,r,c){slash(x-r,y,x+r,y,c);slash(x,y-r,x,y+r,c)}
 function draw(id,x,y,row,travel,progress,reverse=false){
  const [,a,b,lift]=art[id],u=reduced?0:travel,spin=u*2.4;
  ctx.save();ctx.translate(x,y);ctx.scale((reverse?-1:1)*row/60,row/60);ctx.lineJoin=ctx.lineCap='round';
  const arch=reduced?0:lift*4*progress*(1-progress);
  ctx.translate(0,-arch);
  if(lift>3&&!reduced)ctx.rotate((progress-.5)*lift*.055);
  if(!reduced){
   const glow=ctx.createRadialGradient(0,0,0,0,0,15);glow.addColorStop(0,a+'a0');glow.addColorStop(1,a+'00');dot(0,0,15,glow);
  }
  switch(id){
   case 5: // Water stretches out, then pinches into beads.
    for(let j=0;j<3;j++){const tx=-17-j*5,ty=(j===1?4:-3)+1.4*Math.sin(spin+j);dot(tx,ty,2.2-j*.4,'#176693');dot(tx,ty,1.6-j*.4,b)}
    shape('M-16 0Q-5 -1 -2 -5C10 -12 13 10 0 6Q-6 4 -16 0Z',a,'#103456',2.5);
    shape('M-11 0Q1 4 7 0Q4 9 -11 0Z','#1678d6',null);oval(ctx,2,-3,3,1.65,b);break;
   case 12:
    for(let i=0;i<3;i++){let r=7+i*2;ring(-11-i*4,0,r,ink,4,-1.12,1.12);ring(-11-i*4,0,r,i?b:a,2,-1.12,1.12)}
    ring(-4,0,11+Math.sin(spin),ink,5,-1.04,1.04);ring(-4,0,11+Math.sin(spin),a,3,-1.04,1.04);star(2,0,2.4,light);break;
   case 0:
    dot(-23,3*Math.sin(spin),2.2,b);dot(-18,-5,1.4,a);
    shape('M-19 -6L-7 -4L-10 -9Q16 -7 8 5Q3 12 -9 6L-16 8L-11 3L-23 0L-11 -1Z',a,'#7b1727',2.6);
    shape('M-8 -4Q10 -2 5 4Q0 8 -12 1L-5 1Z',b,null);dot(2,1,2.8,light);break;
   case 1:
    slash(-22,-3,-5,-3,a+'ac',2);slash(-22,3,-5,3,b+'ac',2);
    ctx.rotate(spin);ring(0,0,7.8,ink,5);ring(0,0,7.8,a,3);for(let i=0;i<6;i++){ctx.rotate(tau/6);shape('M6 -2L13 -1L8 2Z',b,ink,1.15)}
    ctx.rotate(-spin);shape('M-6 0Q0 -7 6 0Q0 7 -6 0Z',light);dot(0,0,2.2,ink);break;
   case 3:
    slash(-25,2,-7,2,a+'d9',2);star(-16,-4,2.3,b);
    ctx.rotate(-.25+.16*Math.sin(spin));shape('M-11 1Q-6 -8 11 -5L7 -1L4 -1L6 1L-1 5L-4 3L-4 6L-11 5Z',b,'#721d63',2.4);
    shape('M-9 4L7 -2L-2 4Z',a,null);slash(-15,6,6,-2,'#ffb72a',2);break;
   case 21:
    dot(-17,-3*Math.cos(spin),2.5,'#61438c');dot(-17,-3*Math.cos(spin),1.7,a);dot(-24,2,1.7,b);
    ctx.rotate(spin*.62+.62);shape('M-3 -6L-3 -11H3V-6C14 2 6 9 0 9C-7 9 -13 1 -3 -6Z','#b69ded',ink,2.4);
    shape('M-6 -1Q-2 1 6 -1Q8 7 0 7Q-7 7 -6 -1Z',a,null);slash(-3,-11,3,-11,'#ffac4d',3);dot(-3,1,1.9,b);dot(3,4,1.1,light);break;
   case 27:
    shape('M-23 -4L-16 3L-10 -3L-5 1',null,'#682b87',3);shape('M-23 -4L-16 3L-10 -3L-5 1',null,b,1.25);
    ctx.rotate(.23*Math.sin(spin));shape('M0 -10L8 0L0 10L-8 0Z',a,ink,2.6);slash(-3,-3,3,3,ink,2.6);slash(-3,3,3,-3,ink,2.6);star(0,0,2.1,b);break;
   case 23:
    for(let j=1;j<=4;j++)dot(-4-j*4,5*Math.sin(spin+j*2),3.4-j*.5,j%2?b:'#f59aff');
    ctx.rotate(spin*.38);shape('M-6 -3L-2 -7L4 -7L9 -2L8 4L3 8L-4 7L-9 2Z',a,'#562038',2.7);dot(-3,-2,3,b);dot(4,0,2.2,light);dot(-.5,5,1.45,b);break;
   case 15:
    shape('M-24 2Q-13 -4 -4 0L-13 -9L0 -4L11 0L-5 5L-12 9L-7 3Z',a,'#123537',2.5);
    slash(-17,1,8,0,b,1.8);shape('M-19 0Q-23 -9 -11 -5Z',b,'#123537');break;
   case 28:
    shape('M-26 4L-7 -8L-9 -2L12 -6L-7 9L-5 2Z',a,ink,2.4);
    shape('M-20 2L-8 -4L-10 0L7 -4L-4 4L-3 0Z',b,null);slash(-12,-2,-16,-7,b);slash(-16,-7,-21,-6,b);break;
   case 31:
    slash(-16,0,6,0,ink,5);slash(-16,0,6,0,'#ffcb65',2.4);
    shape('M-18 -5L-10 -5L-6 0L-10 5H-18L-15 0Z',a);slash(-16,0,-6,0,b,1.2);
    shape('M1 -6L14 0L1 6L4 0Z',b,ink,2.3);shape('M4 0H13L2 5Z','#70a6ca',null);break;
   case 33:
    for(const [i,c] of ['#ff6975','#ffe461','#54eeff'].entries())slash(-24,(i-1)*5,-3,0,c,2.5);
    shape('M-7 -9L10 0L-7 9Z',a,ink,2.6);shape('M-5 -6L6 0H-5Z',b,null);slash(7,0,15,0,b,2.2);break;
   case 30:
    for(let j=1;j<=3;j++)dot(-6-j*5,j%2?2:-3,3.7-j*.8,b+'b8');
    ctx.rotate(spin*.46);shape('M-10 -2L-5 -9L4 -10L10 -4L9 5L2 10L-7 7Z',a,ink,2.7);
    shape('M-9 -2L-4 -8L4 -9L-1 -3Z',b,null);shape('M-6 6L2 2L9 -3L8 5L2 9Z','#514556',null);break;
   case 46:
    for(let j=0;j<4;j++)dot(-10-j*4,2*Math.sin(j+spin),5-j*.5,'#e5d6b69e');
    shape('M-19 -4L-8 -3V3L-23 2L-16 -1Z',a,'#a12f1b');shape('M-9 -6H3Q10 -4 11 0Q9 5 3 6H-9Z','#35364a',ink,2.2);
    slash(-5,-5,-5,5,b,3);slash(-1,-3,5,-3,'#bacbdd',2);break;
   case 36:
    slash(-22,0,-4,0,a,4);star(-20,4*Math.sin(spin),2.6,b);ctx.rotate(spin*.46);
    shape('M-6 -8H6L4 -5Q14 2 5 8H-5Q-14 2 -4 -5Z','#d6552a',ink,2.3);slash(-7,1,7,1,b,2.8);slash(0,-7,-4,-12,ink,2.8);star(-4,-12,3,b);break;
   case 13:
    dot(0,0,9,ink);dot(0,0,7.5,a);star(0,0,4,b);slash(-16,-4,-6,-2,b,2);slash(-16,4,-6,2,b,2);break;
   case 19:shape('M-5 -11Q17 0 -5 11Q6 0 -5 -11Z',b,'#8a4a28',2.5);star(-4,0,3,a);break;
   case 37:slash(-18,0,-6,0,a,3);shape('M-7 -3H4V-6H9V6H4V3H-7Z',b,ink,2);break;
  }
  ctx.restore();
 }
 function hit(id,x,y,row,k){
  const [,a,b,,fragment]=art[id];
  ctx.save();ctx.translate(x,y);ctx.scale(row/60,row/60);ctx.lineCap='round';
  const r=5+17*k,h=1-k;
  if(fragment==='rings'||fragment==='rays'){ring(0,0,r,a,3*h);ring(0,0,r*.65,b,1.7*h)}
  if(fragment==='spray'||fragment==='spores'){
   for(let i=0;i<7;i++){
    const t=(i-3)*.52,dx=r*Math.sin(t),dy=-r*Math.cos(t)+11*k*k;
    dot(dx,dy,3.9*h+.55,a);dot(dx-.45,dy-.6,1.9*h,b);
   }
   if(fragment==='spray')oval(ctx,0,5,16*k,2*h,b);
  }else for(let i=0;i<6;i++){
   ctx.rotate(tau/6);const c=i%2?a:b;
   if(fragment==='fork'||fragment==='stitch'){slash(r*.35,0,r,4,c,h*3);slash(r,4,r+6,-1,c,h*2)}
   else if(fragment==='stone'||fragment==='smoke'||fragment==='spark'||fragment==='ember'){dot(r,0,(i%2?3:5)*h,c);if(fragment!=='smoke')slash(r,0,r+7*h,2,c,h*2)}
   else if(fragment==='leaf'||fragment==='plume'||fragment==='facet'){oval(ctx,r,0,5*h,2.5*h,c)}
   else slash(r*.6,0,r+7*h,0,c,h*2.8);
  }
  dot(0,0,6*h,light);ctx.restore();
 }
 function field(p,X,Y,row,under){
  const d=p.x-p.origin,span=Math.max(.24,p.aim.x-p.origin),t=clamp(d/span);
  const step=clamp(d/Math.min(.95,span)),lane=p.from+(p.row-p.from)*step;
  // Let a side volley fan away from a straight shot, then meet it at contact.
  const fan=(p.row-p.from)*Math.sin(t*Math.PI)*.23;
  const x=X(p.x),y=Y(lane)-row*(.5+fan);
  shadow(under,x,y+row*.49,row*.13);
  Flights.draw(p.shooter,x,y,row,d,t);
 }
 // These three enemies deal instant damage at the end of a short windup.
 // Paint the return shot during that windup; never delay a real hit.
 function counter(e,b,X,Y,row){
  if(e.boss||e.type!==5||e.timer>.16||!art[e.id])return;
  const rate=b.march(e),target=b.front(e,rate*.16);
  if(!target||e.x-target.x<.22)return;
  const due=Math.max(e.timer,(e.x-target.x-1.5)/rate,0);
  const t=1-due/.16;
  Flights.draw(e.id,X(e.x+(target.x-e.x)*t),Y(e.row)-row*.52,row,t,t,true);
 }
 return {art,field,draw,hit,counter};
})();
