// In-game dispatches ship with the release. Bump the first id for a new unread seal.
const Announcements=(()=>{
 const issues=[
  {id:'promotion',title:'Promotion day',rows:[
   ['crown','Rank 2 defenders','Upgraded towers now change in the field. All 24 defenders have a promoted model with new gear, keeping their own faces and attacks.'],
   ['sliders','Keyboard play','Play the whole game from the keyboard, or with keyboard and mouse. Press H for the full key list.'],
   ['aim','Board cursor','Arrow keys or WASD move a brass cursor. Enter places, and U upgrades the tower under it.'],
   ['book','Key hints','Desktop buttons show their keys. Phones keep the clean layout.']
  ]},
  {id:'victory-march',title:'The victory march',rows:[
   ['crown','Winning','Victories now finish on the battlefield. Your defenders salute, and your stars land one at a time.'],
   ['income','Upgrade costs','A price tag sits on each tower that can be upgraded. It turns red when you cannot afford it. Upgrades unlock in chapter 2.'],
   ['flag','Difficulty','Normal is tougher early on. The Quiet Siege is easier and the campaign now builds steadily. Angel costs 185.'],
   ['sliders','Pause when away','Turn it off in Volume to keep battles running when you switch away. It is on by default.']
  ]},
  {id:'field-ledger',title:'The field ledger',rows:[
   ['wall','Health bars','Four sections show health, or eight for bosses. Gold shows damage just taken. A warning appears at 25%.'],
   ['sliders','Volume','Use the sliders on the title screen or choose Pause → Volume. Adjust music and effects separately. Mute keeps your settings.'],
   ['book','Battle menus','See damage, timing and health below the field. Follow each wave to the crown. A gold ring and ★ 2 mark upgraded defenders.']
  ]},
  {id:'campaign',title:'The campaign book',rows:[
   ['flag','Difficulty','Choose Easy, Normal or Hard before a battle. Change difficulty without losing your stars or unlocked chapters.'],
   ['aim','Tower details','Select a card and open Details to see its reach, best placement and upgrade. Reading pauses the battle.'],
   ['rally','Field orders','Tap the purse to scout ahead. Once per wave, Rally a lane for more damage or Guard it to slow enemies and soften their hits.']
  ]}
 ];
 const store=key+'.dispatch';let read=false;
 try{read=localStorage.getItem(store)===issues[0].id}catch{}
 function button(){
  return btn('news',Ledger.mark('dispatch')+'Announcements'+(read?'':'<i class="unread" aria-hidden="true"></i>'),'newsTab','aria-label="Announcements" aria-haspopup="dialog"');
 }
 function turn(index){
  const issue=issues[index];if(phase!=='news'||!issue)return;
  for(const [i,tab] of modal.querySelectorAll('[role=tab]').entries()){
   tab.setAttribute('aria-selected',i===index);tab.tabIndex=i===index?0:-1;
  }
  const page=$('patchNotes');page.setAttribute('aria-labelledby','issue'+index);
  page.innerHTML=`<h3>Patch notes · ${issue.title}</h3>`+issue.rows.map(([symbol,heading,text])=>`<div>${Ledger.mark(symbol)}<p><b>${heading}.</b> ${text}</p></div>`).join('');
  $('issue'+index).focus({preventScroll:true});
 }
 function open(){
  if(phase!=='title')return;
  const tabs=issues.map((_,i)=>btn('issue:'+i,(i<2?['Latest','Earlier'][i]:'No. '+(issues.length-i)),'','role="tab" aria-controls="patchNotes" id="issue'+i+'"')).join('');
  pop('news',`<small>Abbey dispatches</small><h2>Announcements</h2><div class="newsNav" role="tablist" aria-label="Patch notes">${tabs}</div>
   <section class="newsCopy" id="patchNotes" role="tabpanel"></section>${btn('return:title','Back to title','primary')}`);
  modal.querySelector('.newsNav').onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();const index=+e.target.dataset.do.split(':')[1];
   turn(e.key==='Home'?0:e.key==='End'?issues.length-1:(index+(e.key==='ArrowRight'?1:-1)+issues.length)%issues.length);
  };
  turn(0);read=true;screenEl.querySelector('.unread')?.remove();
  try{localStorage.setItem(store,issues[0].id)}catch{ /* No storage: keep the seal cleared until reload. */ }
 }
 return {open,button,turn};
})();
