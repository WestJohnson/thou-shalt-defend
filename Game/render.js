// The simulation owns combat and time. Only contact shadows, readable cues and effects use 2D.
ctx=$('play').getContext('2d');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b)),tau=Math.PI*2;
let corpses=[],living=new Set(),poses=new WeakMap(),lensTarget=null,view={z:1,x:0,y:0},prior=0,intervals=[],lastDraw=0;
function sitesFor(b){
 const home=b.side===0?(b.level%2?42:41):b.side===1?(b.level%2?44:43):47;
 const away=b.side===0?43:41;
 const items=[[home,83/1920,318/960,.152,.072],[away,1835/1920,294/960,.125,.074]];
 if(b.side===2)items.push([40,.04,.808,.123,.055]);return items
}
function resetStage(){corpses=[];living=new Set();poses=new WeakMap();lensTarget=null;view={z:1,x:0,y:0};prior=0;intervals=[];lastDraw=0}
function drain(){
 let heard=false;
 for(const e of game.events){
  if(!progress.mute)mix?.cue(e);
  switch(e.kind){
   case 'wave':{
    tone(117,.48,.055);const formation=game.formations[Number(e.text)-1];
    if(formation)toast(`${formation.name} · ${formation.hint}`,2400);continue;
   }
   case 'boss':toast('Boss incoming · Guard all three seals',1500);chime([165,147,110]);break;
   case 'power':chime([196,392,587,784]);toast(powers[side]+'!',820);break;
   case 'breach':tone(199,.55,.075,'sawtooth',0,59);toast('The gate took a hit!',950);break;
   case 'enemyHit':if(!e.ranged)continue;e.shooter=e.actorId;break;
   case 'fall':refreshTile(e.y*Field.cols+Math.floor(e.x));break;
   case 'arrival':case 'shot':case 'income':continue;
   case 'hit':if(!heard&&!e.book){tone(144,.075,.018,'triangle',0,45);heard=true}break;
  }
  // Preparations animate before the first simulation tick, even if the player waits.
  const preparation=phase==='ready'&&(e.kind==='place'||e.kind==='gain');
  fx.push({...e,preparation,born:preparation?ambient:game.time,life:['gain','power','kill','breach'].includes(e.kind)?.83:e.kind==='hit'?.215:.34});
 }game.events.length=0
}
function oval(c,x,y,w,h,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()}
function line(c,x,y,u,v,col,w){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function label(str,x,y,size,c){ctx.font=`600 ${Math.min(size,26)}px system-ui`;ctx.textAlign='center';ctx.strokeStyle='#251929';ctx.lineWidth=Math.min(size,26)*.135;ctx.lineJoin='round';ctx.strokeText(str,x,y);ctx.fillStyle=c;ctx.fillText(str,x,y)}
// The solid fill tracks HP immediately. A separate receding gold band shows the last hit.
// Use simulation time so the band freezes in Details, Orders, Volume and Pause.
function drawHealth(a,p,x,y,row,foe,time){
 const fraction=clamp(a.hp/a.max),old=p.fraction??fraction;
 if(fraction<old){p.lostAt=time;p.beforeHit=Math.max(old,p.trail??0)}
 if(fraction>old){p.lostAt=null;p.healedAt=time}
 p.fraction=fraction;
 const fade=reduced||p.lostAt==null?0:clamp(1-(time-p.lostAt-.10)/.33);
 p.trail=fade?fraction+(p.beforeHit-fraction)*fade:fraction;
 const healed=!reduced&&time-p.healedAt<.34;
 if(!a.boss&&fraction===1&&!healed)return;
 const boss=!!a.boss,low=fraction<=.25,w=clamp(row*(boss?1.07:.59),boss?43:26,boss?116:68);
 const h=clamp(row*.098,5.3,10)*(boss?1.22:1),edge=h*.2;
 const left=x-w/2,top=y+row*.054-h*.5,bar=w-edge*2,inner=h-edge*2;
 ctx.save();ctx.translate(left,top);
 ctx.beginPath();ctx.roundRect(0,0,w,h,h*.34);
 ctx.lineWidth=edge*1.55;ctx.strokeStyle='#231422';ctx.stroke();
 ctx.fillStyle=healed?'#beffde':low?'#ffb249':boss?'#ffda76':'#c48a54';ctx.fill();
 ctx.fillStyle='#281c2f';ctx.fillRect(edge,edge,bar,inner);
 if(fade){ctx.fillStyle='#ffda79';ctx.fillRect(edge,edge,bar*p.trail,inner)}
 const hp=bar*fraction;
 ctx.fillStyle=foe?'#ed423c':'#10b594';ctx.fillRect(edge,edge,hp,inner);
 ctx.fillStyle=foe?'#ffaca0':'#afffdb';ctx.fillRect(edge,edge,hp,inner*.38);
 const divisions=boss?8:4;
 ctx.fillStyle='#271a29cc';
 for(let i=1;i<divisions;i++)ctx.fillRect(edge+bar*i/divisions-edge*.4,edge,edge*.8,inner);
 if(low){
  const end=foe?w:0,dir=foe?1:-1;
  ctx.beginPath();ctx.moveTo(end,0);ctx.lineTo(end+dir*h*.76,h*.5);ctx.lineTo(end,h);ctx.closePath();
  ctx.stroke();ctx.fillStyle='#ffce4f';ctx.fill();
 }
 ctx.restore();
}
// Place the enamel rank pin on the tile, not on the lunging character or its HP bar.
function rankPin(x,y,tile,row){
 const h=clamp(row*.28,16,27),w=h*1.78;
 ctx.save();ctx.translate(x-tile*.46,y-row*.80);
 ctx.beginPath();ctx.roundRect(0,0,w,h,h*.32);
 ctx.lineWidth=h*.21;ctx.strokeStyle='#2a1622';ctx.stroke();
 ctx.fillStyle='#272139';ctx.fill();ctx.lineWidth=h*.098;ctx.strokeStyle='#ffce59';ctx.stroke();
 ctx.beginPath();
 for(let i=0;i<10;i++){
  const a=i*tau/10-Math.PI/2,r=h*(i%2?.177:.368);
  ctx.lineTo(h*.48+r*Math.cos(a),h*.5+r*Math.sin(a));
 }
 ctx.closePath();ctx.fillStyle='#ffce59';ctx.fill();
 ctx.font=`bold ${h*.82}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff5d2';ctx.fillText('2',w-h*.49,h*.5);
 ctx.restore();
}
// Brass upgrade price at the tile's lower-right corner: clear of faces, health bar and the ★ pin.
function priceTag(x,y,tile,row,cost,afford){
 const h=clamp(row*.2,14,20),f=Math.max(10,h*.72);
 ctx.save();ctx.font=`700 ${f}px system-ui`;
 const text='▲ '+cost,w=ctx.measureText(text).width+h*.7;
 ctx.translate(x+tile*.46-w,y-h-row*.025);
 ctx.beginPath();ctx.roundRect(0,0,w,h,h*.3);
 ctx.fillStyle=afford?'#3a2a12ee':'#2a1a24dd';ctx.fill();
 ctx.lineWidth=1.5;ctx.strokeStyle=afford?'#ffcf78':'#a8566a';ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=afford?'#ffe7a8':'#d99aa6';
 ctx.fillText(text,w/2,h*.54);ctx.restore();
}
function shadow(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r*.29);const f=c.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'#120e24b5');f.addColorStop(.48,'#15162a88');f.addColorStop(1,'#14172800');oval(c,0,0,1,1,f);c.restore();
}
function stageView(w,h){
 const b=game,delta=Math.min(.09,Math.max(0,ambient-prior));prior=ambient;
 if(!closeView){lensTarget=null;view={z:1,x:0,y:0};return}
 if(!lensTarget){
  const t=b.towers.find(v=>v.role==='wall')||b.towers[0],e=b.enemies.find(v=>v.row===t?.row)||b.enemies[0];
  const u=t?t.x+.49:e?.x??4,r=t?.row??e?.row??2;
  lensTarget={x:Field.left+u*Field.dx,y:Field.top+(r+.42)*Field.dy};
 }
 const k=reduced?1:1-Math.exp(-delta*10),z=view.z+=(3.15-view.z)*k;
 view.x=clamp(.5-z*lensTarget.x,1-z,0)*w;view.y=clamp(.58-z*lensTarget.y,1-z,0)*h;
}
function drawPins(){
 for(const pin of pins){
  const {id,x,y,w,h,el}=pin,mini=el.classList.contains('mini'),ram=el.classList.contains('ram');
  if(el.classList.contains('exhibit')){exhibit(pin,reduced?0:ambient);continue}
  const hero=el.classList.contains('guard')||ram,clock=reduced?0:ambient;
  const beat=(clock+(ram?.28:0))%4.3;
  const prize=el.classList.contains('prize');
  const facade=el.classList.contains('site')||(prize&&id>=40&&id!==46);
  Theatre.put(el,id,x,y,h,facade?w*.78:w,{clock,centerInFrame:prize,angle:(ram?-1:1)*((ram?1.01:hero?.5:.33)+Math.sin(clock*.8)*.07),pitch:mini?.22:.12,kind:mini?'card':'menu',action:hero&&beat<1.3?beat/1.3:-1});
 }
}
function predict(a,enemy){
 if(enemy){
  const reach=a.type===5&&!a.boss?1.5:.60,rate=game.march(a);
  let due=1;
  for(const t of game.towers)if(t.row===a.row&&a.x>=t.x-.06)due=Math.min(due,Math.max(0,a.timer,(a.x-t.x-reach)/rate));
  return due;
 }
 if(a.role==='income')return a.timer;
 if(a.role==='medic')return game.towers.some(t=>t.hp<t.max&&Math.abs(a.row-t.row)<=1&&Math.abs(a.col-t.col)<=1)?a.timer:1;
 let due=1;
 for(const e of game.enemies)if(Math.abs(e.row-a.row)<=(a.role==='storm'?1:0)&&e.x>=a.x-.13){
  due=Math.min(due,Math.max(a.timer,a.role==='wall'?(e.x-a.x-.91)/game.march(e):0));
 }
 const next=game.plan[game.next];if(a.role!=='wall'&&next?.row===a.row)due=Math.min(due,Math.max(a.timer,next.t-game.time));
 return due;
}
function drawBoard(w,h){
 const b=game,shade=$('shade'),sw=Math.ceil(w*1.5),sh=Math.ceil(h*1.5);
 if(shade.width!==sw||shade.height!==sh){shade.width=sw;shade.height=sh}
 const under=shade.getContext('2d');under.setTransform(shade.width/w,0,0,shade.height/h,0,0);under.clearRect(0,0,w,h);
 stageView(w,h);const {z,x:dx,y:dy}=view;
 $('sky').style.transform=`translate(${dx}px,${dy}px) scale(${z})`;
 const tile=w*Field.dx*z,row=h*Field.dy*z,X=t=>dx+w*Field.left*z+t*tile,Y=r=>dy+h*Field.top*z+(r+.86)*row;
 const clock=phase==='ready'?ambient:b.time;
 const now=new Set([...b.towers,...b.enemies]);
 for(const a of living)if(!now.has(a)&&a.hp<=0&&a.x>.03)corpses.push({a,start:b.time});
 living=now;corpses=corpses.filter(v=>b.time-v.start<.49);
 for(const [id,u,v,hh,ww] of activeSites){
  const x=dx+w*u*z,y=dy+h*v*z;if(x+w*ww*z<0||x-w*ww*z>w)continue;
  const obj=Theatre.put('site'+id,id,x,y,h*hh*z,w*ww*z,{clock:reduced?0:clock,kind:'landmark',pitch:.23,angle:(u<.5?1:-1)*(id===42?.15:.33)});
  shadow(under,x,y,obj.drawWidth*.72);
 }
 Field.draw(under,b,X,Y,row,tile,$('sky').style.transform);
 for(let j=0;!reduced&&j<19;j++){
  const s=clock*.52+j*9.1,x=(.05+.9*((j*.618)%1))*w+Math.sin(s)*12,y=(.18+.78*((j*.376)%1))*h+Math.cos(s*1.2)*9;
  under.globalAlpha=.27+.24*Math.cos(s*2);oval(under,x,y,h*.003,h*.003,b.night?'#99ffff':'#fff4aa');
 }under.globalAlpha=1;
 function unit(a,death=0){
  const foe=a.uid!=null,dir=foe?-1:1,seed=(foe?a.uid:a.row*3+a.col)*.27;
  let p=poses.get(a);if(!p){p={last:a.x,step:seed,born:ambient,frame:clock,release:-10,impact:-10,stepped:-10};poses.set(a,p)}
  const moved=Math.abs(a.x-p.last);if(moved>0&&moved<.25){p.step+=moved*12;p.stepped=b.time}else p.step+=clamp(clock-p.frame,0,.2)*3.93;p.last=a.x;p.frame=clock;
  if(!death&&a.flash>0)p.release=b.time-((a.role==='medic'?.42:.32)-a.flash);
  if(!death&&a.hit>0)p.impact=b.time-((foe?.12:.17)-a.hit);
  // Specialist damage is instantaneous, but the return missile is released
  // during the last .16 s of the approach. Pose the attack on that frame.
  const windup=foe&&a.type===5&&!a.boss?.16:0;
  const hitTime=b.time-p.impact,anticipation=death?1:predict(a,foe)-windup;
  const since=anticipation<0?-anticipation:b.time-p.release+windup,strike=since>=0&&since<.43;
  const action=strike?.32+since/.43*.68:anticipation<.228?.32*(1-clamp(anticipation/.228)):-1;
  const hurt=clamp((hitTime-.025)/.054)*clamp((.26-hitTime)/.178),punch=strike?Math.cos(since*7)*Math.exp(-since*7):action>=0?-action*.49:0;
  const walk=foe&&!death&&b.time-p.stepped<.04&&!strike?(a.slow>0?.58:1):0,dead=death>0,fall=death/.49;
  const amp=reduced?0:1,book=a.id===4&&!foe,grove=a.id>=15&&a.id<30,beast=[18,19,29].includes(a.id),lift=walk*Math.abs(Math.sin(p.step));
  const spring=book?amp*(.29*Math.sin(since*28)*Math.exp(-since*6)+.14*Math.sin(hitTime*32)*Math.exp(-hitTime*8)):0;
  // Carry the actual book to the impact plane, regardless of the aspect ratio.
  // Only presentation moves: tile ownership, damage and the simulation clock do not.
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const plant=book?(strike?1-smooth((since-.045)/.218):smooth(1-anticipation/.085)):0;
  const gather=book&&!strike&&anticipation<.20?Math.sin(anticipation/.20*Math.PI)*(1-plant):0;
  if(book&&!strike&&anticipation<.2){
   const nearest=Math.min(...b.enemies.filter(e=>e.row===a.row&&e.x>=a.x-.13).map(e=>e.x-a.x));
   p.reach=Math.min(.91,nearest);
  }
  const stride=book?clamp(((strike?a.reach:p.reach)??.91)*tile/row-.858,.035,.65)*plant-.062*gather:.067*punch;
  const x=X(a.x)+amp*dir*row*(stride-.11*hurt-.22*fall),y=Y(a.row);
  if(x<-tile||x>w+tile||y<0||y>h+row*1.5)return;
  const scale=dead?Math.max(.04,1-fall*fall):1;
  const appear=amp*clamp(1-(ambient-p.born)/.24);
  // Leave a sliver of turf between adjacent ranks. Smoothly make room when a
  // moving boss is alongside a unit in the lane above, without shifting feet.
  let overlap=0;
  if(!closeView&&(a.boss||a.id===4||a.id===0||a.id===1)){
   for(const other of now)if(a.row===other.row+1)overlap=Math.max(overlap,smooth((.86-Math.abs(a.x-other.x))/.61));
  }
  const nominal=a.boss?1.085:beast?.89:a.id===6?.61:a.id===5?.86:book?1.04:.96;
  // Keep the row-one wing tips and halos below the hand, including on spawn.
  const room=!closeView&&a.row===0?(a.id===0?.795:.855):1.1;
  const hh=row*Math.min(room,nominal-overlap*Math.max(0,nominal-.885));
  const m=Theatre.put(a,!foe&&a.rank===2&&rankTwo[a.id]?rankTwo[a.id]:a.id,x,y,hh,tile*(a.boss?1.02:beast?1.02:a.id===6?.78:.91),{
   kind:foe?'invader':'defender',clock:reduced?0:clock+seed,angle:grove?undefined:dir*(book?.47:.64)+dir*amp*(walk*.052*Math.sin(p.step)+punch*.13),pitch:grove?undefined:a.id===6?.33:.13,
   delta:strike?since:-anticipation,reaction:amp?hitTime/.42:-1,defeat:dead?fall:-1,
   dy:amp*row*(lift*(grove?.009:.046)+.06*appear+.25*Math.sin(fall*Math.PI)),tilt:dir*amp*(hurt*.15-punch*.117+walk*.039*Math.sin(p.step)+1.6*fall),scale:scale*(1+.065*appear),spring,lean:amp*(plant-.65*gather),action,walk:walk*amp,step:amp*p.step,hurt:hurt*amp
  });
  const rad=clamp(m.drawWidth*.65,row*.26,row*.65)*scale;
  shadow(under,x+row*.09,y-row*.014,rad*1.06);shadow(under,x,y,rad*.72);
  if(beast&&!dead)for(const off of [-.30,.28])shadow(under,x+row*off,y-row*.018,rad*.32);
  if(dead)return;
  drawHealth(a,p,x,y,row,foe,b.time);
  if(a.boss)label('♛',x+row*.36,y-m.drawHeight*.78,row*.29,'#ffe16c');
  if(a.rank===2){
   const cx=X(a.x),base=y-row*.045;
   under.beginPath();under.ellipse(cx,base,Math.min(tile*.42,row*.48),row*.116,0,0,tau);
   under.lineWidth=row*.057;under.strokeStyle='#58311f';under.stroke();
   under.lineWidth=row*.028;under.strokeStyle='#ffdb63';under.stroke();
   rankPin(cx,y,tile,row);
  }else if(!foe&&!closeView&&b.level>=upgradeLevel&&b.towers.includes(a)&&!b.result)priceTag(X(a.x),y,tile,row,a.cost,b.gold>=a.cost);
  if(a.slow>0)label('❄',x-row*.2,y-m.drawHeight*.7,row*.25,'#adf4ff');
  if(book&&strike&&since<.19&&!reduced){ctx.save();ctx.strokeStyle='#fff8bf';ctx.globalAlpha=1-since/.19;ctx.lineWidth=row*.038;ctx.beginPath();ctx.arc(x,y-row*.54,row*.45,-1.44+since*2,.18+since*2);ctx.stroke();ctx.restore()}
 }
 for(const a of now)unit(a);for(const {a,start} of corpses)unit(a,b.time-start+.001);
 for(const p of b.shots)Flights.field(p,X,Y,row,under);
 for(const e of b.enemies)Flights.counter(e,b,X,Y,row);
 const age=f=>(f.preparation?ambient:b.time)-f.born;
 fx=fx.filter(f=>age(f)<f.life);
 for(const f of fx){
  const k=age(f)/f.life,x=X(f.x)-(f.book?.465*row:0),y=Y(f.y)-row*(f.book?.49:.54);
  ctx.save();ctx.globalAlpha=1-k*k;
  const col=f.kind==='heal'?'#8effc9':f.kind==='breach'||f.kind==='fall'?'#ff544d':['#ffdc55','#adf876','#8beaff'][side];
  if(f.kind==='power'){
   // Light runs along the ground; the silhouettes, hit bursts and HP bars stay in front.
   under.save();under.globalAlpha=(1-k)*(reduced?.4:1);
   const sweep=clamp(k*1.5),front=X(Field.span*sweep);
   for(let r=0;r<Field.rows;r++){
    const yy=Y(r)-row*.08;
    line(under,X(0),yy,X(Field.span),yy,col+'61',row*.27*(1-k));
    line(under,X(0),yy,X(Field.span),yy,'#fffade',row*.037*(1-k));
    if(!reduced){
     const pulse=under.createRadialGradient(front,yy,0,front,yy,row*.7);
     pulse.addColorStop(0,'#fffbd5');pulse.addColorStop(.34,col+'b0');pulse.addColorStop(1,col+'00');
     oval(under,front,yy,row*.7,row*.34,pulse);
     for(let i=0;i<7;i++){
      const x=front-i*row*.25;if(x<X(0))break;
      const d=row*.058*(1-i/8),py=yy-row*(.04+.54*Math.abs(Math.sin(r*8+i*2.53+k*4)));
      line(under,x-d,py,x+d,py,'#fff6c9',d*.64);line(under,x,py-2*d,x,py+2*d,col,d*.61);
     }
    }
   }
   under.restore();
  }else if(f.kind==='place'){
   if(!reduced){
    under.save();under.globalAlpha=(1-k)*.92;under.lineWidth=row*.042*(1-k*.65);
    under.strokeStyle='#fff4ae';under.beginPath();under.ellipse(x,Y(f.y),row*(.21+.36*k),row*(.05+.1*k),0,0,tau);under.stroke();under.restore();
   }
  }else if(f.shooter!==undefined&&!reduced){
   Flights.hit(f.shooter,x,y,row,k);
  }else if(f.book&&!reduced){
   ctx.translate(x,y);ctx.rotate(.19+k*.42);ctx.lineJoin='round';
   const size=row*(.23+.095*Math.sin(Math.PI*k))*(1-k*k);
   if(k<.66){ctx.beginPath();for(let j=0;j<16;j++){
    const r=size*(j%2?.34:j%4?.74:1),angle=j*tau/16;ctx.lineTo(Math.cos(angle)*r,Math.sin(angle)*r)
   }ctx.closePath();ctx.strokeStyle='#542032';ctx.lineWidth=row*.031;ctx.stroke();ctx.fillStyle='#ffb525';ctx.fill();oval(ctx,0,0,size*.3,size*.3,'#fffcdc')}
   for(let i=0;i<6;i++){
    ctx.rotate(tau/6);const u=row*(.17+.31*k),r=row*(1-k);ctx.fillStyle=i%2?'#ffbe25':'#fffcd1';
    ctx.beginPath();ctx.moveTo(u,0);ctx.lineTo(u+.18*r,-.035*r);ctx.lineTo(u+.14*r,.037*r);ctx.fill()
   }
  }else if(!reduced){
   const burst=f.kind==='hit'||f.kind==='kill';
   for(let i=0;i<9;i++){const a=tau*i/9+.3,rad=row*(.12+k*(burst?.55:.32)),v=rad+row*(i%2?.075:.16)*(1-k);line(ctx,x+Math.cos(a)*rad,y+Math.sin(a)*rad,x+Math.cos(a)*v,y+Math.sin(a)*v,i%2?col:'#fff9db',row*.045*(1-k))}
  }
  if(f.text)label(f.text,x,Math.max(.219*h,y-row*(.23+k*.45)),row*.25,'#fff0a4');ctx.restore();
 }
}
function render(){
 if(busy)return;const w=screenEl.clientWidth,h=screenEl.clientHeight;ctx.globalAlpha=1;ctx.setTransform($('play').width/w,0,0,$('play').height/h,0,0);ctx.clearRect(0,0,w,h);
 const field=game&&screenEl.classList.contains('ready');
 Theatre.viewport(w,h,!!(field&&game.night));if(field)drawBoard(w,h);drawPins();Theatre.finish();ctx.globalAlpha=1
}
window.holyWellTrace=()=>({time:game?.time,speed,view:{...view},...Theatre.report()});
function frame(now){
 const elapsed=Math.min(.15,Math.max(0,(now-last)/1000));last=now;
 if(!busy&&!document.hidden&&modal.hidden){
  ambient+=elapsed;
  if(phase==='play'){
   if(lastDraw){intervals.push(now-lastDraw);if(intervals.length>3600)intervals.shift()}lastDraw=now;
   score();acc+=elapsed*speed;while(acc>=dt&&!game.result){game.tick();acc-=dt}
   drain();if(now-selTimer>75||game.result){hud();selTimer=now}render();
   // A decided battle hands off once to the closing beat (victory.js). It saves via
   // finishBattle(), sets phase='victory' so this branch stops ticking, then opens the receipt.
   if(game.result)Victory.begin();
  }else if(now-selTimer>30){render();selTimer=now}
 }else{
  lastDraw=0;
  // Hidden tabs stall this loop. Catch up only while hidden and Pause when away is off; screen.js repeats it on a timer. Do not edit the finishBattle call above.
  if(document.hidden&&!Levels.pausesWhenAway())awayBattle(now);
 }
 requestAnimationFrame(frame)
}
title();requestAnimationFrame(frame);
