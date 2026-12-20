// Keyboard drives every action through handle(), the same path as a click.
// Mouse hover moves the board cursor; clicks and touch are unchanged.
// S starts the wave while it has not begun (ArrowDown still moves). During play, S is cursor-down.
const Keys=(()=>{
 const bindings=[
  ['Esc','Anywhere','Back, close, or pause. Skips the victory beat.'],
  ['Enter','Menus','The gold action: Continue, To battle, Next chapter, Try again, or Resume.'],
  ['Enter','Field','Place, sell, or the first upgrade tap at the cursor. Starts the wave when that tile has nothing to do.'],
  ['Space','Field','Same as Enter at the cursor. Never starts the wave.'],
  ['H or ?','Menus and battle','How to play, including this list.'],
  ['M','Anywhere','Mute. Ignored while a slider is focused.'],
  ['V','Title, battle, pause','Volume. In battle this pauses first. Arrows move the slider.'],
  ['N','Title','Announcements. Left and right change issues.'],
  ['C','Title or result','Campaigns, or Chapters after a battle.'],
  ['G','Book or result','Field guide. Guard, once Orders is open.'],
  ['1 to 3','Oath or guide','Choose an oath, or a guide volume.'],
  ['[ ]','Oath or chapters','Cycle Easy, Normal, and Hard.'],
  ['Left or Right','Chapters or guide','Previous or next chapter, or turn a guide page.'],
  ['R','Result, pause, or Orders','Replay, Restart, or Rally.'],
  ['L','Pause','Leave the battle.'],
  ['1 to 8','Battle','Choose that defender.'],
  ['X or Backspace','Battle','Sell.'],
  ['Arrows or WASD','Battle','Move the brass cursor. S starts the wave until it begins, then moves down.'],
  ['U','Battle','Upgrade the tower under the cursor. The second press confirms.'],
  ['Q','Battle','Cast the power.'],
  ['O then 1 to 5','Battle','Field orders, then a lane.'],
  ['F','Battle','Speed 1× or 2×.'],
  ['Z','Battle','Close view.'],
  ['I','Battle','Details.'],
  ['P','Battle','Pause.']
 ];
 let cursor=0;
 const cols=()=>Field.cols,rows=()=>Field.rows;
 const list=()=>`<div class="keymap" aria-label="Controls"><b>Keys</b>${bindings.map(([k,w,a])=>`<span><kbd>${k}</kbd> <i>${w}.</i> ${a}</span>`).join('')}</div>`;
 function hint(el,key){
  if(!el)return;
  el.dataset.key=key;
  el.setAttribute('aria-keyshortcuts',key);
  const title=el.getAttribute('title')||'',label=el.getAttribute('aria-label')||'',shown=title||label;
  if(shown&&!shown.includes('('+key+')'))el.title=shown.replace(/\s*\([^)]*\)\s*$/,'').trim()+` (${key})`;
  const chip=el.matches(':is(.title,.map,.panel) .primary, #screen .rail :is(.card,.icon,.speed,.launch)');
  if(!chip){el.querySelector(':scope > kbd.keycap')?.remove();return}
  let cap=el.querySelector(':scope > kbd.keycap');
  if(!cap){cap=document.createElement('kbd');cap.className='keycap';cap.setAttribute('aria-hidden','true');el.append(cap)}
  cap.textContent=key;
 }
 function clearHint(el){
  if(!el)return;
  delete el.dataset.key;el.removeAttribute('aria-keyshortcuts');
  el.querySelector(':scope > kbd.keycap')?.remove();
 }
 function decorate(){
  const q=s=>document.querySelector(s);
  if(phase==='title'){
   hint(q('[data-do=help]'),'H');hint(q('[data-do=levels]'),'V');hint(q('[data-do=sound]'),'M');
   hint(q('[data-do=news]'),'N');hint(q('[data-do=guide]'),'G');hint(q('[data-do=factions]'),'C');
   hint(q('.cover .primary'),'Enter');
  }
  if(phase==='factions'){
   hint(q('[data-do=title]'),'Esc');hint(q('[data-do=levels]'),'V');hint(q('[data-do=sound]'),'M');
   ['1','2','3'].forEach((k,i)=>hint(q(`[data-do="side:${i}"]`),k));
   const bar=q('.difficulty');if(bar)bar.title='Cycle difficulty with [ and ]';
  }
  if(phase==='map'){
   hint(q('[data-do=factions]'),'Esc');hint(q('[data-do=help]'),'H');hint(q('[data-do=guide]'),'G');
   hint(q('.muster .primary'),'Enter');
   const trail=q('.episodes');if(trail)trail.title='Left and right change chapter';
   const bar=q('.difficulty');if(bar)bar.title='Cycle difficulty with [ and ]';
  }
  if(phase==='guide'){
   hint(q('[data-do=closeGuide]'),'Esc');
   ['1','2','3'].forEach((k,i)=>hint(q(`[data-do="volume:${i}"]`),k));
  }
  if(phase==='ready'||phase==='play'){
   document.querySelectorAll('#tray .card').forEach((el,i)=>hint(el,String(i+1)));
   hint(q('[data-do=sell]'),'X');hint(q('[data-do=power]'),'Q');hint(q('#orders'),'O');
   hint(q('[data-do=start]'),'S');hint(q('[data-do=lens]'),'Z');hint(q('[data-do=speed]'),'F');hint(q('[data-do=pause]'),'P');
   const details=q('.moreInfo');
   if(details?.dataset.do==='insight')hint(details,'I');else clearHint(details);
   const grid=q('.grid');
   if(grid&&!grid.dataset.keyed){cursor=cols()*2;grid.dataset.keyed='yes'}
   showCursor(false);
  }
  if(phase==='pause'){
   hint(q('[data-do^="resume:"]'),'Enter');hint(q('.decisions [data-do=ready]'),'R');hint(q('.decisions [data-do=map]'),'L');
   hint(q('[data-do=sound]'),'M');hint(q('[data-do=levels]'),'V');
  }
  if(phase==='orders'){
   for(let i=0;i<5;i++)hint(q(`[data-do="lane:${i}"]`),String(i+1));
   hint(q('[data-do="order:rally"]'),'R');hint(q('[data-do="order:guard"]'),'G');hint(q('[data-do=dismiss]'),'Esc');
  }
  if(phase==='help')hint(q('#modal .primary'),'Enter');
  if(phase==='levels'){hint(q('[data-do=sound]'),'M');hint(q('[data-do=levelsDone]'),'Enter');}
  if(phase==='news')hint(q('[data-do="return:title"]'),'Esc');
  if(phase==='insight')hint(q('#modal .primary'),'Enter');
  if(phase==='win'||phase==='lose'){
   const choice=q('.verdict .row button');
   hint(choice,'C');hint(q('.verdict [data-do=ready]'),phase==='win'&&choice?.dataset.do!=='ready'?'R':'Enter');
   hint(q('.verdict .primary'),'Enter');
  }
 }
 function cellEl(){return screenEl.querySelector(`[data-do="cell:${cursor}"]`)}
 function showCursor(focus){
  const grid=screenEl.querySelector('.grid');if(!grid||!game)return;
  for(const el of grid.querySelectorAll('.keyCursor'))if(el.dataset.do!=='cell:'+cursor)el.classList.remove('keyCursor');
  const cell=cellEl();if(!cell)return;
  cell.classList.add('keyCursor');
  const name=tileLabel(cursor);
  if(cell.getAttribute('aria-label')!==name)cell.setAttribute('aria-label',name);
  if(focus&&!grid.inert&&modal.hidden)cell.focus({preventScroll:true});
 }
 function moveCursor(dr,dc){
  let r=Math.floor(cursor/cols())+dr,c=cursor%cols()+dc;
  r=Math.max(0,Math.min(rows()-1,r));c=Math.max(0,Math.min(cols()-1,c));
  cursor=r*cols()+c;showCursor(true);
 }
 function boardActs(){
  if(!game)return false;
  const tower=!!game.has(Math.floor(cursor/cols()),cursor%cols());
  if(slot<0)return tower;
  return !!game.deck[slot];
 }
 function typing(el){
  if(!el)return false;
  const tag=el.tagName;
  return tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||el.isContentEditable;
 }
 function focusedControl(el){return el?.closest?.('button,[role="switch"],a[href]')}
 function pressPrimary(){
  const root=modal.hidden?screenEl:modal;
  const b=root.querySelector('button.primary:not([disabled])');
  if(b&&!b.closest('[inert]'))b.click();
 }
 function upgrade(){
  if(!['ready','play'].includes(phase)||!modal.hidden||closeView||!game)return;
  const t=game.has(Math.floor(cursor/cols()),cursor%cols());
  if(!t){toast('Choose a tower');return}
  inspectTower(t);refreshTile(cursor);drain();hud();
 }
 function cycleDifficulty(dir){
  if(!['factions','map'].includes(phase))return;
  const i=modes.indexOf(difficulty);
  chooseDifficulty(modes[(i+dir+modes.length)%modes.length]);
 }
 function stepChapter(dir){
  if(phase!=='map')return;
  const next=level+dir;
  if(next<0||next>=stages.length||next>firstOpen(side))return;
  handle('level:'+next);
 }
 function onKey(e){
  if(e.isComposing)return;
  if(Victory.active||phase==='victory')return;
  if(typing(e.target)){if(e.key!=='Escape')return}
  else if(e.metaKey||e.ctrlKey||e.altKey)return;
  const key=e.key,low=key.length===1?key.toLowerCase():key;
  if(key==='Escape'){
   e.preventDefault();
   if(phase==='news')handle('return:title');
   else if(phase==='levels')handle('levelsDone');
   else if(phase==='guide')handle('closeGuide');
   else if(phase==='orders')handle('dismiss');
   else if(phase==='insight')modal.querySelector('[data-do^="resume:"]')?.click();
   else if(phase==='pause'||phase==='help')modal.querySelector('button')?.click();
   else if(phase==='factions')handle('title');
   else if(phase==='map')handle('factions');
   else if(phase==='win'||phase==='lose')screenEl.querySelector('.verdict .row button')?.click();
   else pause();
   return;
  }
  const moving=low==='w'||low==='a'||low==='d'||low==='s'||key.startsWith('Arrow');
  if(e.repeat&&!(moving&&['ready','play'].includes(phase)&&modal.hidden&&!(low==='s'&&phase==='ready')))return;
  if(key==='Enter'||key===' '||key==='Spacebar'){
   const host=focusedControl(e.target);
   const hostIsCell=!!host&&host.dataset.do?.startsWith('cell:');
   // A focused command keeps the browser's own activation. Anywhere else we act once:
   // focusing the cursor cell during this keydown must not click it a second time.
   if(host&&!hostIsCell)return;
   e.preventDefault();
   if(['ready','play'].includes(phase)&&modal.hidden){
    const space=key!=='Enter';
    if(closeView){if(!space&&phase==='ready'&&!boardActs())handle('start');return}
    if(!space&&phase==='ready'&&!boardActs())handle('start');
    else handle('cell:'+cursor);
    showCursor(true);return;
   }
   if(!e.repeat)pressPrimary();
   return;
  }
  if(phase==='news'&&['ArrowLeft','ArrowRight','Home','End'].includes(key)){
   if(e.target.closest?.('.newsNav'))return;
   e.preventDefault();
   const tabs=[...modal.querySelectorAll('[role=tab]')];
   const i=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true');
   const n=key==='Home'?0:key==='End'?tabs.length-1:(i+(key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
   handle('issue:'+n);return;
  }
  if(['ready','play'].includes(phase)&&modal.hidden){
   if(low==='s'&&phase==='ready'){if(!e.repeat)handle('start');return}
   const step={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1],w:[-1,0],a:[0,-1],d:[0,1],s:[1,0]}[low];
   if(step&&!(low==='s'&&phase==='ready')){e.preventDefault();moveCursor(step[0],step[1]);return}
   if(e.repeat)return;
   if(/^[1-8]$/.test(key)&&+key<=game.deck.length){handle('select:'+(+key-1));return}
   if(low==='x'||key==='Backspace'){e.preventDefault();handle('sell');return}
   if(low==='u'){upgrade();return}
   if(low==='q'){handle('power');return}
   if(low==='o'&&phase==='play'){handle('orders');return}
   if(low==='f'){handle('speed');return}
   if(low==='z'){handle('lens');return}
   if(low==='i'){handle('insight');return}
   if(low==='p'){handle('pause');return}
   if(low==='m'){handle('sound');return}
   if(low==='v'){pause();handle('levels');return}
   if(low==='h'||key==='?'){handle('help');return}
   return;
  }
  if(e.repeat)return;
  if(low==='m'){handle('sound');return}
  if(low==='v'&&['title','factions','pause'].includes(phase)){handle('levels');return}
  if((low==='h'||key==='?')&&['title','factions','map','win','lose'].includes(phase)){handle('help');return}
  if(low==='n'&&phase==='title'){handle('news');return}
  if(low==='g'&&phase==='orders'){handle('order:guard');return}
  if(low==='g'&&['title','factions','map','win','lose'].includes(phase)){handle('guide');return}
  if(low==='c'&&phase==='title'){handle('factions');return}
  if(low==='c'&&phase==='map'){handle('factions');return}
  if(low==='c'&&(phase==='win'||phase==='lose')){screenEl.querySelector('.verdict .row button')?.click();return}
  if(low==='r'&&phase==='orders'){handle('order:rally');return}
  if(low==='r'&&phase==='pause'){handle('ready');return}
  if(low==='r'&&(phase==='win'||phase==='lose')&&screenEl.querySelector('.verdict [data-do=ready]')){handle('ready');return}
  if(low==='l'&&phase==='pause'){handle('map');return}
  if(phase==='orders'&&/^[1-5]$/.test(key)&&modal.querySelector(`[data-do="lane:${key-1}"]`)){handle('lane:'+(key-1));return}
  if(phase==='factions'&&/^[1-3]$/.test(key)){handle('side:'+(key-1));return}
  if(phase==='guide'&&/^[1-3]$/.test(key)){handle('volume:'+(key-1));return}
  if((key==='['||key===']')&&['factions','map'].includes(phase)){cycleDifficulty(key===']'?1:-1);return}
  if(phase==='map'&&(key==='ArrowLeft'||key==='ArrowRight')){e.preventDefault();stepChapter(key==='ArrowRight'?1:-1);return}
  if(phase==='guide'&&(key==='ArrowLeft'||key==='ArrowRight')){e.preventDefault();handle('leaf:'+Math.max(0,Math.min(7,leaf+(key==='ArrowRight'?1:-1))));return}
 }
 document.addEventListener('keydown',onKey);
 document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!modal.hidden||busy||!['ready','play'].includes(phase))return;
  const hit=document.elementFromPoint(e.clientX,e.clientY);
  const cell=hit?.closest?.('[data-do^="cell:"]');
  if(!cell||cell.closest('[inert]'))return;
  const n=+cell.dataset.do.slice(5);
  if(!Number.isInteger(n)||(n===cursor&&cell.classList.contains('keyCursor')))return;
  cursor=n;showCursor(false);
 });
 return {decorate,list,bindings,get cursor(){return cursor}};
})();
