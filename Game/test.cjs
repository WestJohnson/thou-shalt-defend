const assert=require('node:assert/strict');const {Battle,rosters,stages,upgradeLevel}=require('./battle.cjs');
for(let side=0;side<3;side++)for(let mission=0;mission<stages.length;mission++){
 let b=new Battle(side,mission);assert.equal(b.place(0,-1,1),false);assert.equal(b.place(0,1,-1),false);assert.equal(b.place(0,1,0),true);let gold=b.gold;assert.equal(b.place(0,1,0),false);assert.equal(gold,b.gold);assert.equal(b.sell(1,0),true);
 let lose=new Battle(side,mission);for(let n=0;n<60*150&&!lose.result;n++)lose.tick();assert.equal(lose.result,'lose');
 b=new Battle(side,mission);for(let i=0;i<60*160&&!b.result;i++){
 if(i%24===0){let danger=b.danger();let rows=[...new Set([...danger,...b.enemies.map(e=>e.row),0,1,2,3,4])];
 for(let col of [0,1,2,3,4])for(let row of rows){if(!b.has(row,col)&&b.place(0,row,col))break}
 if(b.enemies.length>=4)b.power()}
 b.tick()}
 console.log(side,mission,b.result,b.lives,b.kills,Math.round(b.time));assert.equal(b.result,'win');const now=b.time;b.tick();assert.equal(now,b.time);
}
// Upgrades stay locked before upgradeLevel; the lesson after that chapter introduces them.
const early=new Battle(0,0);early.place(0,1,2);const locked=early.has(1,2);assert.equal(upgradeLevel,1);assert(!early.promote(locked));assert.equal(locked.rank,undefined);assert.equal(early.gold,95);
const trial=new Battle(0,upgradeLevel);trial.place(0,1,2);const unit=trial.has(1,2);unit.hp=5;assert(trial.promote(unit));assert.equal(trial.gold,50);assert.equal(unit.max,unit.hp);assert(!trial.promote(unit));assert(trial.sell(1,2));assert.equal(trial.gold,95);assert(!trial.promote(unit));
for(let s=0;s<3;s++){
 let b=new Battle(s,7);b.gold=5000;
 for(let i=0;i<8;i++)assert(b.place(i,i%5,Math.floor(i/5)));
 for(let i=0;i<560;i++)b.tick();assert(b.gold>4000);b.charge=100;assert(b.power());assert.equal(b.charge,0);assert(!b.power());
 const j=new Battle(s,0);j.next=j.plan.length;j.spawn({...j.plan.at(-1),boss:true});j.enemies[0].x=.036;j.tick();assert.equal(j.result,'lose');
}
// One full collector; each extra earns a supplement. The next inherits when sold.
for(const [side,deck] of rosters.entries()) {
 const b=new Battle(side,0);
 for(let r=0;r<3;r++) assert(b.place(1,r,0));
 function payments(){
  b.events.length=0;
  for(let i=0;i<Math.ceil(deck[1][6]*60)+2;i++) b.tick();
  return b.events.filter(e=>e.kind==='gain').map(e=>[e.y,e.text]);
 }
 assert.deepEqual(payments(),[[0,'+16'],[1,'+4'],[2,'+4']]);
 assert(b.sell(0,0));
 assert.deepEqual(payments(),[[1,'+16'],[2,'+4']]);
}
console.log('Campaign, veteran, power, boss and collector tests passed');