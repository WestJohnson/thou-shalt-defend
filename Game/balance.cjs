'use strict';
const assert = require('node:assert/strict');
const {Battle, rosters, stages} = require('./battle.cjs');

// Buy shooters in fixed column/row order once per second. No reactions to
// spawns, abilities, selling or promotions. Also try spending the full budget.
function staticBuild(side, level, rows, producerColumn, firstColumn, bulk) {
  const game = new Battle(side, level);
  for (const row of rows) assert(game.place(1, row, producerColumn));
  for (let frame=0; frame<60*160 && !game.result; frame++) {
    if (frame%60===0) {
      buy: for (let col=firstColumn; col<7 && game.gold>=game.deck[0][3]; col++) {
        for (let row=0; row<5; row++) {
          if (game.place(0,row,col) && !bulk) break buy;
        }
      }
    }
    game.tick();
  }
  assert(game.result, 'Battle stalled');
  return game.lives;
}
function run(layout) {
  const seals = rosters.map((_,s)=>stages.map((_,l)=>staticBuild(s,l,...layout)));
  const perfect = seals.flat().filter(v=>v===3).length;
  const wins = seals.flat().filter(v=>v>0).length;
  return {layout, perfect, wins, seals};
}
const results=[];
for(let a=0; a<3; a++) for(let b=a+1; b<4; b++) for(let c=b+1; c<5; c++) {
  for(const bulk of [false,true]) for(const first of [0,1]) {
    results.push(run([[a,b,c],0,first,bulk]));
  }
}
results.sort((a,b)=>b.perfect-a.perfect || b.wins-a.wins);
for(const bulk of [false,true]) console.log('Best fixed opening',JSON.stringify(results.find(r=>r.layout[3]===bulk)));
console.log('Fixed openings:', results.length, 'full three-star sweeps:', results.filter(r=>r.perfect===rosters.length*stages.length).length);
assert(results.every(r=>r.seals.every(row=>row.slice(-3).some(v=>v<3))), 'A static build still perfects every late battle for a faction');
