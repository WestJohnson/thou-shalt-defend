/* The Unpaid Tithe — live Order camera and timing study, not a game renderer.
 * Pass THREE, a GLTFLoader, and the three verified Mobile ArrayBuffers to open().
 * No material overrides, vertex edits, surrogate art or changes to the source rigs.
 * +Y up, models face +Z; positive rotation about Y turns toward screen right.
 */
(() => {
  'use strict';
  const rad = Math.PI / 180;
  const IDS = [5, 6, 4];
  const yaw = {5:22, 6:22, 4:22};
  const elevation = 16;
  // Stage time is relative to the simulation event, not to the cooldown reset.
  // Raw clip keys: frames 1, 8, 14, 16 (release), 22, 29, 37 inclusive at 30 Hz.
  const beats = [-.24, -.125, -.06, 0, .095, .205, .32];
  const clipKeys = [0, 7, 13, 15, 21, 28, 36].map(frame => frame / 30);
  function attackSeconds(offset) {
    if (offset < beats[0] || offset > beats[beats.length-1]) return null;
    for (let j=1; j<beats.length; j++) {
      if (offset > beats[j]) continue;
      const a = (offset-beats[j-1])/(beats[j]-beats[j-1]);
      return clipKeys[j-1] + a*(clipKeys[j]-clipKeys[j-1]);
    }
    return null;
  }

  // Linear HDR illumination only. The bright windows in the sky give the
  // original high-metalness gold something to reflect. No environment geometry.
  function lighting(T, scene, renderer) {
    const w=256, h=128, pixels = new Uint16Array(w*h*4);
    const windows=[
      [-.72,.46,.52, 24, [4.5,3.45,2.1]],
      [.78,.16,.60, 55, [1.95,2.4,3.4]],
      [.27,.53,-.80, 18, [4.8,2.6,1.16]],
      [-.42,-.27,.87, 28, [1.08,.62,.32]]
    ];
    for(let j=0; j<h; j++) for(let i=0; i<w; i++) {
      const lon=((i+.5)/w-.5)*Math.PI*2, lat=((j+.5)/h-.5)*Math.PI;
      const x=Math.cos(lat)*Math.cos(lon), y=Math.sin(lat), z=Math.cos(lat)*Math.sin(lon);
      const color=y>0 ? [.22+.45*y,.225+.54*y,.29+.78*y] : [.11,.07,.084];
      for(const [a,b,c,falloff,light] of windows){
        const power=Math.max(0,(a*x+b*y+c*z)/Math.hypot(a,b,c))**falloff;
        for(let k=0;k<3;k++) color[k]+=light[k]*power;
      }
      const offset=4*(i+j*w);
      for(let k=0;k<4;k++) pixels[offset+k]=T.DataUtils.toHalfFloat(k===3 ? 1 : color[k]);
    }
    const sky=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
    sky.mapping=T.EquirectangularReflectionMapping;
    sky.colorSpace=T.LinearSRGBColorSpace;
    sky.needsUpdate=true;
    const pmrem=new T.PMREMGenerator(renderer);
    const reflected=pmrem.fromEquirectangular(sky);
    pmrem.dispose(); sky.dispose();
    scene.environment=reflected.texture;
    scene.environmentIntensity=.89;
    scene.add(new T.HemisphereLight(0xffeed4,0xa2ace7,.65));
    for (const [color,intensity,x,y,z] of [
      [0xffe2ad,2.48,-4,5,4], [0xafd9ff,1.11,4,1,3], [0xffbf73,3.6,2,4,-4]
    ]) {
      const light=new T.DirectionalLight(color,intensity);
      light.position.set(x,y,z);scene.add(light);
    }
    return reflected;
  }

  // Both authored actions bind every bone. Keep them paused and evaluate the
  // desired point in the source clips, including the final key without looping.
  function bind(T, id, gltf) {
    const root=gltf.scene, mixer=new T.AnimationMixer(root), clips={}, actions={};
    const meshes=[], boneSet=new Set();
    root.traverse(node=>{
      if(node.isBone) boneSet.add(node.name);
      if(!node.isMesh) return;
      if(!node.isSkinnedMesh || !node.material.isMeshStandardMaterial || !node.material.map)
        throw Error(`Order ${id}: expected textured native skinned meshes`);
      meshes.push(node);
    });
    if(!meshes.length || !boneSet.has('Root'))throw Error(`Empty Order rig ${id}`);
    for (const name of ['Idle','Attack']) {
      const clip=T.AnimationClip.findByName(gltf.animations,name);
      if(!clip || !clip.tracks.every(track=>boneSet.has(track.name.split('.')[0])))
        throw Error(`Order ${id}: missing or unbound ${name}`);
      clips[name]=clip;
      const a=mixer.clipAction(clip);
      a.setLoop(T.LoopOnce,1); a.clampWhenFinished=true; a.play(); a.paused=true;
      actions[name]=a;
    }
    // The GLBs retain Blender's first frame (1/30), not time zero. Source
    // frame 16 is 16/30 in the loader, .5 s relative to that initial key.
    const start=name=>Math.min(...clips[name].tracks.map(t=>t.times[0]));
    const idleOrigin=start('Idle'), attackOrigin=start('Attack');
    const idleSpan=clips.Idle.duration-idleOrigin;
    // Bonk's ring is skinned to Head, not to a separate Halo control. Echo
    // the force through the neck; never detach the ring or invent a new one.
    // The raw sample path stays untouched so the two takes can be compared.
    const accent=id===4 ? ['Spine','Arm-1','Arm1','Grip1','Head'].map(name=>{
      const bone=root.getObjectByName(name);
      if(!bone?.isBone)throw Error(`Missing Bonk control: ${name}`);
      return {bone,raw:new T.Quaternion()};
    }) : null;
    const q=new T.Quaternion(), yAxis=new T.Vector3(0,1,0);
    let layered=false;
    function perform(delta){
      if(!accent)return;
      const bump=(at,pre,post)=>{
        const u=(delta-at)/(delta<at?pre:post);
        return Math.abs(u)>=1 ? 0 : .5+.5*Math.cos(Math.PI*u);
      };
      const wind=bump(-.06,.18,.06),drive=bump(0,.065,.17),settle=bump(.18,.10,.14);
      const nod=bump(.063,.063,.091),echo=bump(.184,.084,.112);
      for(const c of accent)c.raw.copy(c.bone.quaternion);
      const [torso,near,far,book,head]=accent.map(c=>c.bone);
      torso.rotateZ(.092*wind-.175*drive+.047*settle);
      near.quaternion.premultiply(q.setFromAxisAngle(yAxis,-.205-.165*drive));
      far.quaternion.premultiply(q.setFromAxisAngle(yAxis,.11-.19*wind+.43*drive));
      book.rotateY(.19*wind-.53*drive);
      head.rotateX(-.11-.19*drive+.105*nod-.056*echo);
      head.rotateZ(-.037*wind+.16*drive-.105*nod+.055*echo);
      root.updateMatrixWorld(true); layered=true;
    }
    function sample(name, seconds, blend=1, idleTime=0) {
      // PropertyMixer only writes changed channels. Undo the optional accent
      // before evaluating even when the caller replays the same paused time.
      if(layered){for(const c of accent)c.bone.quaternion.copy(c.raw);layered=false;}
      if(!actions[name])throw Error(`No ${name} in Order ${id}`);
      const attackWeight=name==='Attack'?blend:0;
      actions.Idle.time=Math.min(clips.Idle.duration,idleOrigin+(name==='Idle'?seconds:idleTime));
      actions.Attack.time=Math.min(clips.Attack.duration,attackOrigin+(name==='Attack'?seconds:0));
      actions.Idle.setEffectiveWeight(1-attackWeight);
      actions.Attack.setEffectiveWeight(attackWeight);
      mixer.update(0);
      root.updateMatrixWorld(true);
    }
    function playAt(clock, eventTime) {
      const idle=(clock+id*.271)%idleSpan;
      const delta=clock-eventTime, t=attackSeconds(delta);
      if (t===null) {sample('Idle',idle);perform(delta);return 'Idle';}
      const w=Math.min(1,(delta-beats[0])/.055,(beats[beats.length-1]-delta)/.065);
      sample('Attack',t,w*w*(3-2*w),idle);perform(delta);
      return 'Attack';
    }
    sample('Idle',0);
    return {id,root,meshes,clips,boneSet,mixer,sample,playAt,actions};
  }

  async function open(T, loader, buffers) {
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.04;
    renderer.setClearColor(0x000000,0);
    const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.01,200);
    const reflected=lighting(T,scene,renderer), actors={};
    for (const id of IDS) {
      if(!(buffers[id] instanceof ArrayBuffer))throw Error(`Missing Mobile GLB ${id}`);
      const g=await loader.parseAsync(buffers[id],'');
      actors[id]=bind(T,id,g);
      scene.add(actors[id].root);
    }
    // Extents in projected metres relative to the ground root, viewing along
    // -Z from above. positive 'top' is above the origin. No per-frame recenter.
    function view(degrees, width, height, left, right, top, bottom) {
      const p=degrees*rad;
      camera.position.set(0,50*Math.sin(p),50*Math.cos(p));camera.lookAt(0,0,0);
      Object.assign(camera,{left,right,top,bottom});camera.updateProjectionMatrix();camera.updateMatrixWorld();
      if(renderer.domElement.width!==width || renderer.domElement.height!==height)renderer.setSize(width,height,false);
    }
    function solo(id, heading=yaw[id], pitch=elevation, size=360, frame=null) {
      for(const k of IDS) actors[k].root.visible=k===id;
      const root=actors[id].root;
      root.rotation.y=heading*rad;root.position.set(0,0,0);root.scale.setScalar(1);
      const f=frame||{left:-1.8,right:1.8,top:2.6,bottom:-1};
      view(pitch,size,size,f.left,f.right,f.top,f.bottom);
      return actors[id];
    }
    function row(frames, cell=96, dpr=2) {
      // One camera and lighting rig. Roots share a real ground plane at y=0.
      // Reserve enough depth below the root to include the nearest footprint.
      const base=Math.max(...IDS.map(i=>-frames[i].bottom/frames[i].span));
      const outer=1.06;
      view(elevation,cell*dpr*3,cell*dpr, -1.5*outer,1.5*outer,outer-base-.02,-base-.02);
      IDS.forEach((id,k)=>{
        const r=actors[id].root;r.visible=true;
        r.rotation.y=yaw[id]*rad;r.position.set((k-1)*outer,0,0);r.scale.setScalar(1/frames[id].span);
      });
    }
    function render(){renderer.render(scene,camera);}
    function dispose(){
      const resources=new Set();
      for(const unit of Object.values(actors)){
        unit.mixer.stopAllAction();unit.mixer.uncacheRoot(unit.root);
        for(const n of unit.meshes){
          resources.add(n.geometry);resources.add(n.skeleton);resources.add(n.material);
          for(const value of Object.values(n.material))if(value?.isTexture)resources.add(value);
        }
      }
      for(const r of resources)r.dispose();
      scene.environment=null;reflected.dispose();renderer.dispose();
    }
    return {actors,scene,camera,renderer,solo,row,render,dispose};
  }
  window.RaidArt=window.RaidArt||{};
  window.RaidArt.order={bind,open,yaw,elevation,ids:IDS,beats,clipKeys,attackSeconds};
})();
