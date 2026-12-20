'use strict';
const assert=require('node:assert/strict');
const {Battle}=require('./battle.cjs');
for(const side of [0,1,2]){
 const b=new Battle(side,0);
 assert(!b.formations.some(f=>/Guard lanes/.test(f.hint)),'Only one Guard order per wave');
 assert.equal(typeof b.order,'function','Expected a lane order action in combat');
 assert(!b.order('rally',1),'No pre-battle buff');
 while(b.wave===0)b.tick();
 const gold=b.gold, charge=b.charge;
 for(const row of [-1,5,1.2])assert(!b.order('rally',row));
 assert(!b.order('test',2));
 assert(b.order('rally',1));assert(!b.order('guard',2));
 assert.equal(b.gold,gold);assert.equal(b.charge,charge);
 for(let r=1;r<=2;r++){
   if(r===2)b.spawn({...b.plan[0],row:2});
   b.enemies.at(-1).x=3;assert(b.place(0,r,1));
 }
 for(let i=0;i<26;i++)b.tick();
 const [a,c]=b.enemies;
 assert.equal(c.max-c.hp,b.deck[0][5]);assert.equal(a.max-a.hp,Math.ceil(b.deck[0][5]*1.6));
 for(let i=0;i<610;i++)b.tick();assert(!b.activeOrder);assert(!b.order('guard',1),'Expired order still spent');
 while(b.wave<2&&!b.result)b.tick();assert.equal(b.wave,2);assert(b.order('guard',4));
 const front=b.enemies.find(e=>e.row===4);assert(front);const x=front.x;
 b.tick();assert(Math.abs(x-front.x-front.speed/120)<1e-7);
 assert(b.place(2,4,3));front.x=3.98;front.timer=0;b.tick();assert.equal(b.has(4,3).max-b.has(4,3).hp,10);
 const retry=new Battle(side,0);assert(!retry.activeOrder);assert(!retry.order('guard',1));
 const clock=new Battle(side,7);
 while(clock.time<13)clock.tick();
 assert(clock.order('guard',3));
 for(let i=0;i<599;i++)clock.tick();
 assert(clock.activeOrder,'Guard ended before 10 seconds');
 clock.tick();assert(!clock.activeOrder,'Guard must end on tick 600');
}
console.log('Lane-only rally, guard, order expiry, wave reset and restart verified for each faction');
