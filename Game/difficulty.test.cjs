'use strict';
const assert = require('node:assert/strict');
const {Battle, rosters, stages, difficulties} = require('./battle.cjs');

// Easy is the original simulation and the two-argument default.
assert.deepEqual(Object.keys(difficulties), ['easy','normal','hard']);
for (const bad of ['Normal','HARD','medium',null,0]) assert.throws(() => new Battle(0,0,bad), RangeError);
const trace = b => {
  const log = [];
  for (let f=0; f<160*60 && !b.result; f++) {
    if (!(f%24)) for (let c=0; c<5; c++) for (const r of [0,1,2,3,4]) if (b.place(0,r,c)) break;
    if (b.enemies.length>=4) b.power();
    b.tick();
    if (!(f%60)) log.push(b.gold, b.lives, b.kills, b.enemies.map(e => e.hp.toFixed(6)+e.x.toFixed(6)).join());
  }
  return [b.result, b.lives, b.kills, b.time, log.join('|')];
};
for (const side of [0,1,2]) for (const level of [0,3,7]) {
  const legacy = new Battle(side,level);
  assert.equal(legacy.difficulty, 'easy');
  assert.deepEqual(trace(new Battle(side,level,'easy')), trace(legacy));
}
// Easy must also match the original release, not just the two-argument default.
// Rosters are shared by every difficulty; the only change since release is the
// Angel price (165 -> 185, which also raises its upgrade), so Easy play that buys
// Angel is deliberately more expensive. Everything else is pinned: the roster with
// the release Angel price restored, and the trace digest of all 24 Easy battles
// (enemy schedule, health, blows, speed, economy), taken from the release battle.cjs.
const digest = x => require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,16);
const angel = rosters[0].find(c => c[1]==='Angel');
assert.equal(angel[3], 185);
assert.equal(digest(rosters.map((deck,s) => deck.map(c => c===angel ? [...c.slice(0,3),165,...c.slice(4)] : c))), 'b1f4da0c4569fb1e', 'rosters changed beyond Angel');
assert.equal(digest(rosters.flatMap((_,s) => stages.map((_,l) => trace(new Battle(s,l,'easy'))))), '7ec1d581f1739518', 'Easy drifted from the release');

// Each step up raises enemy health, blows and pace without touching the schedule.
for (const side of [0,1,2]) for (const level of stages.keys()) {
  const [easy, normal, hard] = ['easy','normal','hard'].map(d => new Battle(side,level,d));
  assert.equal(normal.difficulty, 'normal'); assert.equal(hard.difficulty, 'hard');
  assert.deepEqual(normal.plan, easy.plan); assert.deepEqual(hard.plan, easy.plan);
  for (const b of [easy,normal,hard]) b.spawn(b.plan.at(-1));
  const [e,n,h] = [easy,normal,hard].map(b => b.enemies[0]);
  assert(e.hp <= n.hp && n.hp <= h.hp && e.hp < h.hp, `health ${side}:${level}`);
  assert(e.speed <= n.speed && n.speed <= h.speed && e.speed < h.speed);
  assert(easy.tuning.hit < normal.tuning.hit && normal.tuning.hit < hard.tuning.hit);
}

