# Independent source reopen + GLB metadata; inspect the release pose from the exported animation.
import bpy as b, json, sys, struct, hashlib
from pathlib import Path
from mathutils import Vector as V

for item in sys.argv[sys.argv.index("--") + 1 :]:
    d = Path(item).resolve()
    b.ops.wm.open_mainfile(filepath=str(d / "Source.blend"), load_ui=False)
    sc = b.context.scene
    rig = next(x for x in sc.objects if x.type == "ARMATURE")
    counts = {
        "IK": sum(c.type == "IK" for p in rig.pose.bones for c in p.constraints),
        "bones": len(rig.data.bones),
    }
    assert {a.name for a in b.data.actions} == {"Idle", "Attack"}
    assert all(im.packed_file for im in b.data.images if im.type == "IMAGE")
    stats = json.loads((d / "audit.json").read_text())
    counts["gltf"] = []
    for l, row in enumerate(stats):
        f = d / f"L{l}.glb"
        data = f.read_bytes()
        magic, version, size, n, typ = struct.unpack_from("<4sIIII", data)
        assert magic == b"glTF" and size == len(data) and version == 2
        doc = json.loads(data[20 : 20 + n])
        prims = [p for m in doc["meshes"] for p in m["primitives"]]
        assert all(
            {"POSITION", "NORMAL", "JOINTS_0", "WEIGHTS_0", "TEXCOORD_0"}
            <= set(p["attributes"])
            for p in prims
        )
        assert len(doc["skins"]) == 1 and all(
            "bufferView" in im for im in doc["images"]
        )
        assert (
            sum(doc["accessors"][p["indices"]]["count"] for p in prims)
            == 3 * row["triangles"]
        )
        assert len(doc["animations"]) == 2
        times = {}
        for a in doc["animations"]:
            inputs = [doc["accessors"][sampler["input"]] for sampler in a["samplers"]]
            duration = max(x["max"][0] for x in inputs) - min(
                x["min"][0] for x in inputs
            )
            assert abs(duration - {"Idle": 2, "Attack": 1.2}[a["name"]]) < 0.001
            times[a["name"]] = round(duration, 4)
        counts["gltf"].append(
            dict(
                times=times,
                primitives=len(prims),
                sha256=hashlib.sha256(data).hexdigest(),
            )
        )
    b.ops.wm.read_factory_settings(use_empty=True)
    sc = b.context.scene
    sc.render.fps = 30
    b.ops.import_scene.gltf(filepath=str(d / "L0.glb"))
    rig = next(x for x in sc.objects if x.type == "ARMATURE")
    ob = next(x for x in sc.objects if x.type == "MESH")
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    rig.animation_data.action = b.data.actions["Attack"]
    sc.frame_set(16)
    dg = b.context.evaluated_depsgraph_get()
    pts = [ob.matrix_world @ V(q) for q in ob.evaluated_get(dg).bound_box]
    ctr = sum(pts, V((0, 0, 0))) / 8
    span = max(max(v[i] for v in pts) - min(v[i] for v in pts) for i in range(3)) * 1.25
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.world = b.data.worlds.new("Nocturne")
    sc.world.color = (0.014, 0.021, 0.045)
    sc.render.resolution_x = sc.render.resolution_y = 864
    sc.render.resolution_percentage = 100

    def aim(o):
        o.rotation_euler = (ctr - o.location).to_track_quat("-Z", "Y").to_euler()

    for pos, col, power in [
        ((-2, -4, 4), (1, 0.81, 0.61), 537),
        ((3, -1, 1), (0.34, 0.59, 1), 211),
        ((2, 2, 3), (1, 0.28, 0.089), 878),
        ((-3, 1, 2), (0.56, 0.78, 1), 409),
    ]:
        b.ops.object.light_add(type="AREA", location=ctr + V(pos))
        o = b.context.object
        o.data.energy = power
        o.data.color = col
        o.data.size = 2.7
        aim(o)
    b.ops.object.camera_add(location=ctr + V((-3, -7, 2.5)))
    o = sc.camera = b.context.object
    o.data.type = "ORTHO"
    o.data.ortho_scale = span
    aim(o)
    sc.render.filepath = str(d / "Release.png")
    b.ops.render.render(write_still=True)
    if item in ["Cinder Seraph", "All-Seeing Wheel", "Fourfold Guardian"]:
        ctr = V(
            {
                "Cinder Seraph": (0, -0.22, 1.458),
                "All-Seeing Wheel": (0, -0.14, 1.66),
                "Fourfold Guardian": (0, -0.33, 1.501),
            }[item]
        )
        o.location = ctr + V((1.6, -7, 1.21))
        aim(o)
        o.data.ortho_scale = 1.12 if item == "Cinder Seraph" else 1.96
        sc.render.resolution_x = sc.render.resolution_y = 1200
        sc.cycles.samples = 16
        sc.render.filepath = str(d / "Detail.png")
        b.ops.render.render(write_still=True)
    (d / "reopen.json").write_text(json.dumps(counts, indent=2))
    print("REOPENED", item, counts["IK"], flush=True)
