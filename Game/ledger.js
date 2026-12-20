// Small etched symbols for actions and roles only. The fighters and portraits stay live in Theatre.
const Ledger=(()=>{
 const etch={
  bolt:'M4 20 20 4m-6 0h6v6M6 7Q17 7 17 18L6 7Zm1 10H3m4 0v4',
  income:'M4 8a8 5 0 1 0 16 0 8 5 0 1 0-16 0Zm0 0v8c0 7 16 7 16 0V8M4 12c0 7 16 7 16 0M10 8l2-1.5L14 8l-2 1.5Z',
  wall:'M12 2 21 6v5c0 5-4 9-9 11-5-2-9-6-9-11V6ZM12 6v11M8 10h8',
  frost:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4m12 14-1-4 4-2M3 13l4 2-1 4M18 5l-1 4 4 2',
  medic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  burst:'m12 2 2.2 6.3L21 6l-4 6 5 4-7-.2L12 22l-2.8-6.2L2 16l5-4-4-6 6.7 2.3Z',
  pierce:'M2 12h20m-6-5 6 5-6 5M5 7l5 5-5 5m6-11 2 2m-2 10 2-2',
  storm:'M7 4h10m-3-3 3 3-3 3M3 12h18m-3-3 3 3-3 3M7 20h10m-3-3 3 3-3 3',
  damage:'M8 13 18 3h3v3L11 16m-6-5 8 8m-5-3-5 5m0-3 3 3',
  time:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 8v5l3 2M9 1h6',
  life:'M12 21 4 13C-2 5 8 1 12 7c4-6 14-2 8 6Z',
  book:'M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15M5 8l4 1m6 0 4-1m-14 4 4 1m6 0 4-1',
  flag:'M5 22V3m0 2c5-5 9 3 16-1l-3 5 3 4c-6 4-11-4-16 1M2 22h7',
  crown:'M4 16 2 6l6 4 4-7 4 7 6-4-2 10Zm1 4h14',
  rally:'M5 21V3m0 1h15l-4 5 4 5H5M9 18h6M9 21h3',
  sell:'M9 5 3 11l6 6m-6-6h12a5 5 0 0 1 0 10H9',
  power:'M14 2 5 14h6l-1 8 9-12h-6Z',
  aim:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-8 0h.1',
  master:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16',
  music:'M9 17V5l12-2v12M9 9l12-2M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Zm12-2a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
  effects:'M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4',
  sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  leave:'M12 3H4v18h8m-2-9h12m-5-5 5 5-5 5',
  restart:'M4 10a8.5 8.5 0 1 1 1 7M3 4v7h7',
  dispatch:'M6 5h14a2 2 0 0 0-4 0v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3h8a3 3 0 0 0 3 3M6 18V5a2 2 0 0 1 2-2h10M9 9h4m-4 4h4M16 7h5V5',
  close:'M5 5l14 14M19 5 5 19'
 };
 function mark(k){return `<svg class="etch ${k}Mark" aria-hidden="true" viewBox="0 0 24 24"><path d="${etch[k]}"/></svg>`}
 const fact=(kind,value)=>`<span>${mark(kind)}${value}</span>`;
 function markup(b){
  // Each leg represents one authored wave, not an arbitrary percentage of the timer.
  const counts=b.formations.map((_,i)=>b.plan.filter(p=>p.w===i+1).length);
  const route=counts.map(n=>`<i class="waveLeg" data-count="${n}"><i></i></i>`).join('');
  return `<div class="fieldNotes" style="--livery:${cloth[b.side]}">
   <div class="noteTitle"><span class="insignia" aria-hidden="true"></span><strong id="unitName"></strong><span id="unitJob"></span></div>
   <div id="tip" aria-live="polite" aria-atomic="true"></div>
   ${btn('insight','','moreInfo','aria-haspopup="dialog" aria-controls="modal"')}
   <div class="track"><div class="waveHead"><span>${mark('flag')}${modeName(b.difficulty)}</span><span id="waves"></span></div>
    <div class="march" role="progressbar" aria-label="Wave arrivals" aria-valuemin="0" aria-valuemax="${b.plan.length}"><div class="legs">${route}</div>${mark('crown')}</div>
   </div></div>`
 }
 function select(a){
  const card=screenEl.querySelector('.fieldNotes'),action=card.querySelector('.moreInfo');
  const role=a?a[2]:'sell';
  card.dataset.role=role;card.querySelector('.insignia').innerHTML=mark(role);
  $('unitName').textContent=a?a[1]:'Sell';$('unitJob').textContent=a?jobNames[role]:'Half refund';
  if(a){
   const [,,,,hp,dmg,cd]=a,earning=role==='income',healing=role==='medic';
   const how=earning?`Earns ${currency[side]} · No attack`:Insight.purpose(role);
   const output=earning?fact('income',`Oldest +${collectorPay.lead}, others +${collectorPay.extra}`):fact(healing?'medic':'damage',healing?`+${dmg} healing`:`${dmg} ${role==='wall'?'melee':'damage'}`);
   $('tip').innerHTML=`<span class="ledgerEffect">${how}</span><span class="ledgerStats">${output}${fact('time',`Every ${cd}s`)}${fact('life',`${hp} HP`)}</span>`;
  }else $('tip').innerHTML='<span class="ledgerEffect">Tap a defender to sell</span>';
  action.dataset.do=a?'insight':'cancelSale';action.innerHTML=mark(a?'book':'close')+(a?'Details':'Cancel');
  action.title=a?'Tower details (I)':'Cancel sale';action.setAttribute('aria-label',a?'Details: '+names[a[0]]:'Cancel sale');
  if(a)action.setAttribute('aria-haspopup','dialog');else action.removeAttribute('aria-haspopup');
  Keys.decorate();
 }
 function progress(b){
  const track=screenEl.querySelector('.march');
  if(track.getAttribute('aria-valuenow')===String(b.next))return;
  let n=b.next;track.setAttribute('aria-valuenow',b.next);
  const label=b.wave?`Wave ${b.wave} / ${b.waves}`:`${b.waves} waves`;
  if($('waves').textContent!==label)$('waves').textContent=label;
  track.setAttribute('aria-valuetext',`${label}, ${b.next} of ${b.plan.length} arrivals`);
  for(const leg of track.querySelectorAll('.waveLeg')){
   const total=Number(leg.dataset.count),fraction=Math.min(1,Math.max(0,n/total));
   leg.classList.toggle('passed',fraction===1);leg.classList.toggle('current',fraction>0&&fraction<1);
   leg.firstElementChild.style.transform=`scaleX(${fraction})`;n-=total;
  }
  track.classList.toggle('siege',b.wave===b.waves);
 }
 return Object.freeze({markup,select,progress,mark,fact});
})();
