const assert=require('node:assert/strict');
const {Battle,stages}=require('./battle.cjs');
for(let f=0;f<3;f++)for(let c=0;c<stages.length;c++){
  const b=new Battle(f,c);
  for(const p of b.plan){
    const family=p.id<15?0:p.id<30?1:2;
    assert.notEqual(family,f,`Friendly fire: faction ${f}, chapter ${c+1}, wave ${p.w}, unit ${p.id}`);
    if(f<2)assert.equal(family,c>=4&&p.w===2?2:1-f);
  }
}
assert.deepEqual(new Battle(0,0).plan.slice(0,2).map(p=>p.id),[18,16]);
assert.deepEqual(new Battle(1,0).plan.slice(0,2).map(p=>p.id),[4,7]);
console.log('All campaign spawns oppose the defending faction.');