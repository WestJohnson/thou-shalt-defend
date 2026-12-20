// Channel trims are preferences, independent of stars, difficulty and the quick mute switch.
// Pause-when-away is its own key so a bad value cannot reset the sliders or the campaign.
const Levels=(()=>{
 const storage=key+'.levels',awayStorage=key+'.away',names={master:'Master',music:'Music',effects:'Effects'};
 const values={master:100,music:100,effects:100};
 let previous,stored=true,preview,previewTimer,pauseAway=true;
 function loadPauseAway(){
  try{
   const raw=localStorage.getItem(awayStorage);
   if(raw==null)return true;
   return JSON.parse(raw)!==false;
  }catch{return true}
 }
 pauseAway=loadPauseAway();
 try{
  const saved=JSON.parse(localStorage.getItem(storage));
  for(const k of Object.keys(values))if(Number.isInteger(saved?.[k])&&saved[k]>=0&&saved[k]<=100)values[k]=saved[k];
 }catch{ /* A damaged preference must not prevent launch. */ }
 function apply(){mix?.setLevels(values)}
 function persist(){
  try{localStorage.setItem(storage,JSON.stringify(values));stored=true}catch{stored=false}
  status();
 }
 function status(){
  if(phase!=='levels')return;
  $('levelsStatus').textContent=!stored||!saveOK?'Storage unavailable · this session only':progress.mute?'Muted · levels kept':values.master===0?'Master at zero':!values.effects&&!values.music?'Both channels at zero':'Changes save automatically';
  const mute=modal.querySelector('[data-do=sound]');
  mute.innerHTML=svg(progress.mute?'mute':'sound')+(progress.mute?'Unmute':'Mute');
  mute.setAttribute('aria-label',progress.mute?'Unmute':'Mute');
 }
 function stopPreview(){
  clearInterval(previewTimer);preview?.stop();preview=null;
 }
 function sample(k){
  stopPreview();
  if(!mix||progress.mute||values.master===0||sound.state!=='running')return;
  if(k==='effects'||(k==='master'&&!values.music)){
   tone(456,.16,.035,'triangle',0,662);return;
  }
  if(!values.music)return;
  // A separate, short excerpt of the real score. Never advance the battle's bookmark.
  preview=BattleScore.create(sound,mix.music);
  const end=sound.currentTime+1.65;
  const tick=()=>{
   if(sound.currentTime>=end||sound.state!=='running'||document.hidden)return stopPreview();
   preview.update(game?.side??side,!!game?.night,false);
  };
  previewTimer=setInterval(tick,55);tick();
 }
 function refresh(input){
  const pct=values[input.name]+'%';input.value=values[input.name];
  input.style.setProperty('--level',pct);input.setAttribute('aria-valuetext',pct);
  $(input.id+'Number').textContent=pct;
 }
 function open(){
  if(!['title','factions','pause'].includes(phase))return;
  previous={phase,back:phase==='pause'?modal.querySelector('[data-do^="resume:"]').dataset.do.split(':')[1]:null};
  const rows=Object.entries(names).map(([k,label])=>`<div class="channel">
   <label for="level-${k}">${Ledger.mark(k)}${label}</label>
   <input id="level-${k}" name="${k}" type="range" min="0" max="100" step="1" value="${values[k]}">
   <span aria-hidden="true" id="level-${k}Number"></span></div>`).join('');
  pop('levels',`<small>Sound settings</small><h2>Volume</h2>
   <div class="channels">${rows}</div>
   <button type="button" class="awayToggle" role="switch" aria-checked="${pauseAway}" aria-labelledby="awayLabel"><span id="awayLabel">Pause when away</span><span class="awayState" aria-hidden="true">${pauseAway?'On':'Off'}</span></button>
   <p id="levelsStatus" role="status"></p>
   <div class="row levelButtons">${btn('sound','Mute')}${btn('levelsReset',Ledger.mark('restart')+'Reset','','title="Restore all three levels to 100%"')}${btn('levelsDone','Done','primary')}</div>`);
  const away=modal.querySelector('.awayToggle');
  away.onclick=()=>{
   pauseAway=!pauseAway;
   try{localStorage.setItem(awayStorage,JSON.stringify(pauseAway))}catch{/* This session only. */}
   away.setAttribute('aria-checked',String(pauseAway));
   away.querySelector('.awayState').textContent=pauseAway?'On':'Off';
  };
  for(const input of modal.querySelectorAll('input')){
   refresh(input);
   input.oninput=()=>{values[input.name]=input.valueAsNumber;refresh(input);apply();status()};
   input.onchange=()=>{persist();unlock();sample(input.name)};
  }
  status();$('level-master').focus({preventScroll:true});
 }
 function reset(){
  stopPreview();
  for(const input of modal.querySelectorAll('input')){values[input.name]=100;refresh(input)}
  apply();persist();
 }
 function close(){
  if(phase!=='levels')return;
  stopPreview();
  if(previous.phase==='pause'){
   // Reopen the parent without a frame of simulation or a catch-up tick.
   phase=previous.back;pause();modal.querySelector('[data-do=levels]').focus({preventScroll:true});
  }else{
   resume(previous.phase);screenEl.querySelector('[data-do=levels]').focus({preventScroll:true});
  }
 }
 return {open,close,reset,apply,status,stopPreview,pausesWhenAway:()=>pauseAway};
})();
