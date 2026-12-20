'use strict';
// Difficulty curve probe. Plays every faction and chapter with player-like
// policies and reports win, lives left, closest call (nearest an invader got to
// the gate, in tiles) and headroom: how much extra enemy health the policy could
// still absorb and win (1.00 = on the edge; below 1 means it already loses).
//   node curve.cjs [difficulty] [--headroom] [--json]
const {Battle, rosters, stages, difficulties} = require('./battle.cjs');

const dps = t => t.role==='income'||t.role==='medic' ? 0 : t.dmg/t.cd*(t.role==='storm'?1:1);
const covers = (t,r) => t.row===r || (t.role==='storm' && Math.abs(t.row-r)===1);

// Attentive human: looks every half second, weighs each lane's threat (health
// over distance) against the firepower already covering it, and answers the
// worst lane with the card that suits it. Buys one collector early, saves the
// power for a crowd or a near breach, and upgrades when the field is calm.
function attentive(b, opts={}) {
  const {cadence=30, upgrade=true, collectors=1} = opts;
  const idx = role => b.deck.findIndex(c => c[2]===role);
  for (let f=0; f<200*60 && !b.result; f++) {
    if (!(f%cadence)) {
      const threat = [0,0,0,0,0], defence = [0,0,0,0,0], near = [9,9,9,9,9], count = [0,0,0,0,0];
      for (const e of b.enemies) { threat[e.row] += e.hp/Math.max(.6,e.x); near[e.row] = Math.min(near[e.row],e.x); count[e.row]++; }
      for (const p of b.plan.slice(b.next)) if (p.t-b.time<4) threat[p.row] += 60/8;
      for (const t of b.towers) for (let r=0; r<5; r++) if (covers(t,r)) defence[r] += dps(t);
      const need = [0,1,2,3,4].map(r => threat[r]/(defence[r]+4)).map((v,r) => [v,r]).sort((a,c) => c[0]-a[0]);
      const income = b.towers.filter(t => t.role==='income').length;
      let acted = false;
      if (income<collectors && idx('income')>=0 && b.time<25 && (!b.enemies.length || need[0][0]<3)) {
        for (const r of [0,4,1,3,2]) if (!b.has(r,0) && b.place(idx('income'),r,0)) { acted = true; break; }
      }
      const [worst,row] = need[0];
      if (!acted && worst>1.2) {
        const adjacent = [row-1,row+1].filter(r => r>=0 && r<5 && threat[r]>0).length;
        const choice = [];
        if (near[row]<2.4 && !b.towers.some(t => t.row===row && t.role==='wall')) choice.push('wall');
        if (adjacent>=1) choice.push('storm');
        if (count[row]>=3) choice.push('pierce','burst');
        if (b.enemies.some(e => e.row===row && e.speed>.5)) choice.push('frost');
        choice.push('pierce','burst','bolt');
        for (const role of choice) {
          const i = idx(role); if (i<0 || b.deck[i][3]>b.gold) continue;
          const cols = role==='wall' ? [Math.max(0,Math.min(4,Math.floor(near[row])-1)),4,3,2,1] : [0,1,2,3,4];
          for (const c of cols) if (b.place(i,row,c)) { acted = true; break; }
          if (acted) break;
        }
        // Can't afford the right tool: take the cheapest shooter instead of waiting when it's close.
        if (!acted && near[row]<3.5) for (let c=0; c<5 && !acted; c++) acted = b.place(0,row,c);
      }
      if (!acted && upgrade && b.level>=1 && worst<1.2) {
        const t = b.towers.filter(t => t.rank!==2 && t.role!=='income' && t.role!=='medic').sort((a,c) => dps(c)-dps(a))[0];
        if (t && b.gold>=t.cost+40) b.promote(t);
      }
      if (b.charge>=100 && (b.enemies.length>=5 || Math.min(...near)<1.2)) b.power();
    }
    b.tick();
  }
  return b;
}
// Casual (lead's probe): cycles through the hand by need on a slow cadence.
function casual(b, cadence=90, promote=false) {
  let k = 0;
  for (let f=0; f<200*60 && !b.result; f++) {
    if (!(f%cadence)) {
      const rows = [...new Set([...b.enemies.map(e => e.row), ...b.danger(), 0,1,2,3,4])];
      const pick = [0,2,0,1,...b.deck.keys()][k%(4+b.deck.length)];
      let ok = false;
      for (const r of rows) { for (let c=0; c<5 && !ok; c++) ok = b.place(pick,r,c); if (ok) break; }
      if (ok) k++;
      else if (promote) { const t = b.towers.find(t => t.rank!==2 && t.role!=='income'); if (t) b.promote(t); }
      if (b.enemies.length>=6 && b.charge>=100) b.power();
    }
    b.tick();
  }
  return b;
}
// The four campaign policies from difficulty.test.cjs, verbatim in behaviour.
function pacing(b, firstEmpty, promote) {
  for (let f=0; f<160*60 && !b.result; f++) {
    if (!(f%24)) {
      const rows = [...new Set([...b.danger(), ...b.enemies.map(e => e.row), 0,1,2,3,4])];
      let bought = false;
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
// Storm stacker: a human who has found the three-lane tower. Shooters until it is
// affordable, then storms on lanes 2 and 4 (covering all five) front to back,
// then upgrades them. Measures how much a faction's storm card carries a run.
function stacker(b) {
  const storm = b.deck.findIndex(c => c[2]==='storm');
  for (let f=0; f<200*60 && !b.result; f++) {
    if (!(f%30)) {
      const close = [0,1,2,3,4].filter(r => b.enemies.some(e => e.row===r && e.x<2.6) && !b.towers.some(t => covers(t,r) && t.role!=='income'));
      let acted = false;
      for (const r of close) { for (let c=0; c<5 && !acted; c++) acted = b.place(0,r,c); if (acted) break; }
      if (!acted && storm>=0) for (let c=0; c<5 && !acted; c++) for (const r of [1,3,2]) if ((acted = b.place(storm,r,c))) break;
      if (!acted && storm<0) for (let c=0; c<5 && !acted; c++) for (const r of [2,1,3,0,4]) if ((acted = b.place(0,r,c))) break;
      if (!acted && b.towers.filter(t => t.role==='storm').length>=4) {
        const t = b.towers.filter(t => t.role==='storm' && t.rank!==2)[0]; if (t) b.promote(t);
      }
      if (b.charge>=100 && b.enemies.length>=4) b.power();
    }
    b.tick();
  }
  return b;
}
// Seeded human: imperfect attention and taste. Reacts after a jittered pause,
// sometimes answers the wrong lane, likes walls up front and big cards, buys a
// collector or two when calm, upgrades now and then, fires power at a crowd.
const rng = seed => () => { seed |= 0; seed = seed+0x6D2B79F5|0; let t = Math.imul(seed^seed>>>15, 1|seed); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const skills = {
  novice:  {think:110, focus:.55, wallLove:.6, big:.5, collectors:1, upgrade:.15, crowd:6},
  regular: {think:75,  focus:.75, wallLove:.45, big:.55, collectors:2, upgrade:.35, crowd:5},
  skilled: {think:45,  focus:.92, wallLove:.3, big:.6, collectors:2, upgrade:.6, crowd:4},
};
function human(b, skill, seed) {
  const k = typeof skill==='string' ? skills[skill] : skill, r = rng(seed*7919+b.side*131+b.level*17+1);
  const idx = role => b.deck.findIndex(c => c[2]===role);
  const attack = b.deck.map((c,i) => [c,i]).filter(([c]) => !['income','medic','wall'].includes(c[2]));
  let next = Math.round(k.think*(.6+.8*r()));
  for (let f=0; f<200*60 && !b.result; f++) {
    if (f>=next) {
      next = f + Math.round(k.think*(.6+.8*r()));
      const threat = [0,0,0,0,0], near = [9,9,9,9,9];
      for (const e of b.enemies) { threat[e.row] += e.hp/Math.max(.6,e.x); near[e.row] = Math.min(near[e.row],e.x); }
      for (const p of b.plan.slice(b.next)) if (p.t-b.time<4) threat[p.row] += 8;
      for (const t of b.towers) for (let row=0; row<5; row++) if (covers(t,row)) threat[row] = Math.max(0, threat[row]-dps(t)*1.5);
      const hot = [0,1,2,3,4].filter(row => threat[row]>0).sort((a,c) => threat[c]-threat[a]);
      const calm = !b.enemies.some(e => e.x<4.5);
      let acted = false;
      if (calm && idx('income')>=0 && b.towers.filter(t => t.role==='income').length<k.collectors && b.time<40)
        for (const row of [0,4,1,3,2]) if ((acted = b.place(idx('income'),row,0))) break;
      if (!acted && hot.length) {
        const row = r()<k.focus ? hot[0] : hot[Math.floor(r()*hot.length)];
        let pick = -1, cols = [0,1,2,3,4];
        if (near[row]<3 && idx('wall')>=0 && r()<k.wallLove && !b.towers.some(t => t.row===row && t.role==='wall')) {
          pick = idx('wall'); const c = Math.max(0, Math.min(5, Math.floor(near[row]-.7))); cols = [c, c-1, c+1, 2, 3].filter(c => c>=0 && c<7);
        } else {
          const ok = attack.filter(([c]) => c[3]<=b.gold);
          const best = attack.reduce((a,x) => x[0][3]>a[0][3] ? x : a);
          if (r()<k.big && best[0][3]>b.gold && near[row]>4) pick = -2; // saving up for the big card
          else if (ok.length) pick = r()<k.big ? ok.reduce((a,x) => x[0][3]>a[0][3] ? x : a)[1] : ok[Math.floor(r()*ok.length)][1];
        }
        if (pick>=0) for (const c of cols) if ((acted = b.place(pick,row,c))) break;
      }
      if (!acted && calm && b.level>=1 && r()<k.upgrade) {
        const t = b.towers.filter(t => t.rank!==2 && t.role!=='income').sort((a,c) => c.cost-a.cost)[0];
        if (t) b.promote(t);
      }
      if (b.charge>=100 && (b.enemies.length>=k.crowd || b.enemies.some(e => e.x<1))) b.power();
    }
    b.tick();
  }
  return b;
}
const policies = {
  pacing: b => pacing(b), firstEmpty: b => pacing(b,true), veteran: b => pacing(b,false,true), storms,
  casual: b => casual(b,90), casualUp: b => casual(b,90,true),
  attentive: b => attentive(b), hurried: b => attentive(b,{cadence:60, upgrade:false}),
  slow: b => attentive(b,{cadence:120}), sluggish: b => attentive(b,{cadence:180, collectors:0}),
  stacker,
};
// Damage dealt per gold spent, by card, for one finished battle (wraps strike).
function ledger(b) {
  const out = {};
  const strike = b.strike.bind(b);
  b.strike = (e,dmg,book,shooter) => { const before = Math.max(0,e.hp); strike(e,dmg,book,shooter); const id = shooter ?? book?.id; if (id!==undefined) out[id] = (out[id]||0) + before-Math.max(0,e.hp); };
  const place = b.place.bind(b), promote = b.promote.bind(b), spent = {};
  b.place = (s,r,c) => { const ok = place(s,r,c); if (ok) { const t = b.has(r,c); spent[t.id] = (spent[t.id]||0)+t.cost; } return ok; };
  b.promote = t => { const ok = promote(t); if (ok) spent[t.id] = (spent[t.id]||0)+t.cost; return ok; };
  return {damage:out, spent};
}
// Closest call is tracked by wrapping tick.
// `tune` optionally replaces the chapter's {hp, hit, speed} to try candidate values.
function run(policy, side, level, difficulty, hpScale=1, tune=null) {
  const b = new Battle(side, level, difficulty);
  if (tune) Object.assign(b.tuning, tune);
  b.tuning.hp *= hpScale;
  let closest = 9;
  const tick = b.tick.bind(b);
  b.tick = () => { tick(); for (const e of b.enemies) if (e.hp>0) closest = Math.min(closest, e.x); };
  policies[policy](b);
  return {result:b.result, lives:b.result==='win'?b.lives:0, closest:+Math.max(0,closest).toFixed(2), b};
}
// Largest extra health multiplier the policy still wins at (binary search, 0.5..3).
function headroom(policy, side, level, difficulty, tune=null) {
  const win = m => run(policy,side,level,difficulty,m,tune).result==='win';
  if (!win(1)) {
    let lo=.3, hi=1; for (let i=0; i<7; i++) { const m=(lo+hi)/2; if (win(m)) lo=m; else hi=m; }
    return +lo.toFixed(2);
  }
  let lo=1, hi=3; if (win(hi)) return 3;
  for (let i=0; i<7; i++) { const m=(lo+hi)/2; if (win(m)) lo=m; else hi=m; }
  return +lo.toFixed(2);
}
// Human population: win rate and mean lives per chapter for one skill over seeds.
function humans(skill, side, level, difficulty, seeds=24, tune=null) {
  let wins = 0, lives = 0, stars = 0;
  for (let s=0; s<seeds; s++) {
    const b = new Battle(side, level, difficulty);
    if (tune) Object.assign(b.tuning, tune);
    human(b, skill, s);
    if (b.result==='win') { wins++; lives += b.lives; if (b.lives===3) stars++; }
  }
  return {win:wins/seeds, lives:lives/seeds, three:stars/seeds};
}
module.exports = {policies, run, headroom, attentive, casual, ledger, human, humans, skills};
if (require.main===module) {
  const args = process.argv.slice(2);
  const diff = args.find(a => !a.startsWith('--')) || 'normal';
  const deep = args.includes('--headroom');
  const names = (args.find(a => a.startsWith('--policies='))||'').slice(11).split(',').filter(Boolean);
  const use = names.length ? names : Object.keys(policies);
  const out = [];
  for (const policy of use) for (const side of [0,1,2]) for (const level of stages.keys()) {
    const r = run(policy,side,level,diff);
    out.push({policy, side, ch:level+1, lives:r.lives, closest:r.closest, ...(deep ? {head:headroom(policy,side,level,diff)} : {})});
  }
  if (args.includes('--json')) { console.log(JSON.stringify(out)); return; }
  // Compact grid: one row per policy×side, one column per chapter: lives[/headroom].
  const rows = [];
  for (const policy of use) for (const side of [0,1,2]) {
    const row = {policy, side:['Order','Grove','Free'][side]};
    for (const r of out.filter(o => o.policy===policy && o.side===side)) row['ch'+r.ch] = r.lives + (deep ? '/'+r.head.toFixed(2) : ' '+r.closest.toFixed(1));
    rows.push(row);
  }
  console.log(`difficulty=${diff}  cell = lives ${deep?'/ hp headroom':'closest-call(tiles)'}`);
  console.table(rows);
  if (deep) {
    const avg = stages.map((_,l) => { const v = out.filter(o => o.ch===l+1); return +(v.reduce((a,o) => a+o.head,0)/v.length).toFixed(2); });
    const lives = stages.map((_,l) => out.filter(o => o.ch===l+1).reduce((a,o) => a+o.lives,0));
    console.log('mean headroom per chapter', avg.join('  '));
    console.log('lives per chapter (of', 3*use.length*3+')', lives.join('  '));
  }
}
