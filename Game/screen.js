'use strict';
const $=id=>document.getElementById(id), book=$('book'), screenEl=$('screen'), modal=$('modal');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

const key='tsd.holywell.1';let saveOK=true;
// Difficulty is a preference, not another campaign. Keep all earned stars.
const difficultyKey=key+'.difficulty',modes=['easy','normal','hard'];
const modeName=m=>m[0].toUpperCase()+m.slice(1);
let difficulty='normal';
try{const saved=localStorage.getItem(difficultyKey);if(modes.includes(saved))difficulty=saved}catch{saveOK=false}
function difficultyBar(){
 return `<div class="difficulty" role="group" aria-label="Difficulty"><span>Difficulty</span>${modes.map(m=>btn('difficulty:'+m,modeName(m),'mode',`aria-pressed="${difficulty===m}"`)).join('')}</div>`;
}
function chooseDifficulty(mode){
 if(!['factions','map'].includes(phase)||!modes.includes(mode))return;
 difficulty=mode;
 for(const button of screenEl.querySelectorAll('.mode'))button.setAttribute('aria-pressed',button.dataset.do==='difficulty:'+mode);
 try{localStorage.setItem(difficultyKey,mode)}catch{toast('Difficulty lasts this session')}
}
function decodeSave(text){
 let data;
 try{data=JSON.parse(text)}catch{data=null}
 const stars=banners.map((_,s)=>stages.map((_,i)=>{
  const n=data?.stars?.[s]?.[i];
  return [1,2,3].includes(n)?n:0;
 }));
 return {stars,mute:data?.mute===true,lastSide:[0,1,2].includes(data?.lastSide)?data.lastSide:null};
}
let progress;
try{progress=decodeSave(localStorage.getItem(key))}
catch{progress=decodeSave(null);saveOK=false}
function mergeStars(){
 try{
  const saved=decodeSave(localStorage.getItem(key));
  progress.stars=progress.stars.map((row,s)=>row.map((n,i)=>Math.max(n,saved.stars[s][i])));
  return saved;
 }catch{saveOK=false;return null}
}
function save(soundChanged=false,stored=mergeStars()){
 try{
  // A victory in another tab may be newer than this window's copy.

  if(soundChanged&&stored?.lastSide!=null)progress.lastSide=stored.lastSide;
  const mute=soundChanged||!stored||!saveOK?progress.mute:stored.mute;
  localStorage.setItem(key,JSON.stringify({stars:progress.stars,mute,lastSide:progress.lastSide}));
  saveOK=true;
 }catch{
  saveOK=false;
  toast('Storage unavailable • progress lasts this session');
 }
}
let pending=null,upgradeTimer;
let phase='title',side=0,level=0,game=null,slot=0,speed=1,ctx,fx=[],ambient=0,acc=0,last=0,timer,selTimer=0;
const num=n=>String(n).padStart(2,'0');
const openCities=()=>progress.stars.slice(0,2).some(row=>stages.every((_,i)=>[1,2,3].includes(row[i])));
const crest=[4,21,37],tint=['#ffe989','#70ffd0','#94dfff'];
const powersText=['Deal 105 damage to every invader.','Deal 66 damage and snare all invaders.','Deal 77 damage and push invaders back.'];
const icons={back:'M20 12H4m7-7-7 7 7 7',pause:'M8 5v14M16 5v14',close:'M5 5l14 14M19 5 5 19',sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 4q7 8 0 16',mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',help:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M9 9q0-3 3-3t3 3q0 2-3 3v1m0 3v.5'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const btn=(action,text,cls='',more='')=>`<button data-do="${action}" class="${cls}" ${cls==='primary'?'aria-label="'+text+'"':''} ${more}>${text}</button>`;
const icon=(action,k,title)=>btn(action,svg(k),'icon',`aria-label="${title}" title="${title}"`);
const soundButton=()=>icon('sound',progress.mute?'mute':'sound',progress.mute?'Turn sound on':'Mute');
const levelsButton=(label='')=>btn('levels',Ledger.mark('sliders')+label,label?'':'icon','aria-haspopup="dialog" aria-label="Sound settings" title="Sound settings"');
let busy=true,closeView=false,revision=0,activeSites=[],pins=[];
const mount=(id,cls='')=>`<span class="mount ${cls}" data-model="${id}" aria-hidden="true"></span>`;
function resize(){
 let w=innerWidth,h=innerHeight;
 const rotate=h>w&&(w<650||matchMedia('(pointer:coarse)').matches);
 if(rotate)[w,h]=[h,w];
 const field=screenEl.classList.contains('ready');
 w=Math.min(w,h*2.32);h=Math.min(h,w/1.55+(field?Math.min(68,Math.max(44,w*.052)):0));
 // Center with layout offsets. WKWebView can count a parent translation twice
 // when forming the accessible bounds of controls with positioned children.
 book.style.width=w+'px';book.style.height=h+'px';
 book.style.left=(innerWidth-w)/2+'px';book.style.top=(innerHeight-h)/2+'px';
 book.style.transform=rotate?'rotate(90deg)':'none';
 book.style.setProperty('--gutter',w/h>2.02&&w<1100?'max(5.5cqw,env(safe-area-inset-left),env(safe-area-inset-right))':'max(1.5cqw,env(safe-area-inset-left),env(safe-area-inset-right))');
 book.classList.toggle('inBattle',field);
 const d=Math.min(2.5,Math.max(1.5,devicePixelRatio),2200/w),canvas=$('play');
 const cw=Math.round(w*d),ch=Math.round(screenEl.clientHeight*d);
 if(canvas.width!==cw)canvas.width=cw;
 if(canvas.height!==ch)canvas.height=ch;
 if(!busy){measure();render()}
}
function measure(){
 pins=Array.from(screenEl.querySelectorAll('[data-model]'),el=>{
  let x=0,y=0;for(let n=el;n&&n!==book;n=n.offsetParent){x+=n.offsetLeft+n.clientLeft;y+=n.offsetTop+n.clientTop}
  return {el,id:+el.dataset.model,x:x+el.clientWidth*.5,y:y+el.clientHeight,h:el.clientHeight,w:el.clientWidth}
 });
}
window.addEventListener('resize',resize);resize();
let sound,mix;
function unlock(){
 if(progress.mute)return;
 try{
  if(!sound){sound=new (window.AudioContext||window.webkitAudioContext)();mix=createMix(sound);Levels.apply();if(game)mix.prepare(game)}
  if(sound.state!=='running')sound.resume().catch(()=>{});
 }catch(e){console.warn('Audio unavailable',e.message)}
}
function tone(f,seconds=.14,volume=.038,type='sine',when=0,end=f){if(progress.mute||!mix||sound.state!=='running')return;const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+seconds);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+seconds);o.connect(g);g.connect(mix.effects);o.start(t);o.stop(t+seconds+.015)}
function chime(notes,volume=.05){notes.forEach((n,i)=>tone(n,.6,volume,'triangle',i*.118))}
function toast(text,dur=1450){clearTimeout(timer);$('notification').textContent=text;$('notification').className=text?'show':'';if(text)timer=setTimeout(()=>toast(''),dur)}
function fatal(err){busy=true;screenEl.inert=true;console.error(err);$('loading').hidden=false;$('loading').textContent='Could not open live 3D. '+err.message+' • Reopen with WebGL 2 enabled.'}
async function setScreen(p,html,night=false){
 mix?.stop();
 const token=++revision;busy=true;phase=p;closeView=false;toast('');clearTimeout(upgradeTimer);pending=null;
 modal.hidden=true;modal.replaceChildren();screenEl.inert=true;screenEl.className=p;screenEl.innerHTML=html;document.body.dataset.screen=p;
 resize();
 // A result keeps the finished battle for stats, but no longer draws a board.
 const field=p==='ready',terrain=raw[(field?'field':'sky')+Number(night)];
 $('sky').style.backgroundImage=terrain?`url(${terrain})`:'';$('sky').style.transform='';$('sky').className=field?'field':'';
 $('loading').hidden=false;$('loading').textContent=field?'Opening the gates…':'Turning the page…';
 $('play').getContext('2d').clearRect(0,0,9999,9999);Field.reset();
 if(field){
  // Establish the rack size and ornaments before sampling live portrait mounts.
  screenEl.querySelector('.rail').classList.toggle('large',game.deck.length>=5);
  Field.bind();
 }
 measure();
 const ids=pins.map(p=>p.id);
 if(field){activeSites=sitesFor(game);ids.push(...game.plan.map(a=>a.id),...activeSites.map(s=>s[0]));if(upgradesOpen())ids.push(...game.deck.map(d=>rankTwo[d[0]]).filter(Boolean))}
 try{
  const image=new Image();if(terrain)image.src=terrain;
  await Promise.all([Theatre.enter(ids),terrain?image.decode():null,field&&!progress.mute?mix?.prepare(game):null]);if(token!==revision)return;
  busy=false;screenEl.inert=false;last=performance.now();if(field){tip();hud()}measure();render();
  $('loading').hidden=true;book.dataset.loaded='yes';Keys.decorate();
 }catch(err){if(token===revision)fatal(err)}
}
function pop(p,html){
 mix?.stop(p==='levels'||p==='orders'||p==='pause'||p==='insight');Field.cancel();phase=p;toast('');document.body.dataset.screen=p;
 modal.innerHTML=`<div class="panel" role="dialog" aria-modal="true" style="--cloth:${p==='help'?cloth[0]:cloth[side]}">${html}</div>`;
 const title=modal.querySelector('h2');
 if(title){title.id||='panelTitle';modal.firstElementChild.setAttribute('aria-labelledby',title.id)}
 modal.hidden=false;screenEl.inert=true;Keys.decorate();modal.querySelector('button')?.focus({preventScroll:true});
}
function score(){if(!progress.mute&&sound?.state==='running')mix?.update(game)}
function title(){
 game=null;recap=null;const s=nextSide(),resuming=s!=null;
 const current=resuming?`${banners[s]} · ${cleared(s)===stages.length?'Complete':`${num(firstOpen(s)+1)}. ${stages[firstOpen(s)][0]}`}`:'One well. Two religions. No drinking water.';
 return setScreen('title',`<div class="wash"></div><div class="top"><div class="sealCount">${Announcements.button()}${resuming?`★ ${banners.reduce((v,_,i)=>v+sumStars(i),0)} / ${stages.length*banners.length*3}`:''}</div><div class="row">${icon('help','help','How to play')}${levelsButton()}${soundButton()}</div></div>
 <div class="embers" aria-hidden="true">${Array.from({length:20},(_,j)=>`<i style="left:${(j*37)%100}%;animation-delay:-${j*.73}s;animation-duration:${6+j%6}s"></i>`).join('')}</div>${mount(4,'guard')}${mount(18,'ram')}<div class="cover"><div class="sigil">✦</div><h1><span>Thou shalt</span>Defend</h1><div class="ribbon">The war of the holy well</div>
 <p>${current}</p>${resuming?btn('continue',cleared(s)===stages.length?'Review chapters':'Continue','primary'):btn('factions','Begin campaign','primary')}
 <div class="row">${resuming?btn('factions','Campaigns'):''}${guideButton()}</div></div>`)
}
function factions(){game=null;return setScreen('factions',`<div class="wash"></div><div class="top withModes">${icon('title','back','Title')}<h2>Choose your oath</h2>${difficultyBar()}${levelsButton()}${soundButton()}</div>
 <div class="choice">${banners.map((b,i)=>{
  const locked=!accessible(i),label=locked?'Win either campaign':rankText(i);
  return btn('side:'+i,`<i class="pole" aria-hidden="true"></i>${mount(crest[i])}<h3>${b}</h3><p>${approaches[i]}</p><span class="blessing">${powers[i]}</span><b>${label}</b>`,'banner',`style="--bg:${cloth[i]}" ${locked?'disabled':''} aria-label="${b}. ${approaches[i]} ${powers[i]}. ${label}"`)
 }).join('')}</div>`)}
