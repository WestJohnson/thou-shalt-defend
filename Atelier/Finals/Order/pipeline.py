def animate(rig, sc):
    sc.render.fps = 30
    sc.frame_end = 61
    for e, k in targets.items():
        c = rig.pose.bones[e].constraints.new("IK")
        c.target = rig
        c.subtarget = k
        c.chain_count = 2
        c.use_stretch = False
    for clip, end in [("Idle", 61), ("Attack", 37)]:
        act = b.data.actions.new(clip)
        act.use_fake_user = True
        rig.animation_data_create()
        rig.animation_data.action = act
        for frame in (
            [1, 11, 21, 31, 41, 51, 61] if end == 61 else [1, 8, 14, 16, 22, 29, 37]
        ):
            t = tau * (frame - 1) / (end - 1)
            s = sin(t)
            h = (
                0
                if end == 61
                else {1: 0, 8: -0.45, 14: -0.68, 16: 1, 22: 0.58, 29: -0.11, 37: 0}[
                    frame
                ]
            )
            for p in rig.pose.bones:
                k = p.name
                side = -1 if "-1" in k.split(",")[0] else 1
                p.rotation_mode = "XYZ"
                x = y = z = 0
                loc = V((0, 0, 0))
                scale = 1
                if k == "Body":
                    if idx in (0, 1, 3):
                        loc.z = 0.044 * s + 0.071 * h
                    elif idx == 14:
                        loc.y = -0.18 * h
                    elif idx == 2:
                        x = 0.067 * h
                elif k.startswith("Spine"):
                    x = 0.026 * s + 0.139 * h
                elif k.startswith("Head") or k in ("Ox", "Lion", "Eagle"):
                    x = 0.057 * s + 0.175 * h
                    y = 0.068 * s
                elif k.startswith("Brow"):
                    loc.z = -0.008 * h + 0.003 * s
                elif k.startswith("Target"):
                    loc = V((-0.041 * h * side, -0.13 * h, 0.023 * s + 0.126 * h))
                elif k.startswith(("Locks", "Train")):
                    x = 0.069 * (sin(t - 0.73) + sin(0.73)) - 0.111 * h
                elif k.startswith(("Fan", "Elbow", "Pinion")):
                    lag = (
                        0.89
                        if k.startswith("Fan")
                        else 0.46
                        if k.startswith("Elbow")
                        else 0
                    )
                    y = side * (0.071 * (sin(t - lag) + sin(lag)) + 0.121 * h)
                    z = side * 0.026 * s
                elif k.startswith("Orbit"):
                    y = (1 if k[-1] != "1" else -1) * (0.165 * s + 0.74 * h)
                elif k == "Oracle":
                    z = 0.12 * s
                elif k == "Burst" and idx == 5:
                    scale = 1 + 0.047 * s + 0.21 * h
                    loc.z = 0.043 * s + 0.121 * h
                elif k in ("Coal", "Burst"):
                    scale = max(0.07, 0.79 + 0.121 * s + 0.71 * h)
                    loc.z = 0.044 * s
                    loc.y = -0.232 * h
                    y = t
                elif k == "Bell":
                    x = 0.125 * s + 0.57 * h
                elif k == "Clapper":
                    x = -0.28 * s - 0.87 * h
                elif k == "Turret":
                    y = 0.26 * s + 0.59 * h
                elif k.startswith("Axle"):
                    x = 0.65 * h
                elif k.startswith("Door"):
                    y = side * (
                        0.033 * (1 - cos(t)) + 0.98 * max(0, h)
                    )  # local Y along upright hinge
                elif k.startswith("Coin"):
                    loc.z = 0.037 * s + 0.35 * max(0, h)
                    x = 0.44 * h
                else:
                    continue
                p.rotation_euler = (x, y, z)
                p.location = p.bone.matrix_local.to_3x3().inverted() @ loc
                p.scale = (scale,) * 3
                for prop in ("rotation_euler", "location", "scale"):
                    p.keyframe_insert(prop, frame=frame)
        if end == 37:
            act.pose_markers.new("Release").frame = 16
        if clip == "Idle":
            idle = act
    rig.animation_data.action = idle
    sc.frame_set(1)