// Policies: pacing.cjs / campaign.py shopping (the UI campaign check), its
// first-empty variant, the same with promotions, and a deck that saves for storms.
function pacing(b, firstEmpty, promote) {
  for (let f=0; f<160*60 && !b.result; f++) {
    if (!(f%24)) {
      const rows = [...new Set([...b.danger(), ...b.enemies.map(e => e.row), 0,1,2,3,4])];
      let bought = false;
      // The veteran buys one shooter per beat and spends the rest on promotions.
      for (let col=0; col<5 && !(promote && bought); col++) for (const row of rows) {
        if (b.has(row,col) || b.gold<45) continue;
        if (b.place(0,row,col)) { bought = true; break; }
        if (firstEmpty) break;
      }
      if (promote && !bought) for (const r of rows) {
        const t = b.towers.filter(t => t.row===r && t.rank!==2).sort((a,c) => c.col-a.col)[0];
        if (t && b.promote(t)) break;
      }
      if (b.enemies.length>=4 && b.charge>=100) b.power();
    }
    b.tick();
  }
  return b;
}
function storms(b) {
  const idx = role => b.deck.findIndex(c => c[2]===role);
  for (let f=0; f<160*60 && !b.result; f++) {
    if (!(f%24)) {
      const danger = b.danger();
      const rows = [...new Set([...danger, ...b.enemies.map(e => e.row), 0,1,2,3,4])];
      const armed = r => b.towers.filter(t => t.row===r && t.role!=='income').length;
      let bought = false;
      for (const r of rows.filter(r => b.enemies.some(e => e.row===r && e.x<3.2) || (!armed(r) && danger.includes(r)))) {
        if (armed(r)>=2 && !b.enemies.some(e => e.row===r && e.x<2)) continue;
        for (let c=0; c<5 && !bought; c++) bought = b.place(0,r,c);
        if (bought) break;
      }
      if (!bought) {
        const best = ['storm','pierce','burst','bolt'].map(idx).find(i => i>=0);
        const pick = b.gold>=b.deck[best][3] ? best : (b.deck.length<5 || !b.towers.length ? 0 : -1);
        if (pick>=0) for (const r of rows) { for (let c=0; c<5 && !bought; c++) bought = b.place(pick,r,c); if (bought) break; }
      }
      if (!bought && b.towers.length>=25) for (const r of rows) {
        const t = b.towers.filter(t => t.row===r && t.rank!==2).sort((a,c) => c.dmg-a.dmg)[0];
        if (t && b.promote(t)) break;
      }
      if (b.enemies.length>=4 && b.charge>=100) b.power();
    }
    b.tick();
  }
  return b;
}
const policies = {pacing:b => pacing(b), firstEmpty:b => pacing(b,true), veteran:b => pacing(b,false,true), storms};
const summary = {};
for (const d of Object.keys(difficulties)) {
  summary[d] = {};
  for (const [name, play] of Object.entries(policies)) {
    summary[d][name] = rosters.flatMap((_,s) => stages.map((_,l) => {
      const b = play(new Battle(s,l,d));
      assert(b.result, `stalled ${d} ${name} ${s}:${l}`);
      return b.result==='win' ? b.lives : 0;
    }));
  }
}
const wins = a => a.filter(Boolean).length, stars = a => a.filter(v => v===3).length;
const table = Object.entries(summary).flatMap(([d,p]) => Object.entries(p).map(([policy,v]) =>
  ({difficulty:d, policy, wins:wins(v), threeStar:stars(v), lives:v.reduce((a,b) => a+b,0)})));
console.table(table);
// Normal stays clear for the standard campaign policy that campaign.py drives through the UI.
for (const name of ['pacing','firstEmpty','veteran','storms']) assert.equal(wins(summary.normal[name]), 24, `normal ${name}`);
// Hard: every faction and chapter remains winnable by at least one policy.
for (let i=0; i<24; i++) assert(Object.values(summary.hard).some(v => v[i]>0), `hard unwinnable ${Math.floor(i/8)}:${i%8+1}`);
// Tougher at each step: fewer lives for the strongest policies, far fewer wins for simple ones on Hard.
const total = d => Object.values(summary[d]).flat().reduce((a,b) => a+b,0);
assert(total('easy') > total('normal') && total('normal') > total('hard'));
assert(stars(summary.normal.storms) < stars(summary.easy.storms));
assert(wins(summary.hard.pacing) <= 12 && wins(summary.hard.veteran) < 24);

// Normal curve (check early levels and the late siege spike).
const {human, casual} = require('./curve.cjs');
const at = (policy, level) => rosters.map((_,s) => summary.normal[policy][s*8+level]);
// The opening stays very winnable: the simple shopping policy keeps all three lives
// with every faction, but the card-cycling casual player (4 tempos x 3 factions)
// no longer gets a free three stars; Easy still gives all 12.
for (const p of ['pacing','firstEmpty']) assert.deepEqual(at(p,0), [3,3,3], `normal chapter 1 ${p}`);
const opening = d => [45,60,90,120].flatMap(c => rosters.map((_,s) => casual(new Battle(s,0,d),c))).filter(b => b.result==='win' && b.lives===3).length;
assert.equal(opening('easy'), 12);
assert(opening('normal') <= 6, `normal chapter 1 is a free three stars: ${opening('normal')}/12`);
// The Quiet Siege no longer out-hurts Trial by Fire for the reference policies.
for (const p of Object.keys(policies)) for (const s of rosters.keys())
  assert(summary.normal[p][s*8+5] >= summary.normal[p][s*8+6], `normal chapter 6 harder than 7: ${p} ${s}`);
// Seeded human players (novice/regular/skilled x 3 factions x 12 seeds): the share
// of lost battles never falls from one chapter to the next and peaks at chapter 8.
const loss = stages.map((_,l) => {
  let lost = 0, n = 0;
  for (const skill of ['novice','regular','skilled']) for (const s of rosters.keys()) for (let seed=0; seed<12; seed++) {
    lost += human(new Battle(s,l,'normal'), skill, seed).result!=='win'; n++;
  }
  return lost/n;
});
console.log('normal human loss rate by chapter', loss.map(v => v.toFixed(3)).join(' '));
for (let l=1; l<loss.length; l++) assert(loss[l] >= loss[l-1], `normal chapter ${l+1} easier than ${l}`);
assert(loss.at(-1) >= 2*Math.max(...loss.slice(0,-1)), 'chapter 8 is the hardest');
console.log('Difficulty: easy matches the release; normal 24/24 for every policy with a rising curve; hard winnable in all 24 by some policy.');
