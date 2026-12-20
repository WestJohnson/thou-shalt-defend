// The illustrated campaign book. Previewing a locked unit never changes the active side or deck.
const cloth=['#92333c','#10635a','#254d7e'];
const sumStars=s=>progress.stars[s].reduce((a,n)=>a+n,0);
const cleared=s=>progress.stars[s].filter(Boolean).length;
const accessible=s=>s!==2||openCities();
const rankText=s=>`${cleared(s)} / ${stages.length} chapters · ${sumStars(s)} ★`;
const nextSide=()=>[progress.lastSide,0,1,2].find(s=>s!=null&&accessible(s)&&cleared(s));
const guideButton=()=>btn('guide',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/></svg>Field guide`,'library');
const approaches=['Hold the line. Smite every lane.','Slow the rush. Trap the survivors.','Build siege engines. Push them back.'];
const lessons={
 bolt:'Fire down one lane. Place near the left gate with a blocker in front.',
 income:'Place behind cover. Only the oldest surviving collector earns the full amount.',
 wall:'Hold invaders where your shooters can reach them. Promote to restore health.',
 frost:'Slow fast invaders on hit. Place behind a blocker to buy more time.',
 medic:'Heal damaged neighbors, including diagonals. Keep one tile from the front.',
 burst:'Aim at the busiest lane. Nearby targets in adjacent lanes take splash damage.',
 pierce:'Pierce every invader in one lane. Especially useful against Iron File.',
 storm:'Cover this lane and both neighbors. Deploy in a middle lane for all three.'
};
let guideSide=0,leaf=0,returnPage='title',returnAction='guide',sampleStart=0,recap=null;
function openGuide(index=0,origin='guide'){
 returnPage=phase;returnAction=origin;guideSide=phase==='title'?(nextSide()??0):side;leaf=index;
 return guide();
}
async function closeGuide(){
 const at=returnPage,action=returnAction;
 await (at==='win'?showResult():at==='map'?map():title());
 screenEl.querySelector(`[data-do="${action}"]`)?.focus({preventScroll:true});
}
function availability(s,i){
 if(!accessible(s))return 'Finish The Order or The Grove to play';
 if(i<3)return 'Starting defender';
 const need=i-2;
 if(firstOpen(s)<need)return `Clear chapter ${need} · ${stages[need-1][0]}`;
 return `Available from chapter ${need+1}`;
}
function specimen(){
 const s=guideSide,[id,,role,cost,hp,power,period]=rosters[s][leaf];
 const flight=role==='wall'?null:Flights.art[id];
 const effect=role==='income'?`First +${collectorPay.lead} ${currency[s]}, extras +${collectorPay.extra}`:`${power} ${role==='medic'?'healing':'damage'}`;
 const attack=flight?flight[0]:{wall:'Melee',medic:'Healing',income:'Collection'}[role];
 sampleStart=ambient;
 return `<div class="showcase">${mount(id,flight?'exhibit':'exhibit centered')}<b>${attack}</b></div>
 <div class="entry"><small>${availability(s,leaf)}</small><h2>${names[id]}</h2>
 <strong>${cost} ${currency[s]} &nbsp; · &nbsp; ${hp} HP</strong><p>${effect} every ${period}s</p>
 <p>${lessons[role]}</p></div>`;
}
function turnLeaf(index){
 // Every unit in this volume is already live in the strip. Retain the eight
 // original instances and replace only the featured mount, without a loader.
 leaf=index;screenEl.querySelector('.spread').innerHTML=specimen();
 screenEl.querySelectorAll('.leaf').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===leaf)));
 measure();render();
}
async function guide(focus){
 const s=guideSide,deck=rosters[s];
 const tabs=banners.map((name,j)=>btn('volume:'+j,name,'volume',`aria-pressed="${s===j}" style="--cloth:${cloth[j]}"`)).join('');
 const leaves=deck.map(([actor,short],i)=>{
  const held=!accessible(s)||i>firstOpen(s)+2;
  return btn('leaf:'+i,`${mount(actor,'stamp')}<span>${short}</span>${held?'<i aria-hidden="true"></i>':''}`,'leaf',`aria-pressed="${leaf===i}" aria-label="${names[actor]}, ${availability(s,i)}"`);
 }).join('');
 await setScreen('guide',`<div class="wash"></div><div class="top">${icon('closeGuide','back','Back')}<h2>Field guide</h2><div class="row">${tabs}</div></div>
 <div class="spread" aria-live="polite" style="--cloth:${cloth[s]}">${specimen()}</div><div class="leaves">${leaves}</div>`,true);
 if(focus)screenEl.querySelector(`[data-do="${focus}"]`)?.focus({preventScroll:true});
}
// Preview at a slower pace than combat, aligned to the Attack clip's release.
function exhibit(pin,clock){
 const {el,id,x,y,w,h}=pin,role=rosters[guideSide][leaf][2];
 const projectile=role!=='wall'&&Flights.art[id];
 const beat=reduced?-1:(clock-sampleStart)%2.45,progress=(beat-.32)/1.14;
 const action=beat>=0&&beat<1?beat:-1;
 Theatre.put(el,id,x,y,h,w,{clock,angle:.56,pitch:.13,kind:'menu',centerInFrame:true,action});
 if(!projectile)return;
 const t=reduced?.62:progress,size=book.clientHeight*.235;
 const start=x+w*.34,end=x+book.clientWidth*.167,mid=y-h*.51;
 if(t>=0&&t<=1)Flights.draw(id,start+(end-start)*t,mid,size,t*4,t);
 else if(t>1&&t<1.28){ctx.save();ctx.globalAlpha=1-(t-1)/.28;Flights.hit(id,end,mid,size,(t-1)/.28);ctx.restore()}
}
function previewPrize(){
 const prize=rosters[side][level+3],won=progress.stars[side][level]>0;
 if(won)return `<strong>Best: ${progress.stars[side][level]} / 3 stars · Replay</strong>`;
 if(prize){
  const text=`Win to recruit ${names[prize[0]]}`;
  return btn('preview',`${text}<span aria-hidden="true">›</span>`,'preview',`aria-label="${text}. Preview defender"`);
 }
 if(level<stages.length-1)return `<strong>Opens ${stages[level+1][0]}</strong>`;
 return `<strong>${openCities()?`Finish ${banners[side]}`:'Opens Free Cities'}</strong>`;
}
function chapterPage(){
 game=null;const [name,line,night,waves]=stages[level],battle=new Battle(side,level,difficulty);
 const hand=battle.deck.map(([id,short],i)=>btn('unit:'+i,`${mount(id,'stamp')}<span>${short}</span>`,'leaf',`aria-label="Inspect ${names[id]}"`)).join('');
 return setScreen('map',`<div class="wash"></div><div class="top withModes">${icon('factions','back','Change side')}<h2>${banners[side]} <span>· ${sumStars(side)} / ${stages.length*3} ★</span></h2>${difficultyBar()}${icon('help','help','How to play')}</div>
 <div class="episodes">${chapterTrail(progress.stars[side])}</div>
 ${mount(sitesFor(battle)[0][0],'site')}<div class="brief"><small>${night?'Night · Slower income':'Daylight'} &nbsp; / &nbsp; ${waves} waves &nbsp; / &nbsp; ${battle.formations[1].name}</small>
 <h2>${name}</h2><p>${line}</p>${previewPrize()}</div>
 <div class="muster"><div class="hand" aria-label="Available defenders">${hand}</div>${guideButton()}${btn('ready','To battle','primary')}</div>`,night);
}
// Save the outcome the moment the battle is decided. Victory.begin() then plays the
// closing beat (and its sounds) on the live field before it opens showResult().
function finishBattle(){
 const won=game.result==='win',final=level===stages.length-1;
 // Merge other tabs before measuring the reward delta. Reopening the guide
 // redraws this receipt, never another victory or another save.
 const stored=won?mergeStars():null;
 const prior=progress.stars[side][level],locked=!openCities();
 if(won){progress.stars[side][level]=Math.max(game.lives,prior);progress.lastSide=side;save(false,stored)}
 // Only the first clear of the chapter before upgrades open teaches them, on any side.
 const lesson=won&&!prior&&level===upgradeLevel-1;
 recap={won,final,prior,opened:won&&locked&&openCities(),lives:game.lives,kills:game.kills,formation:game.formations[Math.max(0,game.wave-1)],lesson,fresh:true};
 return recap;
}
// Tap once for the cost, again for ★ 2. Etched marks only; the defenders stay live in battle.
function upgradeLesson(){
 const role=rosters[side][0][2];
 return `<div class="lesson" style="--step:3"><span class="sketch" aria-hidden="true">${Ledger.mark('aim')}<i>×2</i><span class="ranked">${Ledger.mark(role)}<b>★2</b></span></span>
 <p><small>Upgrades unlocked</small>Tap a placed tower: the upgrade costs its price. Tap again for <b>★ 2</b> and full heal.</p></div>`;
}
function showResult(){
 const {won,final,prior,opened,lives,kills,formation,lesson}=recap;
 // Stagger the page only when it first opens after a battle. The guide round-trip redraws it plainly.
 const fresh=recap.fresh;recap.fresh=false;
 const best=progress.stars[side][level],reward=rosters[side][level+3];
 const name=stages[level][0],next=stages[level+1]?.[0];
 const first=won&&!prior,upgrade=prior&&lives>prior,flourish=fresh&&(first||upgrade);
 const endings=['The Order declares the dry well a holy relic. Admission costs one coin.','The Grove plants an oak in the well. Its roots find water next door.','The engineers install a pump. Both sides claim a miracle.'];
 const headline=won?final?'Campaign complete':'Gate defended':'Gate breached';
 let id=crest[side],label,heading,body;
 if(!won){label='Try this next time';heading=formation.name;body=formation.hint+' Tap Orders to scout the next wave.'}
 else if(opened){id=crest[2];label='New campaign';heading=banners[2];body='Now playable. Choose Free Cities to command siege engines and cast Peer review.'}
 else if(prior){label=upgrade?'New personal best':'Replay complete';heading=upgrade?`${prior} → ${best} stars`:`Best: ${best} / 3 stars`;body=final?endings[side]:reward?`${names[reward[0]]} already recruited.`:'All eight defenders are already available.'}
 else if(reward){
  id=reward[0];label='New defender';heading=names[id];
  body=`${roles[reward[2]]} · ${reward[3]} ${currency[side]}<br>In your hand from chapter ${level+2}.`;
 }else if(!final){id=sitesFor(new Battle(side,level+1,game.difficulty))[0][0];label='New chapter';heading=next;body=`${stages[level+1][3]} waves · ${stages[level+1][2]?'Night · Slower income':'Daylight'}<br>All eight defenders available.`}
 else{label=progress.stars.every(r=>r.every(Boolean))?'All campaigns complete':'Oath fulfilled';heading=rankText(side);body=endings[side]}
 const stars=won?`<div class="trophy" aria-label="${lives} of 3 stars">${[1,2,3].map(i=>`<i aria-hidden="true">${i<=lives?'★':'☆'}</i>`).join('')}</div>`:'';
 const onward=won&&!final&&(reward||prior)?`${first?'Chapter unlocked':'Next'} · ${level+2}. ${next}`:opened?endings[side]:won&&!final?stages[level+1][1]:'';
 const primary=!won?btn('ready','Try again','primary'):!final?btn('advance','Next chapter','primary'):opened?btn('side:2','Play Free Cities','primary'):btn('factions','Campaigns','primary');
 const secondary=won?btn('ready','Replay'):'',choose=opened?btn('factions','Campaigns'):btn('map','Chapters');
 // --step orders the reveal: headline, stars, prize, lesson or next step, buttons (folio.css).
 const at=n=>`style="--step:${n}"`,mood=`${fresh?'fresh':''} ${flourish?'flourish':''}`;
 const shown=setScreen(won?'win':'lose',`<div class="wash"></div><section class="receipt ${mood}" style="--cloth:${cloth[opened?2:side]}">
 <div class="awardArt">${flourish?'<div class="rays" aria-hidden="true"></div>':''}<div class="halo"></div>${mount(id,'prize')}${first&&reward?btn('inspect','View defender'):''}</div>
 <div class="verdict ${lesson?'taught':''}"><small ${at(0)}>${banners[side]} · ${num(level+1)} · ${name} · ${modeName(game.difficulty)}</small><h2 ${at(0)}>${headline}</h2>
 <div class="tally" ${at(1)}>${stars}<span>${kills} repelled${won?' · '+lives+' / 3 lives':''}</span></div>
 <div class="prizeText" ${at(2)}><small>${label}</small><h3>${heading}</h3><p>${body}</p></div>
 ${lesson?upgradeLesson():''}${onward?`<strong ${at(3)}>${onward}</strong>`:''}${won&&!saveOK?'<b role="alert">Storage unavailable. Progress lasts this session.</b>':''}
 <div class="row" ${at(4)}>${choose}${secondary}${primary}</div></div></section>`,!won||final);
 // Start the reveal once the page and its live prize have loaded (.go in victory.css).
 // A first clear or a new best rings once as the prize line lands. Replays stay quiet.
 return shown.then(()=>{
  const page=revision;screenEl.querySelector('.receipt')?.classList.add('go');
  if(flourish)setTimeout(()=>{if(page===revision&&phase==='win')chime([784,988,1175,1568],.032)},reduced?0:300);
 });
}
