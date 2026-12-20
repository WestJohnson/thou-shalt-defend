// One transparent WebGL2 world, in logical screen units. No image-based actors.
const Theatre=(()=>{
 const {T,GLTFLoader,clone,RoomEnvironment}=window.Engine;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,1,12000);
 cam.position.z=6000;
 const hemi=new T.HemisphereLight(0xfff3de,0xa5b8de,1.68);
 const sun=new T.DirectionalLight(0xffe3ac,2.6),rim=new T.DirectionalLight(0x9defff,3.1);
 sun.position.set(-4,7,5);rim.position.set(4,4,-4);scene.add(hemi,sun,rim);
 const cache=new Map(),actors=new Map(),seen=new Map(),loader=new GLTFLoader();
 const temp=new T.Vector3(),spin=new T.Quaternion(),axis=new T.Vector3(1,0,0);
 let gpu,target,pass,quad,epoch=0,loading=false,width=0,height=0,night=false,draws=0,tris=0;
 const canvas=document.getElementById('actors');
 const fit=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
 function boot(){
  gpu=new T.WebGLRenderer({canvas,alpha:true,powerPreference:'high-performance',premultipliedAlpha:false});
  gpu.setClearColor(0,0);gpu.info.autoReset=false;
  const pm=new T.PMREMGenerator(gpu),room=new RoomEnvironment();
  scene.environment=pm.fromScene(room,.04).texture;scene.environmentIntensity=.69;room.dispose();pm.dispose();
  target=new T.WebGLRenderTarget(1,1,{samples:4,depthBuffer:true});
  pass=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{pic:{value:target.texture},stepPx:{value:new T.Vector2()}},
   vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform sampler2D pic;uniform vec2 stepPx;varying vec2 uv0;
   void main(){vec2 u=uv0;vec4 a=texture2D(pic,u);float edge=0.;
    for(int j=0;j<8;j++){float t=float(j)*.78539816;edge=max(edge,texture2D(pic,u+stepPx*vec2(cos(t),sin(t))).a);}
    float alpha=max(a.a,edge*.97); if(alpha<.005)discard;
    vec3 c=a.rgb/max(.001,a.a); float l=dot(c,vec3(.22,.68,.10));
    c=max(vec3(0.),mix(vec3(l),c,1.18));
    c=pow(c,vec3(.88));c=mix(vec3(.022,.009,.026),c,a.a/alpha);
    gl_FragColor=vec4(c,alpha);
    #include <colorspace_fragment>
   }`});
  quad=new T.Mesh(new T.PlaneGeometry(2,2),pass);quad.frustumCulled=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.suspendBattle?.();document.getElementById('loading').hidden=false;document.getElementById('loading').textContent='3D context lost. Reopen to restore your campaign.'});
 }
 async function decode(id){
  const m=catalog[id];if(!m)throw Error('No Mobile edition for '+(names[id]||id));
  const bytes=Uint8Array.from(atob(document.getElementById('glb'+id).textContent),ch=>ch.charCodeAt(0));
  const d=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),v=>v.toString(16).padStart(2,'0')).join('');
  if(sha!==m.sha256)throw Error('Model integrity: '+m.name);
  const g=await loader.parseAsync(d,'');
  g.scene.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(g.scene,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const textures=new Set(),joints=new Set(),mats=new Set();
  g.scene.traverse(o=>{if(!o.isMesh)return;for(const b of o.skeleton?.bones||[])joints.add(b);
   for(const mat of [].concat(o.material)){mats.add(mat);for(const v of Object.values(mat))if(v?.isTexture)textures.add(v)}
  });
  if(!textures.size||!g.animations.length||!!m.skins!==!!joints.size||size.y<=0)throw Error('Incomplete GLB: '+m.name);
  return {id,g,sha,size,center,base:box.min.y,textures,mats,joints:joints.size};
 }
 function unload(src){src.g.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.skeleton?.dispose()}});src.mats.forEach(m=>m.dispose());src.textures.forEach(t=>{t.dispose();t.source?.data?.close?.()})}
 function detach(a){scene.remove(a.root);a.mixer?.stopAllAction();a.mixer?.uncacheRoot(a.rig);a.grove?.dispose();a.private.forEach(m=>m.dispose());a.bones.forEach(s=>s.dispose())}
 async function enter(ids){
  const mine=++epoch;loading=true;
  if(!gpu)boot();for(const a of actors.values())detach(a);actors.clear();seen.clear();gpu.clear();
  const keep=new Set(ids);
  for(const [id,s] of cache)if(!keep.has(id)){unload(s);cache.delete(id)}
  const todo=[...keep].filter(id=>!cache.has(id));
  async function next(){while(todo.length&&mine===epoch){const id=todo.shift(),src=await decode(id);if(mine!==epoch){unload(src);return}cache.set(id,src)}}
  await Promise.all([next(),next(),next()]);if(mine!==epoch)return false;loading=false;return true;
 }
 function viewport(w,h,dark){
  if(!gpu)return;
  if(width!==w||height!==h){width=w;height=h;
   const dpr=Math.min(2.5,Math.max(1.5,devicePixelRatio),2200/w),rw=Math.round(w*dpr),rh=Math.round(h*dpr);
   gpu.setSize(rw,rh,false);target.setSize(rw,rh);pass.uniforms.stepPx.value.set(Math.max(.93,h/395)/w,Math.max(.93,h/395)/h);
   cam.right=w;cam.top=h;cam.updateProjectionMatrix();
  }
  if(dark!==night){night=dark;sun.color.set(dark?0xc5dcff:0xffe3ac);hemi.color.set(dark?0xc0d4ff:0xfff3de);rim.color.set(dark?0xffb458:0x9defff);rim.intensity=dark?4.5:3.1;scene.environmentIntensity=dark?.57:.69}
  for(const a of actors.values()){a.active=false;a.draws=0}
 }
 function create(key,id){
  const src=cache.get(id);if(!src)throw Error('Unloaded model: '+(catalog[id]?.name||id));
  // A Rank 2 edition is the same rig with added parts: drive it with its original's
  // code path and frame it by the original's body so the new parts read as extra height.
  const base=catalog[id].base??id,ref=cache.get(base)||src;
  const root=new T.Group(),yaw=new T.Group(),rig=clone(src.g.scene);root.add(yaw);yaw.add(rig);scene.add(root);
  const clips=src.g.animations,unit=key.row!=null,model={scene:rig,animations:clips};
  const a={src,ref,base,root,yaw,rig,key,private:[],bones:new Set(),offsets:[],halo:{value:0},draws:0};
  if(unit&&base>=15&&base<30){
   // Retain Grove's measured IK space, but the board owns projection and placement.
   a.grove=RaidArt.grove.rig(T,base,model);yaw.add(rig);
  }else if(unit&&key.uid==null&&RaidArt.order.ids.includes(base)){
   a.order=RaidArt.order.bind(T,base,model);a.mixer=a.order.mixer;
  }else{
   a.mixer=new T.AnimationMixer(rig);
   a.idle=a.mixer.clipAction(clips.find(c=>c.name==='Idle')||clips[0]).play();
   a.action=a.mixer.clipAction(clips.find(c=>c.name==='Attack')||clips[0]).play();
  }
  rig.position.set(-ref.center.x,-ref.base,-ref.center.z);
  rig.traverse(o=>{
   if(o.isBone&&/^(Haunch|Hock|Thigh|Calf|Boot|Sleeve|Arm|Beard|Tail|Head|Spine|Chest|Train|Brow)/.test(o.name))a.offsets.push([o,o.quaternion.clone()]);
   if(!o.isMesh)return;
   o.frustumCulled=false;if(o.skeleton)a.bones.add(o.skeleton);
   o.onBeforeRender=()=>{a.draws++};
   // Preserve Verdigris pigment and ORM maps. A grazing key picks out antlers,
   // beard and raised arms against the shaded lanes without lifting the black point.
   if(base>=15&&base<30&&o.material.name==='Verdigris'){
    const mat=o.material=o.material.clone();a.private.push(mat);
    mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float contour=1.0-max(dot(normal,normalize(vViewPosition)),0.0);
     float dawn=max(dot(normal,normalize(vec3(-.55,.8,.14))),0.0);
     outgoingLight += contour*contour*vec3(.32,.51,.67)*(.14+.64*max(normal.y,0.0));
     outgoingLight += dawn*dawn*(.82*diffuseColor.rgb+.145*contour)*vec3(1.0,.73,.43);
     #include <opaque_fragment>`)};
    mat.customProgramCacheKey=()=> 'grove-grazing-key';
   }
   // The actual halo shares Head skin weights with the face. Restrict the spring to its gold vertices.
   if(base===4&&['gold','light'].includes(o.material.name)){
    const mat=o.material=o.material.clone();a.private.push(mat);
    mat.onBeforeCompile=s=>{s.uniforms.halo=a.halo;s.vertexShader='uniform float halo;\n'+s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
      if(position.y>1.87){transformed.y+=halo*(1.+position.x*1.45);transformed.x-=halo*.44;}`)};
    mat.customProgramCacheKey=()=> 'bonk-halo';
   }
  });actors.set(key,a);return a;
 }
 function animate(a,clock,action,step,walk,hurt){
  // Undo the previous additive pose before the mixer, including static tracks.
  for(const [joint,q] of a.offsets)joint.quaternion.copy(q);
  const {idle,action:attack}=a,full=attack!==idle,peak=a.base>=15&&a.base<30?.25:.42;
  const attacking=action>=0,progress=action<.32?peak*action/.32:peak+(1-peak)*(action-.32)/.68;
  const weight=attacking?fit(Math.min(action*10,(1-action)*6)):0;
  idle.time=clock%idle.getClip().duration;idle.weight=1;
  if(full){attack.time=fit(progress)*attack.getClip().duration;attack.weight=weight;idle.weight=1-weight}
  else if(attacking)idle.time=fit(progress)*idle.getClip().duration;
  a.mixer.update(0);a.clip=weight>.01?attack:idle;
  for(const [b,q] of a.offsets){q.copy(b.quaternion);const n=b.name;
   const sign=n.includes('-1')?-1:1,phase=step+(sign<0?Math.PI:0),s=Math.sin(phase),lift=Math.max(0,Math.cos(phase));let r=0;
   if(n.startsWith('Haunch')||n.startsWith('Hock')){
    const p=step+(n.startsWith('Haunch-')||n.startsWith('Hock-')?Math.PI:0)+(n.endsWith('_1')?Math.PI:0);
    r=walk*(n.startsWith('Haunch')?.36*Math.sin(p):-.49*Math.max(0,Math.cos(p)));
   }else if(/^Thigh/.test(n))r=walk*s*.32;
   else if(/^Calf/.test(n))r=-walk*lift*.46;
   else if(/^Boot/.test(n))r=walk*(lift*.19-s*.1);
   else if(/^(Arm|Sleeve)/.test(n))r=-walk*s*.16;
   else if(n==='Head')r=walk*.05*Math.sin(step*2)-hurt*.2;
   else if(n==='Tail'||n==='Beard')r=walk*.18*Math.cos(step*2);
   else if(n==='Spine'||n==='Chest')r=-hurt*.14;
   if(r)b.quaternion.multiply(spin.setFromAxisAngle(axis,r));
   if(n==='Spine'&&a.lean)b.rotateZ(-a.lean*.21);
  }
 }
 function put(key,id,x,y,h,maxW,opts={}){
  let a=actors.get(key);
  // Promotion swaps the live model in place; the tower keeps its key, lane and state.
  if(a&&a.src.id!==id){detach(a);actors.delete(key);a=null}
  a||=create(key,id);const {size}=a.ref;
  const {angle=a.grove?.yaw??.48,pitch=a.grove?.pitch??.16,kind='unit',clock=0,action=-1,step=0,walk=0,hurt=0,tilt=0,scale=1,dy=0,spring=0}=opts;
  a.active=true;a.kind=kind;a.x=x;a.halo.value=spring;a.lean=opts.lean||0;
  if(a.grove){
   const fire=action<0?-1:action<.32?action/.32*.38:.38+(action-.32)/.68*.62;
   a.grove.pose({phase:step,walk,fire,reaction:opts.reaction,defeat:opts.defeat});
   a.clipName=a.grove.sampled.name;a.clipTime=a.grove.sampled.time;
  }else if(a.order){
   a.clipName=a.order.playAt(clock,clock-opts.delta);a.clipTime=a.order.actions[a.clipName].time;
  }else{
   animate(a,clock,action,step,walk,hurt);a.clipName=a.clip.getClip().name;a.clipTime=a.clip.time;
  }
  a.root.rotation.set(pitch,0,tilt,'ZXY');a.yaw.rotation.y=angle;
  // Use the full projected box of wide facades. A max-axis estimate clips the nearer corner.
  const sx=size.x*Math.abs(Math.cos(angle)),sz=size.z*Math.abs(Math.sin(angle));
  const footprint=kind==='landmark'?sx+sz:Math.max(sx,sz)*1.03;
  const k=Math.min(h/size.y,maxW/footprint)*scale;a.root.scale.setScalar(k);if(a.grove&&kind==='invader')a.root.scale.x=-k;
  a.drawHeight=k*size.y;a.drawWidth=k*footprint;
  // Wide prizes can be much shorter than the seal. Keep combat feet grounded.
  a.y=opts.centerInFrame?y-(h-a.drawHeight)/2:y;
  a.root.position.set(x,height-a.y+dy,kind==='card'?2200:kind==='landmark'?-900:a.y*1.1);
  return a;
 }
 function finish(){
  if(loading)return;
  for(const [key,a] of actors)if(!a.active){detach(a);actors.delete(key)}
  gpu.info.reset();gpu.setRenderTarget(target);gpu.render(scene,cam);draws=gpu.info.render.calls;tris=gpu.info.render.triangles;
  gpu.setRenderTarget(null);gpu.render(quad,cam);
  for(const a of actors.values())if(a.draws){const key=a.kind+':'+a.src.id;let clips=seen.get(key);if(!clips){clips=new Set();seen.set(key,clips)}clips.add(a.clipName)}
 }
 function report(){return {draws,triangles:tris,backing:[canvas.width,canvas.height],loaded:[...cache.keys()],played:Object.fromEntries([...seen].map(([k,s])=>[k,[...s]])),actors:[...actors.values()].map(a=>{
  const s=a.src;return {kind:a.kind,id:s.id,base:a.base,rank:catalog[s.id].rank||1,name:catalog[s.id].name,source:catalog[s.id].path,sha256:s.sha,clip:a.clipName,seconds:a.clipTime,row:a.key.row,hp:a.key.hp,pose:a.rig.getObjectByName('Head')?.quaternion.toArray(),joints:s.joints,textures:s.textures.size,materials:s.mats.size,draws:a.draws,x:a.x,y:a.y,h:a.drawHeight,halo:a.halo.value,lean:a.lean,head:a.rig.getObjectByName('Head')?.getWorldPosition(temp).toArray()}
 })}}
 return {enter,viewport,put,finish,report};
})();
