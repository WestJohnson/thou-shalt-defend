'use strict';
// All positions are in tiles. A squad advances one bounded 60 Hz slice at a time.
const stages=[
 ['The Unpaid Tithe','The well belongs to both villages. This has never stopped anyone.',0,3,3,1],
 ['Vespers','The bells ring for the fallen. The bell ringer charges by the head.',1,3,4,2],
 ['A Goat in Court','The accused ate the evidence. Twice.',0,3,5,0],
 ['Moon Tax','Moonlight is now taxable. The moon has declined to comment.',1,4,4,3],
 ['Relic Dealers','The relic is authentic. All seven copies of it.',0,4,5,1],
 ['The Quiet Siege','The ceasefire lasts until somebody sneezes.',1,4,6,2],
 ['Trial by Fire','An independent inquiry has found the fire innocent.',0,4,7,0],
 ['Last Rites','The well runs dry. Nobody thought to check it before the war.',1,5,7,3]
];
const banners=['The Order','The Grove','Free Cities'];
const powers=['Judgement','Briar storm','Peer review'];
const currency=['Faith','Offerings','Evidence'];
// id, short name, role, cost, health, damage, seconds per attack
const rosters=[
 [[5,'Font','bolt',45,105,19,1.04],[6,'Tithe','income',35,72,0,5],[4,'Bonk','wall',35,395,22,.84],[12,'Bell','frost',70,130,27,1.32],[11,'Monk','medic',65,125,28,2.25],[0,'Seraph','burst',105,130,56,1.52],[1,'Wheel','pierce',120,160,42,1.19],[3,'Angel','storm',185,195,46,1.1]],
 [[21,'Witch','bolt',45,115,17,.92],[22,'Rune','income',35,100,0,5],[20,'Oak','wall',35,455,15,.95],[27,'Hex','frost',65,128,24,1.16],[25,'Nymph','medic',60,133,32,2.4],[23,'Spore','burst',100,109,49,1.34],[15,'Regent','pierce',120,185,40,1.07],[28,'Storm','storm',160,146,51,1.23]],
 [[31,'Bolt','bolt',45,95,15,.79],[35,'Tax','income',35,80,0,4.8],[37,'Smith','wall',35,376,25,.87],[33,'Lens','frost',65,96,28,1.45],[38,'Surgeon','medic',60,96,29,2.2],[30,'Siege','burst',100,118,59,1.65],[46,'Mortar','pierce',115,138,50,1.35],[36,'Fling','storm',165,178,67,1.58]]
];
const collectorPay={lead:16,extra:4};
// Tower upgrades open from this chapter index onward (0 = The Unpaid Tithe). Clearing
// the chapter before it is what introduces them.
const upgradeLevel=1;
const roles={bolt:'Shoots down its lane',income:`First +${collectorPay.lead}, others +${collectorPay.extra} per cycle`,wall:'Blocks and hits up close',frost:'Slows enemies on hit',medic:'Heals nearby allies',burst:'Blasts a cluster',pierce:'Hits the whole lane',storm:'Strikes three lanes'};
const opposition=[ [18,16,17,26,29,19,24,15,28],[4,7,9,10,8,13,14,2,3],[39,34,32,45,30,37,36,47,46] ];
// The approach occupies one additional strip beyond the buildable columns.
const battlefield=Object.freeze({rows:5,cols:7,approach:1});
const valid=(row,col)=>Number.isInteger(row)&&row>=0&&row<battlefield.rows&&Number.isInteger(col)&&col>=0&&col<battlefield.cols;
const dt=1/60;
// Easy is the original tuning and the default for two-argument callers.
// hp scales enemy health per chapter; hit scales enemy blows; speed scales
// marching (each one number or a per-chapter array). Chapters 6-8 already sit
// near the limit of the scripted policies, so the health increase tapers there
// instead of cliffing into a loss. Normal: chapters 1-3 carry most of the extra
// health (they were a free three stars). The Quiet Siege's night rush of six is
// the hardest opening sortie before chapter 8, so Normal leaves its health at
// Easy's and hits a little softer, while Trial by Fire hits harder; losses then
// rise chapter by chapter (difficulty.test.cjs measures this with curve.cjs).
const difficulties=Object.freeze({
 easy:Object.freeze({hp:Object.freeze([1,1,1,1,1,1,1,1]),hit:1,speed:1}),
 normal:Object.freeze({hp:Object.freeze([2.1,2,1.8,1.25,1.2,1,1.1,1.01]),hit:Object.freeze([1.3,1.45,1.45,1.3,1.3,1.2,1.45,1.3]),speed:1}),
 hard:Object.freeze({hp:Object.freeze([2.4,2.4,2.1,1.45,1.4,1.12,1.15,1.01]),hit:1.5,speed:1.08})
});
const orderTicks=Math.round(10/dt);
// Middle waves teach a different response as the deck opens up. Each order
// supplies its briefing and the corresponding [row, seconds early, optional type].
const middleWaves=[
 ['Pincers'], ['Iron File'], ['Footrace'], ['Choir','Footrace'],
 ['Pincers','Long Reach'], ['Long Reach','Iron File'],
 ['Footrace','Choir'], ['Pincers','Choir','Iron File']
];
function orders(level,w,waves,n,offset){
 if(!w){
  // Move the second pass one lane over rather than doubling the initial rush.
  const sweep=j=>(offset+3*j+(j>=n?1:0))%battlefield.rows;
  return {name:'First Bell',hint:`Cover lane ${sweep(0)+1}, then ${sweep(1)+1}.`,rank:j=>[sweep(j)]};
 }
 const lane=step=>(offset+w-1+step)%battlefield.rows;
 const main=lane(0),number=main+1;
 if(w===waves-1){
  const escort=[main,lane(1),lane(4),main,lane(2),lane(3)];
  return {name:'Crown Guard',hint:`Save power for the boss in lane ${number}.`,
   rank:(j,boss)=>[boss?main:escort[j%6],!boss && j%3===2 ? .8 : 0]};
 }
 const name=middleWaves[level][w-1];
 switch(name){
  case 'Pincers':
   return {name,hint:'Cover both flanks: lanes 1 and 5.',rank:j=>[[0,4,2,1,3][j%5],j%5===1?1.12:0]};
  case 'Iron File':
   return {name,hint:level>=4?`Pierce the line in lane ${number}.`:`Block lane ${number} and shoot from behind.`,
    rank:j=>[j%2?lane(1+Math.floor(j/2)%4):main]};
  case 'Footrace':
   return {name,hint:'Slow runners in lanes 1 and 5.',rank:j=>[[0,1,2,4,3,2][j%6],0,j%3===0?3:undefined]};
  case 'Choir':
   return {name,hint:'Blast lanes 2–4 as a group.',rank:j=>[[2,1,3][j%3],.95*(j%3)]};
  case 'Long Reach':
   return {name,hint:`Use shooters, not walls, in lane ${number}.`,
    rank:j=>[[main,lane(1),lane(3),main,lane(4),lane(2)][j%6],0,j%3===0?5:undefined]};
 }
}
class Battle{
 constructor(side,level,difficulty='easy'){
  if(!Object.hasOwn(difficulties,difficulty))throw new RangeError(`Unknown difficulty: ${difficulty}`);
  // Each tuning field is one number or a per-chapter array.
  this.difficulty=difficulty;const tune=difficulties[difficulty],pick=v=>Array.isArray(v)?v[level]??v.at(-1):v;
  this.tuning={hp:pick(tune.hp),hit:pick(tune.hit),speed:pick(tune.speed)};
  this.side=side;this.level=level;this.deck=rosters[side].slice(0,Math.min(8,3+level));this.time=0;this.gold=140;this.lives=3;this.kills=0;this.charge=0;this.wave=0;this.result='';this.towers=[];this.enemies=[];this.shots=[];this.events=[];this.plan=[];this.next=0;this.uid=0;
  const [,,night,waves,n,offset]=stages[level];this.night=night;this.waves=waves;
  let t=3.6;this.income=2.2;this.formations=[];
  this.orderedWave=0;this.activeOrder=null;
  // Keep the original first sortie. Reinforcements march right through wave changes.
  const beat=2.25-.35*(waves-3);
  for(let w=0;w<waves;w++){
   const count=n+7+w;
   const {name,hint,rank}=orders(level,w,waves,n,offset);
   this.formations.push({name,hint});
   // The opposition table is indexed by defending faction: Grove attacks Order, and vice versa.
   const rival=side===2?(w+level)%2:level>=4&&w===1?2:side;
   for(let j=0;j<count;j++){
    const boss=w===waves-1&&j===count-1;
    const [row,early=0,specialist]=rank(j,boss);
    const type=!j&&!w?0:specialist??(j+2*w+level)%Math.min(7,level+2);
    const id=opposition[rival][boss?(level>=6?8:7):type];
    this.plan.push({t:t-early,row,w:w+1,boss,type,id});
    t+=w===0&&j<n?2.65-level*.19:beat;
   }
  }
 }
 event(kind,x,y,text='',actorId){
  const cue={kind,x,y,text};
  if(actorId!==undefined)cue.actorId=actorId;
  this.events.push(cue);if(this.events.length>70)this.events.shift()
 }
 has(row,col){return this.towers.find(t=>t.row===row&&t.col===col)}
 place(slot,row,col){const card=this.deck[slot];if(!card||!valid(row,col)||this.result||this.has(row,col)||card[3]>this.gold||this.enemies.some(e=>row===e.row&&Math.abs(e.x-col-.5)<.48))return false;
  const [id,,role,cost,hp,dmg,cd]=card;this.gold-=cost;this.towers.push({id,row,col,x:col+.5,role,cost,hp,max:hp,dmg,cd,timer:role==='income'?cd:.12,flash:0,hit:0});this.event('place',col+.5,row,'',id);return true}
 promote(t){
  if(!this.towers.includes(t)||this.level<upgradeLevel||t.rank===2||this.gold<t.cost||this.result)return false;
  this.gold-=t.cost;t.rank=2;t.max=Math.round(t.max*1.6);t.hp=t.max;t.dmg=Math.ceil(t.dmg*1.58);t.cd*=t.role==='income'?.60:.84;t.timer=Math.min(t.timer,t.cd);this.event('gain',t.x,t.row,'★',t.id);return true
 }
 sell(row,col){let t=this.has(row,col);if(!t||this.result)return false;let refund=Math.floor(t.cost*(t.rank===2?1:.5));this.towers.splice(this.towers.indexOf(t),1);this.gold+=refund;this.event('gain',t.x,row,'+'+refund,t.id);return true}
 danger(){return [...new Set(this.plan.slice(this.next).filter(e=>e.t-this.time<4.5).map(e=>e.row))]}
 order(kind,row){
  if(this.result||this.wave===this.orderedWave||!valid(row,0)||!['rally','guard'].includes(kind))return false;
  this.orderedWave=this.wave;this.activeOrder={kind,row,ticks:orderTicks};
  return true
 }
 ordered(kind,row){return this.activeOrder?.kind===kind&&this.activeOrder.row===row}
 march(e){return e.speed*(e.slow>0?.4:1)*(this.ordered('guard',e.row)?.5:1)}
 // Combat and the pre-contact animation must aim at the same front defender.
 front(e,lead=0){
  const reach=(e.type===5&&!e.boss?1.5:.60)+lead;
  let a=null;
  for(const t of this.towers)if(t.hp>0&&t.row===e.row&&e.x-t.x>=-.06&&e.x-t.x<=reach&&(!a||a.x<t.x))a=t;
  return a;
 }
 strike(e,dmg,book,shooter){this.damage(e,this.ordered('rally',e.row)?Math.ceil(dmg*1.6):dmg,book,shooter)}
 spawn(p){
  // Reinforcements grow with wave progress, not the player's purchases. The
  // first sortie keeps its original health even in five-wave chapters.
  const progress=(p.w-1)/(this.waves-1);
  const strength=44+this.level*8+p.w*4+progress*(80+this.level*20);
  const h=(p.boss?225+this.level*110:strength*[1,.87,1.24,.82,1.85,1.15,1.52][p.type])*this.tuning.hp;
  if(p.w!==this.wave){this.wave=p.w;this.activeOrder=null;this.event('wave',3.5,0,String(this.wave))}
  this.enemies.push({...p,hp:h,max:h,x:7.85,uid:++this.uid,speed:(p.boss?.26:(.37+this.level*.014)*[1,1.35,.92,1.59,.71,1,1.11][p.type])*this.tuning.speed,slow:0,timer:.4,flash:0,hit:0});
  this.event('arrival',7.85,p.row,'',p.id);
  if(p.boss)this.event('boss',7.6,p.row)
 }
 damage(e,dmg,book=null,shooter){if(e.hp<=0)return;e.hp-=dmg;e.hit=.12;this.event('hit',e.x,e.row);if(shooter!==undefined)this.events[this.events.length-1].shooter=shooter;if(book){book.reach=e.x-book.x;this.events[this.events.length-1].book=true}if(e.hp<=0){this.kills++;this.gold+=e.boss?35:9;this.charge=Math.min(100,this.charge+12);this.event('kill',e.x,e.row,e.boss?'+35':'+9',e.id)}}
 power(){if(this.result||this.charge<100||!this.enemies.length)return false;for(const e of this.enemies){this.damage(e,[105,66,77][this.side]);if(this.side===1)e.slow=6;if(this.side===2)e.x=Math.min(7.85,e.x+1.55)}this.enemies=this.enemies.filter(e=>e.hp>0);this.charge=0;this.event('power',4,2);return true}
 tick(){
  if(this.result)return;this.time+=dt;this.charge=Math.min(100,this.charge+dt*1.65);
  if(this.activeOrder&&--this.activeOrder.ticks===0)this.activeOrder=null;
  if(this.time>=this.income){this.income+=this.night?2.75:2.25;this.gold+=12;this.event('income',0,0)}
  while(this.next<this.plan.length&&this.plan[this.next].t<=this.time)this.spawn(this.plan[this.next++]);
  for(const t of this.towers){t.timer-=dt;t.flash-=dt;t.hit-=dt;if(t.timer>0)continue;
   if(t.role==='income'){
    // The oldest surviving collector gets the lead rate. Selling or losing it passes the bonus on.
    const lead=this.towers.find(a=>a.role==='income');
    const pay=t===lead?collectorPay.lead:collectorPay.extra;
    this.gold+=pay;t.timer=t.cd;t.flash=.32;this.event('gain',t.x,t.row,'+'+pay,t.id);continue
   }
   if(t.role==='medic'){let healed=false;for(const a of this.towers)if(Math.abs(a.col-t.col)<=1&&Math.abs(a.row-t.row)<=1&&a.hp<a.max){a.hp=Math.min(a.max,a.hp+t.dmg);healed=true;this.event('heal',a.x,a.row,'+',t.id)}if(healed){t.timer=t.cd;t.flash=.42}continue}
   let fired=false;
   for(let r=t.row-(t.role==='storm'?1:0);r<=t.row+(t.role==='storm'?1:0);r++){
    let target=null;for(const e of this.enemies)if(e.hp>0&&e.row===r&&e.x>=t.x-.13&&(!target||e.x<target.x))target=e;
    if(!target)continue;
    if(t.role==='wall'){if(target.x-t.x>.91)continue;this.strike(target,t.dmg,t.id===4?t:null)}else this.shots.push({shooter:t.id,x:t.x+.1,row:r,from:t.row,origin:t.x,aim:target,role:t.role,dmg:t.dmg,seen:[]});
    fired=true;
   }
   if(fired){t.timer=t.cd;t.flash=.32;this.event('shot',t.x,t.row,'',t.id)}
  }
  for(const p of this.shots){let start=p.x;p.x+=dt*6.7;
   for(const e of this.enemies)if(e.hp>0&&e.row===p.row&&e.x>=start-.28&&e.x<=p.x+.18&&!p.seen.includes(e.uid)){
    this.strike(e,p.dmg,null,p.shooter);p.seen.push(e.uid);if(p.role==='frost')e.slow=2.12;
    if(p.role==='burst')for(const a of this.enemies)if(a!==e&&Math.abs(a.row-e.row)<=1&&Math.abs(a.x-e.x)<.95)this.strike(a,p.dmg*.62,null,p.shooter);
    if(p.role!=='pierce'){p.x=10;break}
   }
  }
  this.shots=this.shots.filter(p=>p.x<8.35);
  for(const e of this.enemies){if(e.hp<=0)continue;e.timer-=dt;e.flash-=dt;e.hit-=dt;e.slow-=dt;
   const a=this.front(e);
   if(a){
    if(e.timer<=0){
     e.timer=.87;e.flash=.32;a.hit=.17;a.hp-=(e.boss?66:20+this.level*2)*this.tuning.hit*(this.ordered('guard',e.row)?.5:1);
     this.event('enemyHit',a.x,a.row,'',e.id);
     if(e.type===5&&!e.boss)this.events[this.events.length-1].ranged=true;
     if(a.hp<=0)this.event('fall',a.x,a.row,'',a.id)
    }
   }
   else e.x-=this.march(e)*dt;
   if(e.x<.035){e.hp=0;this.lives=Math.max(0,this.lives-(e.boss?3:1));this.event('breach',.25,e.row,'',e.id);if(!this.lives){this.result='lose';return}}
  }
  this.towers=this.towers.filter(t=>t.hp>0);this.enemies=this.enemies.filter(e=>e.hp>0);
  if(this.next===this.plan.length&&!this.enemies.length)this.result='win';
 }
}
if(typeof module!=='undefined')module.exports={Battle,rosters,stages,difficulties,upgradeLevel};
