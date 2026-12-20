/* The Grove — live, deterministic posing of the Atelier Verdigris rigs.
 * Shared-scene motion study, only for Mobile Lane.glb assets:
 *   const actor = RaidArt.grove.rig(THREE, id, gltf); // owned scene or SkeletonUtils.clone
 *   scene.add(actor.root); actor.pose({phase, walk, fire, reaction, defeat});
 *   // orthographic camera looking down -Z. root = ground anchor, +Y up, 120 units/cell.
 *   // phase radians; walk weight 0..1; fire/reaction/defeat normalized, -1 inactive.
 *   // mirror root.scale.x for opponents. No renderer, clock or lights created by rig().
 *   actor.dispose(); // detaches; loader retains ownership of source geometry + maps
 * Actor anchors after pose(): actor.anchor('muzzle' | 'aim' | 'feet', new THREE.Vector3())
 * returns a world position. +X faces right. Authored glTF is Y-up, facing +Z.
 * No network, source assets, pose images or game state stored in this script.
 */
(() => {
  'use strict';
  const {sin, cos, PI, min, max, sqrt} = Math, TAU=2*PI, deg=PI/180;
  const smooth = t => (t=max(0,min(1,t)), t*t*(3-2*t));
  const pulse = (t,a,b,c) => smooth((t-a)/(b-a))*smooth((c-t)/(c-b));
  // name, facing, overhead, units per metre, screen compensation X/Y, rig family. Framing never follows the current pose.
  const plates = {
    15:['Thorn Regent',             26, 5,40.5, 0,  1,1],
    16:['The Wolfbound',            48, 6,46,  -8,  2,1],
    17:['Mildly Intoxicated Druid', 42, 5,56.5,-9,  0,1],
    18:['Angry Goat',               60, 9,54,  -4,  6,2],
    19:['Sacred Goat',              47, 8,50,  -1,  4,2],
    20:['Sacred Oak',               14, 5,40,   0,  3,3],
    21:['Bog Witch',                37, 4,43.5,-6,  2,1],
    22:['Runestone',                16, 8,48,   0,  3,3],
    23:['Mushroom Shaman',          31, 6,64,  -7,  3,1],
    24:['Wicker Giant',             25, 6,40,   0,  2,4],
    25:['Forest Nymph',             26, 5,51,  -5,  2,1],
    26:['Werewolf',                 49, 7,46,   1,  3,5],
    27:['Possessed Scarecrow',      32, 4,40,   0,  2,6],
    28:['Thunder God',              42, 6,42,  -7,  3,1],
    29:['Unreasonably Large Boar',  59, 9,53,  -5,  6,2]
  };

  function rig(T,id,gltf){
    const [name,yaw,pitch,scale,offsetX,offsetY,kind]=plates[id];
    const source=gltf.scene;
    let skin;
    source.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
    if(!skin || skin.material.name!=='Verdigris' || !skin.material.isMeshStandardMaterial || !skin.material.map || !skin.material.roughnessMap || skin.name!==name.replace(/ /g,'_'))
      throw Error(`Expected Atelier/Grove/${name} Verdigris rig, got ${skin?.name}`);
    const bones=Object.fromEntries(skin.skeleton.bones.map(b=>[b.name,b]));
    const root=new T.Group(), view=new T.Group();
    root.name='Grove / '+name; root.add(view); view.add(source);
    view.rotation.set(pitch*deg,yaw*deg,0,'XYZ');
    view.scale.setScalar(scale); view.position.set(offsetX,offsetY,0);
    const wasCulled=skin.frustumCulled;
    skin.frustumCulled=false; // bind-pose bounds exclude raised weapons

    // Each baked clip keys every controller. Sampling its native interpolants
    // directly prevents AnimationMixer's unchanged-track cache from retaining
    // any additive pose on repeated or out-of-order shot samples.
    const sampled={name:'Idle',time:0};
    function sampler(label){
      const clip=gltf.animations.find(c=>c.name===label);
      if(!clip)throw Error(name+' missing '+label);
      const tracks=clip.tracks.map(t=>{
        const [joint,channel]=t.name.split('.');
        return [bones[joint][channel],t.createInterpolant()];
      });
      const start=min(...clip.tracks.map(t=>t.times[0]));
      const vec=new T.Vector3(), rot=new T.Quaternion();
      return (t,weight=1)=>{
        const time=start+(clip.duration-start)*t;
        if(weight>.01){sampled.name=label;sampled.time=time}
        for(const [target,curve] of tracks){
          const value=curve.evaluate(time);
          if(weight===1)target.fromArray(value);
          else if(target.isQuaternion)target.slerp(rot.fromArray(value),weight);
          else target.lerp(vec.fromArray(value),weight);
        }
      };
    }
    const idle=sampler('Idle'), attack=sampler('Attack');
    const V=()=>new T.Vector3(), Q=()=>new T.Quaternion();
    const q=Q(), angles=new T.Euler(), axisX=new T.Vector3(1,0,0);
    const turn=(bone,x=0,y=0,z=0)=>{
      if(bone)bone.quaternion.premultiply(q.setFromEuler(angles.set(x*deg,y*deg,z*deg,'XYZ')));
    };
    const twist=(bone,x=0,y=0,z=0)=>{
      if(bone)bone.quaternion.multiply(q.setFromEuler(angles.set(x*deg,y*deg,z*deg,'XYZ')));
    };
    // Local-to-Grove transforms, independent of the host's camera, nesting,
    // tile scale, battlefield coordinates or negative X mirror.
    const joints=skin.skeleton.bones.map(b=>({b,p:V(),r:Q()}));
    const joint=new Map(joints.map(j=>[j.b,j]));
    for(const j of joints)j.parent=joint.get(j.b.parent);
    function world(j){
      if(j.parent){
        world(j.parent);
        j.p.copy(j.b.position).applyQuaternion(j.parent.r).add(j.parent.p);
        j.r.multiplyQuaternions(j.parent.r,j.b.quaternion);
      }else{j.p.copy(j.b.position); j.r.copy(j.b.quaternion);}
      return j;
    }
    function orient(j,r){
      j.b.quaternion.copy(j.parent.r).invert().multiply(r);
      j.r.copy(r);
    }
    const forwardAxis=new T.Vector3(cos(yaw*deg),0,sin(yaw*deg));
    const depthAxis=new T.Vector3(-sin(yaw*deg),0,cos(yaw*deg));
    const beast=kind===2, shrine=kind===3, floating=id===15;
    const stride={16:.225,17:.168,18:.186,19:.157,21:.17,23:.126,25:.135,26:.256,27:.208,28:.238,29:.174};
    // Authored IK was baked only for standing. Solve the same two-link chains
    // to moving ankle targets; opposing hooves trot, boots pass heel-to-toe.
    const legs=[];
    function leg(s,f){
      const suffix=beast?s+'_'+f:String(s);
      const a=joint.get(bones[(beast?'Haunch':'Thigh')+suffix]);
      const b=joint.get(bones[(beast?'Hock':'Calf')+suffix]);
      const foot=joint.get(bones[(beast?'Hoof':'Boot')+suffix]);
      const rest=world(foot), ankle=rest.p.clone(), boot=rest.r.clone();
      const l1=b.b.position.length(), l2=foot.b.position.length();
      const da=b.b.position.clone().normalize(), db=foot.b.position.clone().normalize();
      const goal=V(), reach=V(), bend=V(), from=V(), to=V(), knee=V(), rot=Q();
      function aim(j,d,dir){
        from.copy(d).applyQuaternion(j.r);
        rot.setFromUnitVectors(from,dir).multiply(j.r); orient(j,rot);
      }
      return (phase,w,flinch,collapse)=>{
        const t=phase+(s*f<0?PI:0)+(beast&&f>0?.25:0);
        const cycle=(t%TAU+TAU)%TAU/PI;
        const lift=max(0,sin(t)), forward=cycle<1?2*smooth(cycle)-1:3-2*cycle;
        // Move along projected travel; a planted foot counters lane speed
        // linearly during stance, swinging forward only when off the ground.
        goal.copy(ankle).addScaledVector(forwardAxis,w*stride[id]*forward);
        if(beast&&f<0){goal.y+=.19*flinch;goal.z-=.12*flinch+.19*collapse;}
        goal.y+=w*lift*(beast?.127:id===26?.184:.145);
        if(id===17)goal.x+=s*w*.055*lift;
        world(a);reach.subVectors(goal,a.p);
        const d=max(.01,min(reach.length(),l1+l2-.00001));reach.normalize();
        const h=(l1*l1-l2*l2+d*d)/(2*d);
        bend.set(s*.24,0,1); bend.addScaledVector(reach,-bend.dot(reach)).normalize();
        knee.copy(a.p).addScaledVector(reach,h).addScaledVector(bend,sqrt(max(0,l1*l1-h*h)));
        aim(a,da,to.subVectors(knee,a.p).normalize());
        b.r.multiplyQuaternions(a.r,b.b.quaternion);
        aim(b,db,to.copy(a.p).addScaledVector(reach,d).sub(knee).normalize());
        orient(foot,rot.setFromAxisAngle(axisX,w*lift*(.28-.38*forward)*(beast?1.24:1)).multiply(boot));
      };
    }
    if(stride[id])for(const s of [-1,1])for(const f of (beast?[-1,1]:[1]))legs.push(leg(s,f));
    // A little wrist counter-rotation keeps the staff tip clear of the face.
    const hand=joint.get(bones.Grip1), restGrip=hand&&world(hand).r.clone(), wrist=Q();
    const B=bones;
    const shoulder=joint.get(B.Arm1), swingDir=V(), want=V(), adjust=Q(), startQ=Q();
    // Stock arm sweeps across the chest in a frontal view. Open the shoulder
    // toward the lane and counter-rotate the ORIGINAL grip around the view axis.
    // The elbow bend, staff/axe, fingers and costume stay on their authored rig.
    function sweep(w,wind,hit,trail,flinch,collapse){
      world(hand);
      const axis=forwardAxis;
      const drive=({16:.6,17:.35,21:.66,23:.36,25:.25,28:.59})[id];
      if(hit>0||collapse>0){
        swingDir.subVectors(hand.p,shoulder.p).normalize();
        want.copy(axis).addScaledVector(depthAxis,.36); want.y=-.43;want.normalize();
        if(collapse>0){
          // Catch the staff across the knees rather than spearing the ground.
          want.copy(depthAxis).addScaledVector(axis,-.09);want.y=-.84;want.normalize();
        }
        startQ.copy(shoulder.r);
        adjust.setFromUnitVectors(swingDir,want).multiply(startQ);
        orient(shoulder,startQ.slerp(adjust,max(drive*hit,collapse)));
        world(hand);
      }
      const arc=({16:68,17:53,21:67,23:40,25:36,28:72})[id];
      const tilt=3+4*w-25*wind+arc*hit+20*trail-16*flinch+68*collapse;
      wrist.setFromAxisAngle(depthAxis,-tilt*deg).multiply(restGrip);
      const amount=min(.97,.60*w+.72*wind+.95*hit+.46*trail+.72*flinch+1.6*collapse);
      orient(hand,wrist.slerp(hand.r,1-amount));
    }
    function pose(p={}){
      const phase=p.phase||0, f=p.fire??-1, u=sin(phase), v=cos(phase);
      // Source frames 1,7,13,16,25,37,49 = neutral, gather, hit, dwell, settle,
      // echo, neutral. Map the hit to .38 of combat time, not .25 of combat time.
      const t=f<0?0:f<.28?f/.28*.125:f<.38?.125+(f-.28)*1.25:
              f<.48?.25+(f-.38)*.625:f<.7?.3125+(f-.48)*.1875/.22:.5+(f-.7)*.5/.3;
      const wind=pulse(f,0,.26,.38), hit=pulse(f,.28,.38,.69), trail=pulse(f,.42,.57,.87);
      const playing=f>0&&f<1, w=Number(p.walk||0)*(playing?1-smooth(f/.2)*smooth((1-f)/.22):1);
      const blink=p.blink?1:0, r=p.reaction??-1, loss=p.defeat??-1;
      const flinch=max(pulse(r,0,.21,.61),pulse(loss,0,.18,.48));
      const rebound=pulse(r,.23,.56,.94), collapse=smooth((loss-.21)/.72);
      const hurt=max(p.hurt?1:0,flinch)-.39*rebound;
      const strength=playing?smooth(f/.17)*smooth((1-f)/.2):0;
      if(strength!==1)idle(((phase/TAU)%1+1)%1);
      if(playing)attack(t,strength);
      if(beast){
        // Horns recoil before the beard does; the forefeet paw the air,
        // then thump down while the goatee is still swinging past vertical.
        B.Chest.position.y+=w*(-.056+.023*cos(phase*2))-.069*hit-.31*collapse-(id===19?.08:0)*flinch;
        B.Chest.position.z+=-.065*wind+.073*hit-.055*flinch;
        turn(B.Chest,(id===19?-3:-9)*flinch+5*rebound+5*collapse);
        turn(B.Chest,1.8*w*v,1.5*w*u,1.7*w*u);
        turn(B.Head,-6*wind+(id===29?-4:5)*hit-7*hurt+2.8*w*u+2.8*blink,2*v,3*w*u);
        twist(B.Tail,8*w*u+12*flinch,0,11*w*v+10*hit+24*hurt);
        twist(B.Beard,10*w*v-20*hit+16*trail+42*pulse(r,.09,.36,.66)-29*pulse(r,.45,.69,.98),0,5*w*sin(phase+.64));
        twist(B.Head,10*collapse-8*flinch,0,7*flinch);
      }else if(shrine){
        const oak=id===20;
        turn(B.Chest, -4*wind+(oak?6:2)*hit-4*hurt+1.2*w*u+2.6*blink, 3*u+4*wind, (oak?1:1.8)*u-3*wind+2*hit);
        if(oak)for(let i=0;i<11;i++){
          const a=i*TAU/11;
          twist(B['Bough'+i],3*sin(phase+a)+cos(a)*(-9*wind+13*hit-4*trail),0,8*hit*sin(a));
        }
        else turn(B.Chest,-3*wind+4*hit-1.7*blink);
        turn(B.Chest,10*collapse,0,8*collapse);
      }else{
        if(floating){
          B.Pelvis.position.y+=.042*sin(phase)+w*.04*cos(phase*2)-.047*wind;
          turn(B.Chest,1.5*u,4*v,-3*u);
          for(let i=0;i<3;i++)twist(B['Asp'+i],i===0?9*hit:0,6*wind,6*sin(phase-i));
        }else if(id===24){
          turn(B.Chest,4*w*u-5*wind+6*hit,5*w*v,4*w*v);
          for(const s of [-1,1])twist(B['Branch'+s],s*12*w*v-9*wind,5*s*hit,-6*s*u);
          B.Pelvis.position.x+=.057*w*v;
        }else{
          B.Pelvis.position.y+=w*(-.047-.032*cos(phase*2));
          turn(B.Pelvis,0,6*w*v,1.6*w*u);
          turn(B.Chest, (id===26?10:4)*w-3.5*wind+2*hit, -12*w*v, id===17?6.2*u:1.7*w*u);
          for(const s of [-1,1]){
            const swing=s*w*v;
            turn(B['Arm'+s],(s<0?23:id===26?22:12)*swing,0,s*(3*w*u+4*wind));
            twist(B['Elbow'+s],5*swing,0,2*u);
            twist(B['Plait'+s],6*w*v-5*hit,s*5*w*u,s*3*trail);
            for(let i=0;i<5;i++)twist(B['Veil'+s+'_'+i],2*sin(phase-i*.35)+w*5,-s*5*w*u,3*hit);
          }
          if(id===17){
            turn(B.Head,2.8*v-7*rebound,0,-4*u+9*hurt);
            turn(B['Arm-1'],-13-9*u,0,-4);
            twist(B['Grip-1'],8*u+9*hit+28*rebound,0,9*v-18*flinch);
          }
          twist(B.Brush,0,0,15*w*v);
          twist(B.Jaw,6*w*(1+u),0,0);
        }
        for(let i=0;i<14;i++){
          const a=i*TAU/14;
          turn(B['Hem'+i],w*(10*sin(a)*v+4*cos(a))+4*hit-3*trail,0,3*w*sin(phase+a));
        }
        turn(B.Chest,-6*hurt,2*hurt,2*hurt);
        turn(B.Head,-5*hurt+2.5*blink+1.3*v+2*w*u, (kind===1?-6:0)+3*u,1.5*v);
        if(id===17)B.Pelvis.position.y-=.039*flinch;
        B.Pelvis.position.y-=(floating?.23:id===24?.09:id===23?.13:.205)*collapse;
        turn(B.Chest,-9*flinch+7*rebound+14*collapse,-7*flinch,8*flinch-9*collapse);
        turn(B.Head,21*collapse-12*flinch+8*rebound,4*hurt,-8*flinch);
        turn(B['Arm-1'],-26*flinch+12*rebound,0,-10*flinch);
        if(hand&&id!==15&&id!==26&&id!==27)sweep(w,wind,hit,trail,flinch,collapse);
      }
      for(const step of legs)step(phase,w,flinch,collapse);
      return root;
    }
    const tip={15:['Asp2',.641,1.796,.419],16:['Grip1',.88,1.55,.303],17:['Grip1',.572,1.508,.342],
      18:['Head',0,1.09,.959],19:['Head',0,.816,1.21],20:['Chest',0,1.301,.416],
      21:['Grip1',.483,1.758,.313],22:['Chest',0,1.301,.416],23:['Grip1',.457,1.193,.294],
      24:['Branch1',1,2.07,0],25:['Grip1',.525,1.657,.313],26:['Grip-1',-.77,.99,.524],
      27:['Head',0,1.96,.15],28:['Grip1',.88,1.715,.48],29:['Head',0,.826,1.21]}[id];
    const muzzle=B[tip[0]], tipPoint=new T.Vector3(...tip.slice(1));
    tipPoint.applyMatrix4(skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(muzzle)]);
    function anchor(type,out=new T.Vector3()){
      if(type==='muzzle')return muzzle.localToWorld(out.copy(tipPoint));
      if(type==='aim')return B.Chest.localToWorld(out.set(0,beast?.55:shrine?1.18:.08,0));
      return root.localToWorld(out.set(0,0,0));
    }
    return {id,name,root,skin,pose,anchor,sampled,yaw:yaw*deg,pitch:pitch*deg,stride:4*(stride[id]||0)*scale,dispose(){
      root.removeFromParent();view.remove(source);skin.frustumCulled=wasCulled;
    }};
  }

  // All illumination is from real scene lights. Verdigris remains the exact
  // glTF material, including Pigment and ORM, on every instance and every pose.
  function lights(T,night=false){
    const group=new T.Group();
    group.add(new T.HemisphereLight(night?0xb7deff:0xfff4e7,night?0x988cd8:0xc6c3ff,2.45));
    for(const [color,power,x,y,z] of [[night?0xa6eaff:0xffe2b5,4.5,-4,6,5],[night?0xffb44f:0x9dfbff,7.6,4,4,-4],
                                      [0xffae68,3.5,-3,2,-5],[0xe7edff,2.15,3,1,4]]){
      const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);group.add(light);
    }
    return group;
  }
  const grove=rig;
  grove.rig=rig;grove.lights=lights;
  grove.names=Object.freeze(Object.fromEntries(Object.entries(plates).map(([id,[name]])=>[id,name])));
  window.RaidArt=window.RaidArt||{}; window.RaidArt.grove=grove;
})();
