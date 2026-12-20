'use strict';
const assert=require('node:assert/strict');
const {Battle,rosters}=require('./battle.cjs');
const shooters=new Set(), raiders=new Set();
for(const [side,deck] of rosters.entries()){
 for(const [slot,[id,,role,cost]] of deck.entries()){
  if(['income','wall','medic'].includes(role))continue;
  const b=new Battle(side,7);b.gold=cost;
  assert(b.place(slot,2,0));
  for(const row of [1,2,3])b.spawn({...b.plan[0],row});
  for(let i=0;i<10;i++)b.tick();
  assert.equal(b.shots.length,role==='storm'?3:1);
  for(const p of b.shots){assert.equal(p.shooter,id,'flight lost the shooter');assert.equal(p.from,2)}
  b.sell(2,0); // Even a sold shooter must keep its flight and impact identity.
  for(let i=0;i<70;i++)b.tick();
  const hits=b.events.filter(e=>e.kind==='hit');
  assert.equal(hits.length,['burst','storm'].includes(role)?3:1);
  assert(hits.every(e=>e.shooter===id && e.actorId===undefined),'no second audio launch on impact');
  shooters.add(id);
 }
 for(let j=0;j<8;j++)for(const p of new Battle(side,j).plan)if(p.type===5&&!p.boss)raiders.add(p.id);
}
assert.equal(shooters.size,15);assert.deepEqual([...raiders].sort((a,b)=>a-b),[13,19,37]);
console.log(shooters.size,'defender flights and matching impacts;',raiders.size,'long-reach attackers');
