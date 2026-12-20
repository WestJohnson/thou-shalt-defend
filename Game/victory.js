// The closing beat of a battle. finishBattle() has already decided and saved the result;
// the simulation never ticks again. The field keeps rendering its live Theatre models:
// surviving defenders salute with their own Attack clips while brass, cloth, stars and a
// canvas coin shower play on top. The overlay is a sibling of #screen, so no .mount or
// mount ancestor is ever transformed. Tap, click, Enter, Space or Escape skips to the receipt.
const Victory=(()=>{
 let state=null;
 const skipKeys=['Enter','Escape',' ','Spacebar'];
 const starNotes=[523,659,784];
 function cues(won,lives){
  const star=i=>()=>{
   const el=state.overlay.querySelectorAll('.seals i')[i];el?.classList.add('on');
   if(i<lives){tone(starNotes[i],.55,.05,'triangle');tone(118,.13,.05,'sine',0,72)}
   else tone(196,.32,.022,'triangle',0,176);
  };
  const show=sel=>()=>state.overlay.querySelector(sel)?.classList.add('on');
  const fanfare=()=>{chime([330,440,554,659,880]);tone(165,1.1,.034,'triangle');if(!reduced)burst()};
  if(!won)return [[0,()=>{show('.crest')();chime([294,247,196,147])}],[.45,show('.skip')]];
  if(reduced)return [[0,()=>{show('.crest')();state.overlay.querySelectorAll('.seals i').forEach(i=>i.classList.add('on'))}],
   [.1,()=>tone(starNotes[0],.4,lives>0?.05:.02,'triangle')],[.3,()=>tone(starNotes[1],.4,lives>1?.05:.02,'triangle')],
   [.5,()=>tone(starNotes[2],.4,lives>2?.05:.02,'triangle')],[.75,()=>chime([330,440,554,659,880])],[.45,show('.skip')]];
  return [[0,()=>chime([262,330,392],.028)],[.2,show('.crest')],[.7,star(0)],[.98,star(1)],[1.26,star(2)],[1.62,fanfare],[.85,show('.skip')]];
 }
 // Salute twice with each survivor's authored Attack clip: a sweep from the front rank,
 // then together on the fanfare. Presentation only; the tower's stats are never used again.
 function salute(T){
  const {towers}=game;
  for(const t of towers){
   const base=t.role==='medic'?.42:.32;
   let flash=0;for(const s of t.salutes)if(T>=s&&T-s<base)flash=base-(T-s);
   // A brass ring at the feet as each first salute lands (render.js draws 'place' rings).
   if(T>=t.salutes[0]&&!t.saluted){t.saluted=true;fx.push({kind:'place',x:t.x,y:t.row,born:game.time,life:.42})}
   t.flash=flash;t.hit=0;
  }
 }
 function begin(){
  if(state)return;
  const recap=finishBattle(),{won,lives,final}=recap;
  phase='victory';document.body.dataset.screen='victory';
  mix?.stop();toast('');Field.cancel();clearTimeout(upgradeTimer);pending=null;
  screenEl.inert=true;
  const order=[...game.towers].sort((a,b)=>b.col-a.col||a.row-b.row);
  order.forEach((t,i)=>{t.timer=9;t.flash=0;t.salutes=won&&!reduced?[.12+Math.min(.5,i*.055),1.62+(i%3)*.035]:[]});
  // Reduced motion: let falling invaders and sparks finish at once, then hold still.
  if(reduced)game.time+=1;
  const length=won?(reduced?1.2:2.5):1;
  const overlay=document.createElement('div');
  overlay.id='victory';overlay.className=won?'won':'lost';overlay.tabIndex=-1;
  overlay.setAttribute('role','status');overlay.style.setProperty('--cloth',cloth[side]);
  const title=won?final?'Campaign complete':'Gate defended':'Gate breached';
  const seals=won?`<div class="seals" aria-label="${lives} of 3 stars">${[1,2,3].map(i=>`<i class="${i<=lives?'earned':'missing'}" aria-hidden="true">★</i>`).join('')}</div>`:'';
  overlay.innerHTML=`<div class="glow" aria-hidden="true"></div><div class="crest"><small>${banners[side]} · ${num(level+1)} · ${stages[level][0]}</small>
  <div class="pennant"><h2>${title}</h2></div>${seals}</div><span class="skip" aria-hidden="true">Tap to continue</span>`;
  // The hint sits under the seals, clear of the field ledger at the bottom.
  book.appendChild(overlay);overlay.focus({preventScroll:true});
  requestAnimationFrame(()=>overlay.classList.add('on'));
  const tap=e=>{e.preventDefault();e.stopPropagation();if(e.type==='pointerup'&&e.isPrimary)skip()};
  for(const ev of ['pointerdown','pointerup','click','contextmenu'])overlay.addEventListener(ev,tap);
  const key=e=>{if(skipKeys.includes(e.key)){e.preventDefault();if(!e.repeat)skip()}};
  document.addEventListener('keydown',key);
  state={won,lives,length,overlay,key,t:0,last:performance.now(),list:[],parts:[],closing:null,skipped:false,shower:0,clips:new Set()};
  state.list=cues(won,lives).sort((a,b)=>a[0]-b[0]);
  requestAnimationFrame(step);
 }
 function skip(){
  // Swallow the very first instants so a tap meant for the field cannot dismiss the beat.
  if(!state||state.closing!=null||state.t<.35)return;
  state.skipped=true;close();
 }
 function close(){state.closing=state.t;state.overlay.classList.add('closing')}
 function burst(){
  const w=screenEl.clientWidth,h=screenEl.clientHeight;
  for(let i=0;i<30;i++){
   const a=-Math.PI*(.12+.76*Math.random()),v=h*(.75+.75*Math.random());
   state.parts.push(part(i%4?'coin':'petal',w*.5+(Math.random()-.5)*w*.18,h*.36,Math.cos(a)*v*.9,Math.sin(a)*v,1.5));
  }
 }
 function part(kind,x,y,vx,vy,g=.32){
  return {kind,x,y,vx,vy,g,rot:Math.random()*tau,vr:(Math.random()-.5)*9,sway:Math.random()*tau,size:(kind==='coin'?.019:.015)*(.75+Math.random()*.5)};
 }
 function particles(dt,w,h,fade){
  const s=state;
  if(s.won&&!reduced&&s.t>.3&&s.t<2.05&&s.closing==null){
   s.shower+=dt*46;
   while(s.shower>=1){s.shower--;const petal=Math.random()<.38;s.parts.push(part(petal?'petal':'coin',Math.random()*w,-h*.04,(Math.random()-.5)*h*.08,h*(petal?.18:.3)*(.8+Math.random()*.5)))}
  }
  ctx.save();
  for(const p of s.parts){
   p.vy+=p.g*h*dt;p.x+=(p.vx+Math.sin(p.sway+s.t*(p.kind==='petal'?3.2:1.6))*h*(p.kind==='petal'?.07:.02))*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
   const r=p.size*h;ctx.globalAlpha=fade;
   ctx.save();ctx.translate(p.x,p.y);
   if(p.kind==='coin'){
    ctx.rotate(p.vr*.05);ctx.scale(Math.max(.14,Math.abs(Math.cos(p.rot))),1);
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle=Math.cos(p.rot)>0?'#ffd45e':'#e7a43a';ctx.fill();
    ctx.lineWidth=r*.26;ctx.strokeStyle='#7d3d1b';ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r*.55,0,tau);ctx.lineWidth=r*.14;ctx.strokeStyle='#fff3b8';ctx.stroke();
   }else{
    ctx.rotate(p.rot);ctx.beginPath();ctx.moveTo(0,-r*1.2);ctx.quadraticCurveTo(r*.95,0,0,r*1.2);ctx.quadraticCurveTo(-r*.95,0,0,-r*1.2);
    ctx.fillStyle=tint[side];ctx.fill();ctx.lineWidth=r*.16;ctx.strokeStyle='#40203299';ctx.stroke();
   }
   ctx.restore();
  }
  ctx.restore();
  s.parts=s.parts.filter(p=>p.y<h+h*.06).slice(-220);
 }
 function step(now){
  const s=state;if(!s)return;
  const dt=Math.min(.05,Math.max(0,(now-s.last)/1000));s.last=now;
  if(!busy&&!document.hidden&&modal.hidden){
   s.t+=dt;
   while(s.list.length&&s.list[0][0]<=s.t)s.list.shift()[1]();
   // Presentation clock only: lets last invaders finish falling and missiles leave the field.
   if(!reduced){game.time+=dt;for(const p of game.shots)p.x+=dt*6.7;game.shots=game.shots.filter(p=>p.x<8.35)}
   if(s.won&&!reduced)salute(s.t);
   render();
   const w=screenEl.clientWidth,h=screenEl.clientHeight;
   if(s.parts.length||s.won)particles(dt,w,h,s.closing==null?Math.min(1,(s.length+.2-s.t)/.4):Math.max(0,1-(s.t-s.closing)/.2));
   // Record which authored clips the live defenders actually showed (sampled, for QA traces).
   if((s.frames=(s.frames||0)+1)%6===0)for(const a of Theatre.report().actors)if(a.kind==='defender'&&a.draws&&a.clip)s.clips.add(a.clip);
   // frame() also redraws idle screens about every 30 ms; keep it from wiping this frame.
   selTimer=now;
   if(s.closing==null&&s.t>=s.length)close();
   if(s.closing!=null&&(reduced||s.t-s.closing>=(s.skipped?.12:.2)))return end();
  }
  requestAnimationFrame(step);
 }
 function end(){
  const s=state;document.removeEventListener('keydown',s.key);
  for(const t of game.towers){t.flash=0;delete t.salutes;delete t.saluted}
  last=performance.now();state=null;s.overlay.remove();
  report.last={won:s.won,lives:s.lives,skipped:s.skipped,seconds:+s.t.toFixed(3),clips:[...s.clips]};
  return showResult();
 }
 function report(){return state?{active:true,won:state.won,lives:state.lives,t:state.t,parts:state.parts.length,clips:[...state.clips]}:{active:false,last:report.last||null}}
 return {begin,skip,report,get active(){return !!state}};
})();