function firstOpen(s){let n=progress.stars[s].findIndex(v=>!v);return n<0?7:n}
// Gold braided trail through numbered seals. Heights are shared by the line and tap targets.
function chapterTrail(scores){
 const heights=[53,30,43,64,51,30,45,59],lastOpen=firstOpen(side);
 const path=heights.map((y,i)=>i?`C${i*100-8} ${heights[i-1]},${i*100+8} ${y},${i*100+50} ${y}`:`M50 ${y}`).join(' ');
 const road=`<svg class="trail" aria-hidden="true" viewBox="0 0 800 100" preserveAspectRatio="none" fill="none"><path d="${path}" stroke="#422030" stroke-width="10"/><path d="${path}" stroke="#b57539" stroke-width="6"/><path d="${path}" stroke="#ffe897" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="3 8"/></svg>`;
 return road+stages.map(([name,,night],j)=>{
  const locked=j>lastOpen,stars='★'.repeat(scores[j]),state=locked?'Locked':stars?`${scores[j]} stars`:night?'Moonlight':'Daylight';
  const lock='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke-width="3" d="M7 12V8a5 5 0 0110 0v4"/><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M12 15v3"/></svg>';
  return btn('level:'+j,`<b>${j+1}</b><small>${locked?lock:stars}</small>`,`chapter ${night?'night':''} ${j===level?'on':''}`,
   `aria-label="${name}, ${state}" style="--shift:${heights[j]-50}%" ${j===level?'aria-current="step"':''} ${locked?'disabled':''}`)
 }).join('')
}
function map(){
 return chapterPage();
}
function help(){
 const step=(symbol,label,copy)=>`<div>${Ledger.mark(symbol)}<p><b>${label}</b> ${copy}</p></div>`;
 pop('help',`<small>Field manual</small><h2>Hold the left gate</h2><div class="help">
 ${step('aim','Deploy.','Drag a card to the grass, or tap a card then a tile. Details pauses the fight and shows its range.')}
 ${step('income','Invest.',`The oldest collector earns +${collectorPay.lead} per cycle, each extra +${collectorPay.extra}. Tap a tower twice to heal and upgrade it. ★ 2 is the limit.`)}
 ${step('rally','Orders.','Tap the purse to scout. Once per wave, pick a lane to hit harder or slow enemies for free.')}
 ${step('wall','Survive.','Cast at 100%. Three leaks break the gate. A boss counts as three. Tap the lens to zoom.')}
 </div>${Keys.list()}${btn('return:'+phase,'Understood','primary')}`)
}
Object.assign(icons,{lens:'M16 16L22 22 M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M6 10H14M10 6V14',sell:'M9 5L3 10L9 15M4 10H15A5 5 0 0 1 15 20H12'});
const upgradesOpen=()=>game.level>=upgradeLevel;
const unlockNote=`Upgrades unlock in chapter ${upgradeLevel+1}`;
// Same formulas as Battle.promote, so the preview never disagrees with the result.
function upgradePreview(t){
 const s=v=>+v.toFixed(2),hp=Math.round(t.max*1.6);
 if(t.role==='income')return `${hp} HP · collects every ${s(t.cd*.60)}s · full heal`;
 if(t.role==='wall')return `${hp} HP · hits ${Math.ceil(t.dmg*1.58)} every ${s(t.cd*.84)}s · full heal`;
 return `${hp} HP · ${Math.ceil(t.dmg*1.58)} ${t.role==='medic'?'healing':'damage'} every ${s(t.cd*.84)}s · full heal`;
}
function tileLabel(i){
 const r=Math.floor(i/Field.cols),c=i%Field.cols,t=game.has(r,c);
 const position=`Lane ${r+1}, tile ${c+1}`;
 if(!t)return position;
 return `${position}, ${towerName(t)}, ${t.rank===2?'Level 2, maximum':upgradesOpen()?'Level 1, double-tap to upgrade for '+t.cost+' '+currency[side]:'Level 1, '+unlockNote.toLowerCase()}`;
}
function refreshTile(i){
 const cell=screenEl.querySelector(`[data-do="cell:${i}"]`);
 if(cell)cell.setAttribute('aria-label',tileLabel(i));
}
function towerName(t){return game.deck.find(a=>a[0]===t.id)[1]}
function inspectTower(t){
 const name=towerName(t);
 if(t.rank===2){toast(`★ ${name} · Level 2 (max) · ${Math.ceil(t.hp)}/${t.max} HP`,2200);return}
 clearTimeout(upgradeTimer);
 if(!upgradesOpen()){toast(`${name} · ${Math.ceil(t.hp)}/${t.max} HP · ${unlockNote}`,2400);return}
 if(pending!==t){
  pending=t;toast(`Upgrade ${name} → ★ 2 · ${t.cost} ${currency[side]} · tap again · ${upgradePreview(t)}`,3200);
  upgradeTimer=setTimeout(()=>pending=null,3200);return
 }
 pending=null;
 if(!game.promote(t)){toast(`Need ${t.cost-game.gold} more ${currency[side]} to upgrade ${name}`,2150);return}
 const result=t.role==='income'?`Collects every ${+t.cd.toFixed(2)}s`:t.role==='wall'?`${t.max} HP`:`${t.dmg} ${t.role==='medic'?'healing':'damage'}`;
 toast(`★ ${name} upgraded · Level 2 · ${result}`,2500);
 chime([523,659,784]);
}
function ready(){
 game=new Battle(side,level,difficulty);slot=0;speed=1;acc=0;fx=[];ambient=0;selTimer=0;resetStage();
 return setScreen('ready',`<canvas id="verges" aria-hidden="true"></canvas><canvas id="shade" aria-hidden="true"></canvas><div id="markers" aria-hidden="true"></div><div class="grid">${Array.from({length:Field.rows*Field.cols},(_,i)=>btn('cell:'+i,'','',`aria-label="${tileLabel(i)}"`)).join('')}</div>
 <div class="rail" style="--count:${game.deck.length}"><div class="purse"><strong id="coins"></strong><span id="hearts"></span>${btn('orders','Scout','orders','id="orders" aria-controls="modal" hidden')}</div>
 <div id="tray">${game.deck.map((a,i)=>btn('select:'+i,`${mount(a[0],'mini')}<b>${a[3]}</b>`,'card',`aria-label="${names[a[0]]}, ${Insight.summary(a)}, ${a[3]} ${currency[side]}" title="${names[a[0]]} · ${Insight.summary(a)}"`)).join('')}</div>
 ${btn('sell',svg('sell')+'<b>Sell</b>','tool sell')}${btn('power','<span class="bolt" aria-hidden="true"></span><b id="charge"></b>','tool spell','aria-label="'+powers[side]+'. '+powersText[side]+'"')}
 <div class="flex"></div>${btn('start','Start wave','primary launch')}${icon('lens','lens','Close view')}${btn('speed','1×','speed','aria-label="Game speed"')}${icon('pause','pause','Pause')}</div>
 ${Ledger.markup(game)}`,game.night)
}
const jobNames={bolt:'Ranged',income:'Income',wall:'Blocker',frost:'Slow',medic:'Healer',burst:'Splash',pierce:'Piercing',storm:'Multi-lane'};
function tip(){Ledger.select(game.deck[slot])}
let commandLane=0;
function orderSeconds(b){
 const change=b.plan.find(p=>p.w>b.wave)?.t??Infinity;
 const duration=(b.activeOrder?.ticks??orderTicks)*dt;
 // Round scheduled wave boundaries to milliseconds before displaying whole seconds.
 return Math.max(1,Math.ceil(Math.round(Math.min(duration,change-b.time)*1000)/1000))
}
function orderStatus(b){
 const o=b.activeOrder;
 if(!o)return b.wave!==b.orderedWave?'Orders':'Scout';
 return `${o.kind==='rally'?'Rally':'Guard'} ${o.row+1} · ${orderSeconds(b)}s`
}
function chooseLane(row){
 commandLane=row;
 for(const el of modal.querySelectorAll('[data-do^="lane:"]'))el.setAttribute('aria-pressed',String(el.dataset.do==='lane:'+row));
 $('commandTarget').textContent=`Lane ${row+1} · Pick one order`;
}
function fieldOrders(){
 if(phase!=='play')return;
 const b=game,index=Math.max(0,b.wave-1),now=b.formations[index],next=b.formations[index+1];
 const usable=b.wave!==b.orderedWave,seconds=orderSeconds(b);
 const threats=Array.from({length:Field.rows},(_,r)=>b.enemies.filter(e=>e.row===r&&e.hp>0).length);
 const lanes=threats.map((n,r)=>btn('lane:'+r,`<strong>${r+1}</strong><span>${n} foe${n===1?'':'s'}</span>`,n?'contested':'',`aria-label="Choose lane ${r+1}, ${n} ${n===1?'enemy':'enemies'}"`)).join('');
 const forecast=next?`Next: <b>${next.name}</b> · ${next.hint}`:'Final wave · The crown costs three seals.';
 const status=b.activeOrder?orderStatus(b):b.wave?'Order spent this wave':'Orders unlock at the first arrival';
 pop('orders',`<small>Wave ${index+1} / ${b.waves} · Paused</small>
  <h2 id="briefing">${now.name}</h2><p>${now.hint}<span class="forecast">${forecast}</span></p>
  ${usable?`<div class="laneChoices">${lanes}</div>
  <p><b id="commandTarget" aria-live="polite"></b> · ${seconds}s${seconds<10?' until next wave':''}</p>
  <div class="commands">${btn('order:rally',`<strong>${Ledger.mark('rally')}Rally</strong><span>+60% defender damage</span>`)}${btn('order:guard',`<strong>${Ledger.mark('wall')}Guard</strong><span>Halve enemy speed & damage</span>`)}</div>`:`<p class="dispatch">${Ledger.mark(b.activeOrder?.kind==='guard'?'wall':'flag')}<b>${status}</b></p>`}
  ${btn('dismiss','Back to battle','primary')}`);

 if(usable){const first=b.enemies.reduce((a,e)=>!a||e.x<a.x?e:a,null);chooseLane(first?.row??b.plan[b.next]?.row??0)}
}
function resume(back){
 const origin={news:'[data-do=news]',insight:'.moreInfo',pause:'[data-do=pause]',orders:'#orders',help:'[data-do=help]'}[phase];
 modal.hidden=true;modal.replaceChildren();screenEl.inert=false;phase=back;document.body.dataset.screen=phase;last=performance.now();
 if(back==='ready'||back==='play')hud();
 if(origin)screenEl.querySelector(origin)?.focus({preventScroll:true});
}
function closeOrders(kind){
 if(phase!=='orders'||(kind&&!game.order(kind,commandLane)))return;
 resume('play');
 if(kind){toast(orderStatus(game));chime(kind==='rally'?[392,494,587]:[330,247,196])}
}
function hud(){
 const b=game;document.querySelector('.spell').style.setProperty('--power',b.charge+'%');
 const put=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
 put('coins',String(b.gold));put('hearts','♥'.repeat(b.lives)+'♡'.repeat(3-b.lives));Ledger.progress(b);
 if(phase==='play'){
  const status=orderStatus(b),orders=$('orders');orders.hidden=false;
  put('orders',b.activeOrder?status.split(' · ')[0]:status);
  orders.classList.toggle('available',b.wave!==b.orderedWave);
  orders.setAttribute('aria-label','Field orders · '+status);
 }
 document.querySelectorAll('.card').forEach((el,i)=>{el.classList.toggle('on',slot===i);el.classList.toggle('poor',b.gold<b.deck[i][3]);el.setAttribute('aria-pressed',String(slot===i))});document.querySelector('.sell').classList.toggle('on',slot===-1);document.querySelector('[data-do=power]').classList.toggle('charged',b.charge>=100);put('charge',b.charge>=100?'Cast':Math.floor(b.charge)+'%')
}
function lens(value){Field.cancel();closeView=value;const el=document.querySelector('[data-do=lens]');el.classList.toggle('on',value);el.setAttribute('aria-pressed',String(value));el.setAttribute('aria-label',value?'Full field':'Close view');document.querySelector('.grid').inert=value}
function pause(){
 if(!['ready','play'].includes(phase))return;
 const b=game,back=phase,progression=b.wave?`Wave ${b.wave} / ${b.waves}`:`${b.waves} waves`;
 pop('pause',`<small>Ceasefire · ${modeName(b.difficulty)}</small><h2>${stages[level][0]}</h2>
 <div class="dispatch">${Ledger.fact('flag',progression)}${Ledger.fact('life',`${b.lives} / 3 lives`)}${Ledger.fact('income',`${b.gold} ${currency[side]}`)}</div>
 <p class="powerBrief"><b>${powers[side]} · ${Math.floor(b.charge)}%</b> ${powersText[side]}</p>
 <div class="row decisions">${btn('resume:'+back,'Resume','primary')}${btn('ready',Ledger.mark('restart')+'Restart')}${btn('map',Ledger.mark('leave')+'Leave')}</div>
 <div class="row soundLine">${soundButton()}${levelsButton('Volume')}<span class="tiny">Progress saves after victory.</span></div>`)
}
// Pause when away is the default. Native iOS (and a lost WebGL context) call
// suspendBattle directly and must still pause: the process is suspended, so
// simulating ahead would be a lie. Tab visibility and blur honour the setting.
const AWAY_CAP=600;
let awayMark=null,awayWall=0,awayTimer=0;
function stopAway(){clearInterval(awayTimer);awayTimer=0;awayWall=0;awayMark=null}
function awayBattle(now,budget=3){
 if(Levels.pausesWhenAway()||busy||phase!=='play'||!game||!modal.hidden)return;
 if(game.result){stopAway();Victory.begin();return}
 if(awayMark==null)awayMark=now;
 let wall=Math.max(0,(now-awayMark)/1000),room=AWAY_CAP-awayWall;
 if(room<=0){awayMark=now;return}
 const apply=Math.min(wall,room,budget);
 if(apply<=0)return;
 awayMark+=apply*1000;awayWall+=apply;
 let left=apply*speed;
 const muted=progress.mute;
 // Catch-up would otherwise schedule every hit as a new sound and a live fx.
 progress.mute=true;
 try{
  while(left>1e-4&&!game.result){
   const step=Math.min(.5,left);left-=step;acc+=step;
   while(acc>=dt&&!game.result){game.tick();acc-=dt}
   drain();
   const t=game.time;
   fx=fx.filter(f=>((f.preparation?ambient:t)-f.born)<f.life);
  }
 }finally{progress.mute=muted}
 hud();render();
 if(game.result){stopAway();Victory.begin()}
}
function beginAway(){
 if(awayTimer||phase!=='play'||!modal.hidden||busy||game?.result)return;
 awayMark=performance.now();awayWall=0;last=awayMark;
 // Hidden tabs throttle timers to about 1 Hz. Each tick applies the wall gap, including speed.
 awayTimer=setInterval(()=>awayBattle(performance.now(),2.5),250);
}
function onHide(){
 if(Levels.pausesWhenAway()){window.suspendBattle();return}
 if(sound?.state==='suspended')unlock();
 beginAway();
}
function onShow(){
 if(Levels.pausesWhenAway())return;
 if(awayMark!=null)awayBattle(performance.now(),AWAY_CAP);
 stopAway();last=performance.now();
 if(!progress.mute)unlock();
 if(phase==='play'){score();hud()}
}
window.suspendBattle=()=>{stopAway();Levels.stopPreview();pause();sound?.suspend()?.catch(()=>{});acc=0};
document.addEventListener('visibilitychange',()=>{if(document.hidden)onHide();else onShow()});
window.addEventListener('pagehide',()=>{if(Levels.pausesWhenAway())window.suspendBattle();else onHide()});
window.addEventListener('pageshow',onShow);
window.addEventListener('blur',()=>{if(phase==='play'&&Levels.pausesWhenAway())pause()});

