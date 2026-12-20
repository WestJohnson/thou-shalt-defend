// Field registration. The interactive grid, ground, flags, aiming and actor contacts
// all use the same five equal rows. Column eight is the entry apron, not buildable.
const Field=(()=>{
 const {rows,cols,approach}=battlefield,span=cols+approach;
 const left=.09,top=.20,dx=.82/span,dy=.76/rows;
 let active=null;
 function bind(){
  const grid=screenEl.querySelector('.grid'),marks=$('markers'),turf=$('verges');
  grid.style.cssText=`left:${100*left}%;top:${100*top}%;width:${100*dx*cols}%;height:${100*dy*rows}%;grid-template:repeat(${rows},1fr)/repeat(${cols},1fr)`;
  const markers=[];
  for(let r=0;r<rows;r++)for(const end of ['west','east']){
   const tag=document.createElement('span');tag.className='lane-mark '+end;
   tag.dataset.laneMark=r;tag.textContent=r+1;tag.style.top=`${(top+dy*(r+.5))*100}%`;
   marks.append(tag);markers.push(tag);
  }
  const s=active={grid,turf,marks,markers,cell:-1,held:null,feedback:-1,until:0,flags:-1};
  function aim(index){
   if(s.cell===index)return;
   s.cell=index;s.flags=-1;
   if(index<0)delete grid.dataset.aim;else grid.dataset.aim=Math.floor(index/cols);
  }
  function pick(e){
   const v=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-do^="cell:"]');
   return v&&grid.contains(v)?+v.dataset.do.slice(5):-1;
  }
  grid.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||grid.inert)return;
   s.held=e.pointerId;aim(pick(e));
   // Capturing on the grid makes the release unambiguous even on a different cell.
   grid.setPointerCapture(e.pointerId);
  });
  grid.addEventListener('pointermove',e=>{
   if(!e.isPrimary||grid.inert)return;
   if(s.held===e.pointerId||e.pointerType==='mouse')aim(pick(e));
  });
  grid.addEventListener('pointerleave',()=>{if(s.held==null)aim(-1)});
  function cancel(){s.held=null;aim(-1)}
  for(const ev of ['pointercancel','lostpointercapture'])grid.addEventListener(ev,cancel);
  grid.addEventListener('pointerup',e=>{
   if(s.held!==e.pointerId)return;
   const index=pick(e);cancel();
   if(index>=0&&!busy&&!grid.inert&&modal.hidden&&['ready','play'].includes(phase))handle('cell:'+index);
  });
  // Suppress the compatibility click following pointerup. Keyboard, assistive and
  // programmatic activation (detail 0) still use the normal click handler.
  grid.addEventListener('click',e=>{if(e.detail>0)e.stopPropagation()},true);
  grid.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))aim(+e.target.dataset.do.slice(5))});
  grid.addEventListener('focusout',()=>aim(-1));
  // A tap still selects. A deliberate pull hands the same live card to the lane guide.
  // Capture on the button (not its icon) so leaving the rack never loses the finger.
  const tray=$('tray');let drag=null,suppress=false;
  tray.addEventListener('pointerdown',e=>{
   const card=e.target.closest('.card');if(!card||!e.isPrimary||e.button!==0||busy)return;
   suppress=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,action:card.dataset.do,armed:false};
   card.setPointerCapture(e.pointerId);
  });
  tray.addEventListener('pointermove',e=>{
   const d=drag;if(!d||d.id!==e.pointerId)return;
   if(!d.armed){
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return;
    handle(d.action);drag=d;d.armed=true;suppress=true;toast('');
   }
   aim(pick(e));
  });
  function drop(){drag=null;aim(-1)}
  tray.addEventListener('pointerup',e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const index=drag.armed?pick(e):-1;drop();
   if(index<0||busy||!modal.hidden||grid.inert||!['ready','play'].includes(phase))return;
   if(game.has(Math.floor(index/cols),index%cols))toast('Occupied · Choose another patch');
   else handle('cell:'+index);
  });
  for(const ev of ['pointercancel','lostpointercapture'])tray.addEventListener(ev,drop);
  tray.addEventListener('click',e=>{if(suppress&&e.detail>0)e.stopPropagation();suppress=false},true);
  s.cancel=()=>{cancel();drop()};
 }
 function feedback(index){if(!active)return;active.feedback=index;active.until=performance.now()+600}
 function verges(s,night){
  const w=s.turf.width=1920,h=s.turf.height=960,c=s.turf.getContext('2d');
  const l=w*(left-.025),r=w*(left+dx*span+.025),rh=h*dy;
  const mix=(t,a,b)=>a+(b-a)*t;
  for(let i=0;i<rows;i++){
   const y=h*top+i*rh,band=c.createLinearGradient(0,y,0,y+rh);
   const tint=night?(i%2?'#101e58':'#81faff'):(i%2?'#064533':'#fff391');
   band.addColorStop(0,tint+'0a');band.addColorStop(.09,tint+(i%2?'43':'28'));
   band.addColorStop(.85,tint+(i%2?'36':'20'));band.addColorStop(1,tint+'13');
   c.fillStyle=band;c.fillRect(l,y,r-l,rh);
  }
  for(let i=1;i<rows;i++){
   const y=h*(top+dy*i),edge=c.createLinearGradient(0,y-13,0,y+12);
   const dark=night?'#06102f':'#133e21';
   edge.addColorStop(0,dark+'00');edge.addColorStop(.42,dark+'43');edge.addColorStop(.54,dark+'82');edge.addColorStop(.7,dark+'18');edge.addColorStop(1,dark+'00');
   c.fillStyle=edge;c.fillRect(l,y-13,r-l,25);
   // The bright lip and tiny blades sit on the downhill edge of each mown strip.
   const height=x=>y+Math.sin(x*.039+i)*1.65+Math.cos(x*.119-i)*.84;
   c.beginPath();for(let x=l;x<=r;x+=3)c.lineTo(x,height(x)+3);
   c.strokeStyle=night?'#7cedee88':'#e8ff9aa1';c.lineWidth=2.15;c.stroke();
   for(let k=0;k<76;k++){
    const x=mix((k+.5+.32*Math.cos(3.4*k))/76,l,r),yy=height(x);
    const d=2+3*Math.sin(k*32+i)**2;c.fillStyle=k%3?(night?'#163e58b0':'#38643399'):(night?'#79d4d6b3':'#d4ef86b3');
    c.beginPath();c.moveTo(x-d,yy+2);c.lineTo(x-2*d,yy-d);c.lineTo(x,yy);c.lineTo(x+2,yy-d*1.5);c.lineTo(x+d,yy+2);c.fill();
   }
  }
  c.globalCompositeOperation='destination-in';const fade=c.createLinearGradient(l,0,r,0);
  fade.addColorStop(0,'transparent');fade.addColorStop(.045,'black');fade.addColorStop(.955,'black');fade.addColorStop(1,'transparent');c.fillStyle=fade;c.fillRect(0,0,w,h);
  s.painted=true;
 }
 function draw(c,b,X,Y,row,tile,transform){
  const s=active;if(!s.painted)verges(s,b.night);
  s.turf.style.transform=transform;s.marks.hidden=closeView;
  if(closeView)return;
  const alerts=b.danger(),now=performance.now(),held=s.cell>=0;
  const pick=held?s.cell:now<s.until?s.feedback:-1,aim=Math.floor(pick/cols);
  const ordered=b.activeOrder?.row??-1;
  const flags=alerts.reduce((v,r)=>v|(1<<r),0)+32*(aim+1)+256*(ordered+1);
  if(s.flags!==flags){s.flags=flags;
   for(const m of s.markers){const r=+m.dataset.laneMark;m.classList.toggle('incoming',alerts.includes(r));m.classList.toggle('target',aim===r);m.classList.toggle('ordered',ordered===r)}
  }
  for(let r=0;r<rows;r++){
   const y=Y(r)-row*.36,start=X(0),end=X(span),focus=r===aim,alert=alerts.includes(r);
   if(!focus&&!alert)continue;
   c.save();const bright=b.night?'#9cffff':'#fff8a0';
   const fill=c.createLinearGradient(start,0,end,0);
   if(focus){
    c.globalAlpha=held?1:clamp((s.until-now)/400);
    fill.addColorStop(0,bright+'75');fill.addColorStop(.6,bright+'42');fill.addColorStop(1,bright+'85');
    for(const off of [-.48,.48])line(c,start,y+row*off,end,y+row*off,'#fff7bb',row*.036);
    const col=pick%cols;c.beginPath();c.roundRect(X(col)+3,y-.45*row,tile-6,.9*row,row*.18);
    c.fillStyle='#fcffbd50';c.fill();c.lineWidth=row*.052;c.strokeStyle='#fffbd3';c.stroke();
   }else{
    fill.addColorStop(0,'#ffba2918');fill.addColorStop(.75,'#ffb31e26');fill.addColorStop(1,'#ff64165c');
   }
   c.fillStyle=fill;c.fillRect(start,y-row*.48,end-start,row*.96);
   if(alert){
    for(let j=0;j<2;j++){
     const x=end-row*(.07+.15*j);c.beginPath();c.moveTo(x,y-row*.107);c.lineTo(x-row*.087,y);c.lineTo(x,y+row*.107);
     c.lineJoin='round';c.lineCap='round';c.strokeStyle='#732938';c.lineWidth=row*.099;c.stroke();c.strokeStyle='#fff5b3';c.lineWidth=row*.047;c.stroke();
    }
    if(phase==='ready'&&!held&&!b.towers.some(t=>t.row===r)){
     for(let j=0;j<cols;j++){const x=X(j+.5);oval(c,x,y,row*.153,row*.153,'#26351eb8');line(c,x-row*.084,y,x+row*.084,y,'#fff5bf',2.4);line(c,x,y-row*.084,x,y+row*.084,'#fff5bf',2.4)}
    }
   }
   c.restore();
  }
 }
 return {left,top,dx,dy,rows,cols,span,bind,draw,feedback,cancel:()=>active?.cancel(),reset:()=>{active=null}};
})();
