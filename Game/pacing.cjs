'use strict';
const assert = require('node:assert/strict');
const {Battle, rosters, stages} = require('./battle.cjs');

// Keep the original effect coordinates and strings; audio follows the acting
// model (including id 0), or the model that dies / crosses the gate.
function cues(b) {
  return b.events.splice(0).map(e => [e.kind, e.actorId, e.x, e.y, e.text]);
}
{
  const b = new Battle(0,7);
  b.gold = 500;
  assert(b.place(5,2,0));
  assert(b.place(1,3,0));
  assert(b.place(4,1,0));
  const unit = b.has(2,0);
  assert(b.promote(unit));
  b.has(3,0).timer = b.has(1,0).timer = 0;
  unit.hp--;
  b.tick();
  assert(b.sell(3,0));
  assert.deepEqual(cues(b), [
    ['place',0,.5,2,''], ['place',6,.5,3,''], ['place',11,.5,1,''],
    ['gain',0,.5,2,'★'], ['gain',6,.5,3,'+16'], ['heal',11,.5,2,'+'], ['gain',6,.5,3,'+17']
  ]);
}
{
  const b = new Battle(0,0);
  assert(b.place(0,1,2));
  b.has(1,2).hp = 1;
  b.spawn(b.plan[0]);
  b.spawn(b.plan[1]);
  b.spawn(b.plan[2]);
  const [attacker, loss, victim] = b.enemies;
  attacker.x = 3;
  attacker.timer = 0;
  loss.x = .036;
  b.damage(victim, victim.hp);
  b.tick();
  assert.deepEqual(cues(b).filter(([kind]) => !['place','wave','hit'].includes(kind)), [
    ['arrival',attacker.id,7.85,1,''], ['arrival',loss.id,7.85,4,''], ['arrival',victim.id,7.85,2,''],
    ['kill',victim.id,7.85,2,'+9'], ['enemyHit',attacker.id,2.5,1,''], ['fall',5,2.5,1,''],
    ['breach',loss.id,.25,4,'']
  ]);
}
// One launch sound per actor, not per target lane or per card type.
{
  const b = new Battle(0,7);
  b.gold = 500;
  for (const col of [0,1]) assert(b.place(7,2,col));
  assert(b.place(0,0,0)); // no target
  for (const row of [1,2,3]) b.spawn({...b.plan[0], row});
  for (let i=0; i<10; i++) b.tick();
  assert.deepEqual(b.shots.map(p => p.row), [1,2,3,1,2,3]);
  assert.deepEqual(cues(b).filter(([kind]) => kind==='shot'), [
    ['shot',3,.5,2,''], ['shot',3,1.5,2,'']
  ]);
}
// first_fight.py at 1×: ordinary placements and power, including Bonk's first book hit.
{
  const b = new Battle(0,0);
  assert(b.place(2,1,5) && b.place(0,4,0) && b.place(1,2,1));
  const buys = [[10.5,17],[12,0],[15,21],[20,8],[23,14],[28,29],[32,16]];
  let contact, cast;
  for (let frame=0; frame<95*60 && !b.result; frame++) {
    if (buys.length && b.time>=buys[0][0] && b.gold>=45) {
      const [,cell] = buys.shift();
      assert(b.place(0,Math.floor(cell/7),cell%7));
    }
    if (!cast && b.time>35.2 && b.charge>=100) {
      assert(b.power());
      cast = b.time;
    }
    b.tick();
    if (!contact && b.events.some(e => e.kind==='hit' && e.book)) contact = b.time;
    b.events.length = 0;
  }
  assert.equal(+contact.toFixed(4),7.5167);
  assert(!buys.length && cast && b.time>=75);
  assert.equal(b.result,'win');
  console.log('Order opening:', {contact:+contact.toFixed(4), power:+cast.toFixed(2),
    seconds:+b.time.toFixed(2), lives:b.lives, kills:b.kills});
}

