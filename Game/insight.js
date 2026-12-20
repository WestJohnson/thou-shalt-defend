// Tower insight: plain summaries and a tactical detail sheet for the selected card.
// Numbers come from the live roster tuple and Battle rules in battle.cjs; this
// file draws only an abstract range diagram. The defender itself stays the live
// 3D model on the field behind the dialog.
const Insight=(()=>{
 const s2=n=>String(+(+n).toFixed(2));
 const rate=(n,cd)=>String(+(n/cd).toFixed(1));
 const cur=()=>currency[side];
 // Role sheet: tag, what it does, range in words, how to use it, where to place it.
 const sheet={
  bolt:{tag:'Lane shooter',does:'Fires down its own lane at the nearest invader on or ahead of its tile. Each shot stops at the first foe.',
   range:'Its own lane, from its tile to the far edge. Hits the first foe only.',
   use:'Steady single-target damage. Works best when a blocker holds foes still in front of it.',
   place:'Near the gate on the left, with a blocker a few tiles further right in the same lane.'},
  income:{tag:'Collector · no attack',
   range:'Keep it near the gate, behind your fighters.',
   use:'Buy one early. Protect your lanes before buying another.',
   place:'Use a quiet lane on the left. If the oldest falls or is sold, the next oldest earns full pay.'},
  wall:{tag:'Blocker · melee',does:'Invaders halt at the first defender in their lane. It strikes the foe standing directly in front of it.',
   range:'Its own lane, less than one tile ahead.',
   use:'Buy time for shooters. Promote it to restore full health mid-fight.',
   place:'A few tiles right of your shooters in the lane under pressure.'},
  frost:{tag:'Slowing shooter',does:'Shoots the nearest foe in its lane. Each hit slows that foe to 40% speed for about 2 seconds.',
   range:'Its own lane, to the far edge. Slows the first foe it hits.',
   use:'Answer runners and fast foes so other defenders get more shots.',
   place:'Behind a blocker. Flank lanes 1 and 5 when a Footrace is coming.'},
  medic:{tag:'Healer · no attack',does:'Deals no damage. Heals every hurt defender in the 3 × 3 square around it, including diagonals and itself.',
   range:'The eight surrounding tiles plus its own.',
   use:'Keeps blockers standing. It waits until someone is hurt, then heals at once.',
   place:'One tile behind your blockers, on the border of two busy lanes to cover both.'},
  burst:{tag:'Splash shooter',does:'Its shell hits the first foe in its lane. Foes within about a tile, in that lane or either neighbor, take 62% splash.',
   range:'Its own lane to the far edge, then a splash about one tile around the impact across three lanes.',
   use:'Break up clusters and choirs rather than lone runners.',
   place:'Middle lanes 2–4 so the splash reaches neighboring lanes, behind a blocker that bunches foes up.'},
  pierce:{tag:'Lane piercer',does:'Its shot passes through every foe in its lane, hitting each one once.',
   range:'Its whole lane to the far edge. Hits every foe in line.',
   use:'Long queues and Iron File columns.',
   place:'Behind a blocker in the lane with the longest line of foes.'},
  storm:{tag:'Three-lane striker',does:'Each volley sends one shot into its own lane and one into each neighbor. Each shot stops at the first foe.',
   range:'Its lane and both neighbors to the far edge. First foe in each lane.',
   use:'Covers several lanes at once against spread-out waves.',
   place:'A middle lane covers three lanes. In lane 1 or 5 it covers only two.'}
 };
 const effect=a=>{
  const [,,role,,,dmg,cd]=a;

  if(role==='medic')return `+${dmg} health every ${s2(cd)}s`;
  if(role==='wall')return `${dmg} melee every ${s2(cd)}s`;
  return `${dmg} damage every ${s2(cd)}s`;
 };
 const short={bolt:'Shoots the first foe in its lane',wall:'Blocks its lane',frost:'Slows the first foe it hits',
  medic:'Heals the 3 × 3 around it',burst:'Hits a foe and splashes nearby lanes',pierce:'Hits every foe in its lane',storm:'Shoots up to three lanes'};
 function summary(a){
  if(!a)return '';
  const role=a[2];
  if(role==='income')return `Earns ${cur()} every ${s2(a[6])}s: +${collectorPay.lead} for the oldest, +${collectorPay.extra} for each extra. No attack.`;
  return `${short[role]} · ${effect(a)}`;
 }
 // Abstract 5-lane board plus the approach strip; gate on the left, foes enter right.
 function pattern(role){
  const R=battlefield.rows,C=battlefield.cols+battlefield.approach,m=new Map();
  const set=(r,c,k)=>{if(r>=0&&r<R&&c>=0&&c<C)m.set(r*C+c,k)};
  const lane=(r,from,k='path')=>{for(let c=from;c<C;c++)set(r,c,k)};
  let src=[2,1];
  switch(role){
   case 'income':src=[2,0];break;
   case 'wall':src=[2,3];set(2,4,'hit');break;
   case 'bolt':lane(2,2);set(2,5,'hit');break;
   case 'frost':lane(2,2);set(2,5,'slow');break;
   case 'pierce':lane(2,2,'hit');break;
   case 'burst':lane(2,2);for(let r=1;r<=3;r++)for(let c=4;c<=6;c++)set(r,c,'splash');set(2,5,'hit');break;
   case 'storm':lane(1,1);lane(2,2);lane(3,1);set(1,6,'hit');set(2,4,'hit');set(3,5,'hit');break;
   case 'medic':src=[2,2];for(let r=1;r<=3;r++)for(let c=1;c<=3;c++)set(r,c,'heal');break;
  }
  set(src[0],src[1],'src');
  const kinds=new Set(m.values());
  const tiles=Array.from({length:R*C},(_,i)=>{
   const kind=m.get(i)||'',delay=kind==='path'?` style="--delay:${(i%C)*100}ms"`:'';
   return `<i class="${kind}${i%C>=battlefield.cols?' approach':''}"${delay}>${kind==='src'?Ledger.mark(role):''}</i>`;
  }).join('');
  return {tiles,kinds,C};
 }
 const key={src:'This defender',path:'Shot path',hit:'Hit',slow:'Hit + slow',splash:'Splash 62%',heal:'Healed'};
 function live(a){
  const b=game,[id,name,role,cost,hp]=a,lines=[];
  const owned=b.towers.filter(t=>t.id===id),upgraded=owned.filter(t=>t.rank===2).length;
  if(role==='income'){
   const working=b.towers.some(t=>t.role==='income');
   lines.push(working?`A lead collector is working, so your next ${name} earns +${collectorPay.extra}.`:`No collector yet: your next ${name} earns the full +${collectorPay.lead}.`);
  }else lines.push(`On the field: ${owned.length}.`);
  if(upgraded)lines.push(`${upgraded} at ★ Level 2.`);
  const hits=damage=>Math.ceil(hp/(damage*b.tuning.hit));
  if(role!=='income')lines.push(`Level 1: ${hits(20+2*b.level)} hits to fall, or ${hits(66)} from a boss.`);
  lines.push(b.gold>=cost?`Affordable now · ${b.gold} ${cur()}`:`Need ${cost-b.gold} more ${cur()}`);
  return lines.join(' ');
 }
 let back='play';
 function open(i=slot){
  if(!game)return false;
  const a=game.deck[i<0?0:i];if(!a)return false;
  if(phase!=='insight')back=phase;
  const [id,,role,cost,hp,dmg,cd]=a,info=sheet[role],grid=pattern(role);
  const stat=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const stats=stat('Cost',cost)+stat('HP',hp)+(role==='income'
   ?stat('Payout',`+${collectorPay.lead} / +${collectorPay.extra}`)+stat('Every',`${s2(cd)}s`)+stat('Per min',`${Math.round(collectorPay.lead*60/cd)} / ${Math.round(collectorPay.extra*60/cd)}`)
   :stat(role==='medic'?'Heal':'Damage',role==='medic'?'+'+dmg:dmg)+stat('Every',`${s2(cd)}s`)+stat(role==='medic'?'Heal/s':role==='storm'?'Lane DPS':'DPS',rate(dmg,cd)));
  const description=role==='income'?`Every ${s2(cd)}s, your oldest collector earns ${collectorPay.lead} ${cur()}. Each extra earns ${collectorPay.extra}.`:info.does;
  const gate=game.level<upgradeLevel?` Unlocks in chapter ${upgradeLevel+1}.`:'';
  const promote=role==='income'
   ?`Upgrade costs ${cost} ${cur()}${gate} Tap twice to restore health, raise it to ${Math.round(hp*1.6)} HP and collect every ${s2(cd*.6)}s.`
   :`Upgrade costs ${cost} ${cur()}${gate} Tap twice for a full heal, ${Math.round(hp*1.6)} HP and ${Math.ceil(dmg*1.58)} ${role==='medic'?'healing':'damage'} every ${s2(cd*.84)}s.`;
  const legend=[...Object.keys(key)].filter(k=>grid.kinds.has(k)).map(k=>`<li><i class="${k}" aria-hidden="true"></i>${key[k]}</li>`).join('');
  const hue=typeof cloth!=='undefined'?cloth[side]:'#92333c';
  pop('insight',`<div class="insight" style="--cloth:${hue};--cols:${grid.C}">
  ${icon('resume:'+back,'close','Close tower insight')}
  <section class="lead"><small>${Ledger.mark(role)}${info.tag}</small><h2 id="insightTitle">${names[id]}</h2><p class="does">${description}</p>
   <figure class="range"><div class="ends" aria-hidden="true"><span>◂ Gate</span><span>Foes enter ◂</span></div>
    <div class="board" role="img" aria-label="Range: ${info.range}">${grid.tiles}</div>
    <figcaption><ul class="key">${legend}</ul><span>${info.range}</span></figcaption></figure></section>
  <section class="notes"><dl class="stats">${stats}</dl>
   <ul class="tactics"><li><b>Use</b>${info.use}</li><li><b>Place</b>${info.place}</li><li><b>★ Lv 2</b>${promote}</li></ul>
   <p class="live" aria-live="polite">${live(a)}</p>
   ${btn('resume:'+back,'Back to battle','primary')}</section></div>`);

  return true;
 }
 return Object.freeze({summary,open,purpose:role=>short[role]});
})();