def make():
    global \
        T, \
        verts, \
        faces, \
        coords, \
        weights, \
        bones, \
        mats, \
        slots, \
        targets, \
        lilypts, \
        lilyfaces
    b.ops.wm.read_factory_settings(use_empty=True)
    b.ops.import_scene.gltf(filepath=str(Path("lancet.glb").resolve()))
    o = next(x for x in b.context.scene.objects if x.type == "MESH")
    lilypts = [tuple(o.matrix_world @ v.co) for v in o.data.vertices]
    lilyfaces = [tuple(f.vertices) for f in o.data.polygons]
    b.ops.wm.read_factory_settings(use_empty=True)
    T = M.Identity(4)
    verts = []
    faces = []
    coords = []
    weights = {}
    bones = {}
    mats = {}
    slots = []
    targets = {}
    bone("Root", (0, 0, 0), None)
    bone("Body", (0, 0, 0.85))
    if idx in (1, 3):
        wheel()
    elif idx == 2:
        guardian()
    elif idx == 9:
        for j in (-1, 0, 1):
            T = (
                M.Translation((j * 0.688, abs(j) * 0.22, 0))
                @ M.Rotation(j * 0.19, 4, "Z")
                @ M.Scale(0.72 if j else 0.854, 4)
            )
            figure(str(j) + "_", j + 1)
    elif idx in (0, 4, 7, 10, 11, 13):
        figure()
    else:
        relic()
    sc = b.context.scene
    me = b.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = b.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    for mat in mats.values():
        me.materials.append(mat)
    for p, (i, v) in zip(me.polygons, slots):
        p.material_index = i
        p.use_smooth = v
    uv = me.uv_layers.new(name="Guild trims")
    uv.data.foreach_set("uv", np.array(coords, dtype=np.float32).ravel())
    assert not me.validate(verbose=True)
    for k, w in weights.items():
        group = ob.vertex_groups.new(name=k)
        for val, ids in w.items():
            group.add(ids, val, "REPLACE")
    arm = b.data.armatures.new("Choir")
    rig = b.data.objects.new("Choir", arm)
    sc.collection.objects.link(rig)
    b.context.view_layer.objects.active = rig
    rig.select_set(True)
    b.ops.object.mode_set(mode="EDIT")
    for k, (a, parent, d) in bones.items():
        j = arm.edit_bones.new(k)
        j.head = a
        j.tail = d
        if parent:
            j.parent = arm.edit_bones[parent]
    b.ops.object.mode_set(mode="OBJECT")
    ob.parent = rig
    ob.modifiers.new("Skin", "ARMATURE").object = rig
    animate(rig, sc)
    ob.select_set(True)
    sc.render.fps = 30
    b.context.preferences.filepaths.save_version = 0
    b.ops.wm.save_as_mainfile(filepath=str(folder / "Source.blend"), compress=True)
    for level, ratio in enumerate([1, 0.48, 0.32 if idx in (1, 3, 5) else 0.22]):
        if level == 1:
            m = ob.modifiers.new("Distance", "DECIMATE")
            ob.modifiers.move(1, 0)
        if level:
            m.ratio = ratio
        b.ops.export_scene.gltf(
            filepath=str(folder / f"L{level}.glb"),
            export_apply=True,
            export_animation_mode="ACTIONS",
            export_force_sampling=True,
            export_anim_single_armature=True,
            export_yup=True,
        )
        if level:
            import runpy

            runpy.run_path("dedup.py")["clean"](folder / f"L{level}.glb")