function handle(action){if(busy)return;const [what,arg]=action.split(':');let n=Number(arg);unlock();if(what!=='cell'&&what!=='sound')tone(456,.078,.022,'triangle',0,662);
 if(what!=='cell'||pending!==game?.has(Math.floor(n/Field.cols),n%Field.cols))pending=null;
 switch(what){
 case 'continue':side=nextSide()??0;level=firstOpen(side);return map();
 case 'difficulty':return chooseDifficulty(arg);
 case 'insight':if(slot>=0&&['ready','play'].includes(phase))return Insight.open();return;
 case 'guide':return openGuide();
 case 'unit':return openGuide(n,action);
 case 'preview':case 'inspect':return openGuide(level+3,action);
 case 'closeGuide':return closeGuide();
 case 'volume':if(n===guideSide)return turnLeaf(0);guideSide=n;leaf=0;return guide(action);
 case 'leaf':return turnLeaf(n);
 case 'news':return Announcements.open();
 case 'issue':return Announcements.turn(n);
 case 'levels':return Levels.open();
 case 'levelsDone':return Levels.close();
 case 'levelsReset':return Levels.reset();
 case 'sound':{
  Levels.stopPreview();progress.mute=!progress.mute;save(true);
  if(progress.mute){mix?.stop(true);sound?.suspend().catch(()=>{})}
  else{unlock();if(game)mix?.prepare(game)}
  for(const el of document.querySelectorAll('[data-do=sound].icon')){
   el.innerHTML=svg(progress.mute?'mute':'sound');el.title=progress.mute?'Turn sound on':'Mute';el.setAttribute('aria-label',el.title);
  }
  Levels.status();return;
 }
 case 'title':return title();case 'factions':return factions();case 'side':if(n===2&&!openCities())return;side=n;level=firstOpen(side);return map();case 'level':if(n<=firstOpen(side))level=n;return map();case 'map':return map();case 'ready':return ready();case 'help':return help();case 'return':return resume(arg);case 'advance':level++;return ready();case 'pause':return pause();
 case 'resume':return resume(arg);
 case 'orders':return fieldOrders();
 case 'lane':if(phase==='orders')chooseLane(n);return;
 case 'order':return closeOrders(arg);
 case 'dismiss':return closeOrders();
 case 'start':if(phase!=='ready')return;lens(false);phase='play';document.body.dataset.screen=phase;document.querySelector('.launch').remove();measure();last=performance.now();acc=0;chime([294,440,587]);return;
 case 'speed':speed=3-speed;document.querySelector('.speed').textContent=speed+'×';Keys.decorate();return;
 case 'cancelSale':if(slot!==-1)return;slot=0;tip();toast('');break;
 case 'lens':lens(!closeView);break;case 'select':lens(false);slot=n;toast('');tip();break;case 'sell':lens(false);slot=slot===-1?0:-1;toast('');tip();break;
 case 'power':if(!game.power())toast(game.charge<100?powersText[side]:'Wait for a target');break;
 case 'cell':{
  Field.feedback(n);const r=Math.floor(n/Field.cols),c=n%Field.cols,t=game.has(r,c);
  if(slot===-1){if(!game.sell(r,c))toast('Choose an occupied tile');else{slot=0;tip();toast('')}}
  else if(t)inspectTower(t);
  else if(!game.place(slot,r,c)){
   if(game.gold<game.deck[slot][3])toast(phase==='ready'?'Start the wave to earn more':'Need more '+currency[side]);else toast('Invader on this tile')
  }else if(phase==='ready')toast('');
  refreshTile(n);
  if(phase==='ready')document.querySelector('.launch').classList.toggle('hotStart',game.towers.length>0);
  break
 }
 }
 drain();hud()
}
// A WebKit touch release must be enough to pause, even if no compatibility
// click follows a restart. Opening the dialog makes the rack inert, so a
// subsequent click cannot trigger it twice. Keyboard and AX still use click.
document.addEventListener('pointerup',e=>{
 if(!e.isPrimary||e.pointerType!=='touch')return;
 const b=e.target.closest('[data-do=pause]');
 if(b&&!b.closest('[inert]')&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))handle('pause');
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled&&!b.closest('[inert]'))handle(b.dataset.do)});
