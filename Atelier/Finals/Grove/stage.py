def finish():
 dress()
 mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();assert len(mesh.loops)==len(uvs);mesh.uv_layers.new().data.foreach_set('uv',np.array(uvs,'f').ravel());mesh.materials.append(atlas());mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
 def obj(n,data):o=b.data.objects.new(n,data);S.collection.objects.link(o);return o
 m=obj(name,mesh);rig=obj('Grove',b.data.armatures.new(name));m.parent=rig;m.modifiers.new('Bind','ARMATURE').object=rig;b.context.view_layer.objects.active=rig;rig.select_set(True);b.ops.object.mode_set(mode='EDIT');ed=rig.data.edit_bones
 for key,(a,c,parent) in bones.items():
  e=ed.new(key);e.head=a;e.tail=c
  if parent:e.parent=ed[parent]
 for key,p in ik.items():
  e=ed.new('Target'+key);e.head=p;e.tail=V(p)+V((0,-.12,0));e.parent=ed['Root'];e.use_deform=False
 b.ops.object.mode_set(mode='OBJECT');pb=rig.pose.bones
 for key in ik:
  con=pb[key].constraints.new('IK');con.target=rig;con.subtarget='Target'+key;con.chain_count=2;con.use_stretch=False
 groups={key:m.vertex_groups.new(name=key) for key in bones}
 for i,g in enumerate(weights):
  for key,w in (g if isinstance(g,dict) else {g:1}).items():groups[key].add([i],w,'REPLACE')
 ad=rig.animation_data_create()
 for clip in ('Idle','Attack'):
  act=b.data.actions.new(clip);act.use_fake_user=True;ad.action=act
  for frame,factor in [(1,0),(7,-.39),(13,1),(16,.9),(25,-.14),(37,.036),(49,0)]:
   a=(frame-1)*tau/48;u=sin(a);hit=factor if clip=='Attack' else 0
   for key in bones:
    P=pb[key];P.rotation_mode='XYZ';r=V(strike.get(key,(0,0,0)))*hit
    if key=='Chest':r.x+=2*u
    if key=='Head':r.z+=3*u;r.x-=u
    if key in secondary:r.z+=secondary[key]*(sin(a*2-.6)+sin(.6)+hit*.73);r.x+=secondary[key]*.37*u
    P.rotation_euler=r*(pi/180);P.keyframe_insert('rotation_euler',frame=frame)
    if key=='Pelvis':P.location=(0,.021*u-.032*hit,0);P.keyframe_insert('location',frame=frame)
 ad.action=b.data.actions['Idle'];S.frame_set(1);S.render.fps=30
 file=out/('Lane' if low else 'Hero');b.ops.export_scene.gltf(filepath=str(file)+'.glb',export_format='GLB',export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=True,export_def_bones=True)
 if low:return
 rig.show_in_front=True;rig.data.display_type='STICK';S.render.engine='CYCLES';S.cycles.samples=5;S.cycles.use_denoising=True;S.cycles.max_bounces=2;S.world=b.data.worlds.new('Dusk');S.world.color=(.027,.036,.061);S.view_settings.view_transform='AgX';S.view_settings.exposure=1.01;S.world.use_nodes=True;S.world.node_tree.nodes.get('Background').inputs[0].default_value=(.009,.014,.028,1)
 center=V((0,0,(min(v.z for v in verts)+max(v.z for v in verts))/2));span=max(max(abs(v.z-center.z) for v in verts),max(hypot(v.x,v.y) for v in verts))*2.11
 cam=obj('Portrait',b.data.cameras.new('Orthographic'));S.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=span
 def look(o,loc):o.location=center+V(loc);o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
 for pos,power,color in [((-3,-4,5),540,(1,.78,.62)),((3,-3,2),309,(.51,.74,1)),((1,2,3),680,(.51,1,.94))]:
  l=obj('Silk',b.data.lights.new('Panel','AREA'));l.data.energy=power;l.data.color=color;l.data.size=3;look(l,pos)
 look(cam,(0,-6,.49));S.render.resolution_percentage=100;S.render.resolution_x=S.render.resolution_y=850;S.render.filepath=str(out/'front.png');S.render.image_settings.file_format='PNG';b.ops.wm.save_as_mainfile(filepath=str(out/'Studio.blend'))
 for view,angle in [('front',0),('quarter',34),('profile',90),('back',180)]:
  t=radians(angle);look(cam,(6*sin(t),-6*cos(t),.49));S.render.filepath=str(out/(view+'.png'));b.ops.render.render(write_still=True)
 ad.action=b.data.actions['Attack'];S.frame_set(13);look(cam,(4,-4,.62));cam.data.ortho_scale*=1.31;S.render.filepath=str(out/'strike.png');b.ops.render.render(write_still=True)