// test.cjs tries the next row if an enemy is crossing an empty cell;
// campaign.py instead waits until the next shopping beat. Exercise both.
function defend(b, firstEmpty) {
  const rows = new Set([...b.danger(), ...b.enemies.map(e => e.row), 0,1,2,3,4]);
  for (let col=0; col<5; col++) for (const row of rows) {
    if (b.has(row,col) || b.gold<45) continue;
    if (b.place(0,row,col) || firstEmpty) break;
  }
  if (b.enemies.length>=4 && b.charge>=100) b.power();
}
function play(b, firstEmpty=false) {
  let idle = 0, longest = 0, active = 0, finalPeak = 0, lateHits = 0;
  for (let frame=0; frame<160*60 && !b.result; frame++) {
    if (!(frame%24)) defend(b, firstEmpty);
    b.tick();
    if (b.enemies.length) { active++; idle = 0; }
    else if (b.next) longest = Math.max(longest, ++idle);
    if (b.wave===b.waves) finalPeak = Math.max(finalPeak,b.enemies.length);
    if (b.wave>=b.waves-1) lateHits += b.events.filter(e => e.kind==='enemyHit').length;
    b.events.length = 0;
  }
  return {side:b.side, chapter:b.level+1, result:b.result, lives:b.lives,
    seconds:+b.time.toFixed(2), arrivals:b.next, finalPeak, lateHits,
    combat:Math.round(100*active/(60*b.time)), gap:+(longest/60).toFixed(2)};
}
const campaign = rosters.flatMap((_,s) => stages.map((_,l) => play(new Battle(s,l))));
console.table(campaign);
for (const run of campaign) {
  const {chapter, result, seconds, gap} = run;
  assert.equal(result,'win',JSON.stringify(run));
  if (chapter===1) assert(seconds>=75 && seconds<=95, `Opening duration: ${seconds}`);
  if (chapter>=6) assert(seconds>=110 && seconds<=145, `Late duration: ${seconds}`);
  assert(gap<=3, `Empty field for ${gap}s`);
  assert(run.combat>=85, `Too much downtime: ${JSON.stringify(run)}`);
  if (chapter>=6) assert(run.finalPeak>=4 && run.lateHits>0, `No late pressure: ${JSON.stringify(run)}`);
  const retry = play(new Battle(run.side,chapter-1), true);
  assert.equal(retry.result,'win',`First-empty strategy: ${JSON.stringify(retry)}`);
}
// The briefings name one-based lanes. Check the schedule they describe, not
// just the presence of copy; each attack must happen in the advertised wave.
const cast = new Set(rosters.flat().map(c => c[0]));
const tactics = new Set();
for (const [side] of rosters.entries()) for (const [level,stage] of stages.entries()) {
  const b = new Battle(side,level);
  assert.equal(b.formations?.length, stage[3], `Missing orders for ${stage[0]}`);
  assert.equal(new Set(b.formations.map(f => f.name)).size, stage[3]);
  assert.equal(b.plan.filter(p => p.boss).length, 1);
  assert(b.plan.at(-1).boss);
  for (const [i,p] of b.plan.entries()) {
    cast.add(p.id);
    assert(p.row>=0 && p.row<5 && Number.isInteger(p.row));
    if (i) assert(p.t>b.plan[i-1].t && p.t-b.plan[i-1].t<=4);
  }
  for (const [i,{name,hint}] of b.formations.entries()) {
    const group = b.plan.filter(p => p.w===i+1);
    const lanes = [...hint.matchAll(/\d/g)].map(m => Number(m[0])-1);
    assert(name && name.length<=16 && hint && hint.length<=42);
    assert(lanes.length && lanes.every(r => group.some(p => p.row===r)), hint);
    if (!i) assert.deepEqual(lanes,group.slice(0,2).map(p => p.row));
    else if (i===b.waves-1) assert.deepEqual(lanes,[group.at(-1).row]);
    else {
      tactics.add(name);
      switch (name) {
        case 'Pincers':
          assert.deepEqual(lanes,[0,4]);
          assert.deepEqual(group.slice(0,2).map(p => p.row),lanes);
          assert(group[1].t-group[0].t<1.2);
          break;
        case 'Iron File':
          assert(group.filter(p => p.row===lanes[0]).length>=group.length/2);
          break;
        case 'Footrace':
          for (const row of [0,4]) assert(group.some(p => p.row===row && p.type===3));
          break;
        case 'Choir':
          assert.deepEqual([...new Set(group.map(p => p.row))].sort(),[1,2,3]);
          assert(group[2].t-group[0].t<2);
          break;
        case 'Long Reach':
          assert(group.filter(p => p.row===lanes[0] && p.type===5).length>=3);
          break;
        default: assert.fail(`Unverified formation: ${name}`);
      }
    }
  }
}
assert.equal(tactics.size,5);
assert.deepEqual([...cast].sort((a,b) => a-b), [...Array.from({length:40},(_,i) => i),45,46]);
console.log(`${campaign.length} campaigns won with both placement policies; ${cast.size} active IDs; ${tactics.size} middle-wave tactics.`);
