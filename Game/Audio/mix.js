// One output for the native host, desktop speakers and the QA recording.
// Decode only combatants in the current chapter. Use the baked resonator layer alongside live synthesis.
function createMix(ctx){
 const master=ctx.createGain(),limit=ctx.createDynamicsCompressor(),output=ctx.createGain();
 const music=ctx.createGain(),effects=ctx.createGain();
 master.gain.value=2.65;limit.threshold.value=-9;limit.knee.value=6;limit.ratio.value=10;
 // Trim the two channels before limiting. Master goes last so the limiter never lifts a quiet setting.
 limit.attack.value=.003;limit.release.value=.14;music.connect(master);effects.connect(master);
 master.connect(limit);limit.connect(output);output.connect(ctx.destination);
 function setLevels(levels){
  for(const [channel,level] of [[output,levels.master],[music,levels.music],[effects,levels.effects]]){
   const now=ctx.currentTime,parameter=channel.gain;
   if(now===0){parameter.value=level/100;continue}
   const current=parameter.value;parameter.cancelScheduledValues(now);parameter.setValueAtTime(current,now);
   parameter.linearRampToValueAtTime(level/100,now+.018);
  }
 }
 const clips=new Map(),recent=new Map();let group,theme,position,nextShot=0,alternate=0;
 function bus(){if(!group){group=ctx.createGain();group.connect(effects)}return group}
 async function load(id){
  const text=document.getElementById('cue'+id).textContent;
  const buffer=await ctx.decodeAudioData(Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer);
  // Align the first transient to contact. Match active RMS but bound sharp peaks.
  const samples=buffer.getChannelData(0);let peak=0,energy=0;
  for(const x of samples)peak=Math.max(peak,Math.abs(x));
  if(!peak)throw Error('Empty cue '+id);
  const first=Math.max(0,samples.findIndex(v=>Math.abs(v)>=peak*.06)-Math.floor(buffer.sampleRate*.003));
  for(let i=first;i<samples.length;i++)energy+=samples[i]**2;
  const gain=Math.min(.18/peak,.013/Math.sqrt(energy/(samples.length-first)));
  return {buffer,offset:first/buffer.sampleRate,gain};
 }
 async function prepare(b){
  const ids=new Set([...b.deck.map(t=>t[0]),...b.plan.map(p=>p.id)]);
  for(const id of clips.keys())if(!ids.has(id))clips.delete(id);
  await Promise.all([...ids].map(async id=>{
   if(!clips.has(id))clips.set(id,load(id));
   const pending=clips.get(id);
   try{const clip=await pending;if(clips.get(id)===pending)clips.set(id,clip)}
   catch(e){clips.delete(id);console.warn('Unit sound unavailable',id,e.message)}
  }));
 }
 function cue({actorId:id,kind,x}){
  if(id===undefined||ctx.state!=='running')return;
  const t=ctx.currentTime,key=id+':'+kind;
  if(t<(recent.get(key)??0))return;
  const shot=kind==='shot'||kind==='enemyHit';
  if(shot&&id!==4&&t<nextShot)return;
  if(shot)nextShot=t+.065;
  recent.set(key,t+(shot?.22:.12));
  const clip=clips.get(id),pan=ctx.createStereoPanner();
  pan.pan.value=Math.max(-.46,Math.min(.46,(x-4)*.12));pan.connect(bus());
  UnitSfx.play(ctx,pan,id,kind,t);
  if(!clip?.buffer||kind==='kill'||kind==='fall')return;
  const source=ctx.createBufferSource(),env=ctx.createGain();source.buffer=clip.buffer;
  const pitch=kind==='arrival'?.88:kind==='enemyHit'?.95:kind==='place'?1.05:1;
  const rate=pitch+((alternate++%3)-1)*.028;source.playbackRate.value=rate;
  const duration=Math.min((clip.buffer.duration-clip.offset)/rate,shot?.42:kind==='gain'?.48:.76);
  const gain=clip.gain*(shot&&id!==4?.63:kind==='arrival'?.78:1);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain,t+.002);
  env.gain.setValueAtTime(gain,t+duration*.58);env.gain.linearRampToValueAtTime(0,t+duration);
  source.connect(env);env.connect(pan);source.start(t,clip.offset);source.stop(t+duration);
 }
 function update(b){
  if(!theme)theme=BattleScore.create(ctx,music,position);
  theme.update(b.side,b.night,b.wave===b.waves);
 }
 function stop(preserve=false){
  if(theme)position=theme.stop();
  if(!preserve)position=null;
  theme=null;recent.clear();nextShot=0;
  if(!group)return;
  const old=group;group=null;
  old.gain.setTargetAtTime(0,ctx.currentTime,.006);
  setTimeout(()=>old.disconnect(),55);
 }
 return {effects,music,output,setLevels,prepare,cue,update,stop};
}