def render(level):
    sc = b.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 6
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.world = b.data.worlds.new("Vespers")
    sc.world.color = (0.042, 0.045, 0.079)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.resolution_percentage = 100
    sc.render.resolution_x = sc.render.resolution_y = (
        (1024 if idx < 3 else 768) if not level else 336
    )
    ob = next(x for x in sc.objects if x.type == "MESH")
    box = np.array([tuple(ob.matrix_world @ V(q)) for q in ob.bound_box])
    ctr = V((box.max(0) + box.min(0)) * 0.5)
    span = max(box.max(0) - box.min(0)) * 1.16

    def aim(o):
        o.rotation_euler = (ctr - o.location).to_track_quat("-Z", "Y").to_euler()

    for pos, col, power in [
        ((-3, -4, 5), (1, 0.77, 0.54), 560),
        ((4, -2, 1), (0.45, 0.64, 1), 299),
        ((1, 3, 3), (1, 0.44, 0.19), 720),
        ((-3, 1, 1), (0.5, 0.64, 1), 260),
    ]:
        b.ops.object.light_add(type="AREA", location=ctr + V(pos))
        o = b.context.object
        o.data.energy = power
        o.data.color = col
        o.data.shape = "DISK"
        o.data.size = 3
        aim(o)
    b.ops.object.camera_add()
    o = sc.camera = b.context.object
    o.data.type = "ORTHO"
    o.data.ortho_scale = span
    for j, angle in enumerate([0] if level else [0, 0.68, pi / 2, pi, 4.04, 5.48]):
        o.location = ctr + V(
            (sin(angle) * 7, -cos(angle) * 7, 2.9 if idx == 6 else 1.22)
        )
        aim(o)
        sc.render.filepath = str(
            folder / (f"lod{level}.png" if level else f"view{j}.png")
        )
        b.ops.render.render(write_still=True)


def check(level):
    f = folder / f"L{level}.glb"
    b.ops.wm.read_factory_settings(use_empty=True)
    sc = b.context.scene
    sc.render.fps = 30
    b.ops.import_scene.gltf(filepath=str(f))
    rig = next(x for x in sc.objects if x.type == "ARMATURE")
    ob = next(x for x in sc.objects if x.type == "MESH")
    me = ob.data
    actions = list(b.data.actions)
    print(
        "CHECK",
        name,
        level,
        len(me.polygons),
        [a.name for a in actions],
        len(b.data.images),
        flush=True,
    )
    assert (
        len(actions) == 2
        and len(me.uv_layers)
        and len(b.data.images) > 0
        and all(abs(sum(g.weight for g in v.groups) - 1) < 0.001 for v in me.vertices)
    )
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    report = dict(
        triangles=len(me.polygons),
        bones=len(rig.data.bones),
        textures=len(b.data.images),
        materials=len(me.materials),
        bytes=f.stat().st_size,
        clips={},
    )
    for a in actions:
        rig.animation_data.action = a
        points = []
        for frame in [a.frame_range[0], a.frame_range[0] + 15, a.frame_range[1]]:
            sc.frame_set(round(frame))
            dg = b.context.evaluated_depsgraph_get()
            geo = ob.evaluated_get(dg).data
            arr = np.empty(len(geo.vertices) * 3, np.float32)
            geo.vertices.foreach_get("co", arr)
            points.append(arr)
        delta = float(abs(points[1] - points[0]).max())
        seam = float(abs(points[2] - points[0]).max())
        report["clips"][a.name] = [list(a.frame_range), delta, seam]
        assert delta > 0.0001 and seam < 0.003, (name, a.name, delta, seam)
    rig.animation_data.action = next(a for a in actions if "Idle" in a.name)
    sc.frame_set(0)
    render(level)
    return report


for item in sys.argv[sys.argv.index("--") + 1 :]:
    idx = int(item)
    name = names[idx]
    folder = Path(name).resolve()
    folder.mkdir(exist_ok=True)
    make()
    stats = [check(l) for l in range(3)]
    assert stats[0]["triangles"] > stats[1]["triangles"] > stats[2]["triangles"]
    (folder / "audit.json").write_text(json.dumps(stats, indent=2))
    print("VERIFIED", name, flush=True)
