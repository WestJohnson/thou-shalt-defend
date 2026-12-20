import bpy as b, json, hashlib, struct, os
from pathlib import Path as P

os.chdir(P(__file__).resolve().parent)
ed = json.loads(P("editions.json").read_text())
report = {}
hashes = set()
for r in json.loads(P("audit.json").read_text())[30:]:
    d = ed[r["name"]]
    row = report[r["name"]] = {}
    for tier in ("Master", "Mobile"):
        f = P(d[tier]["path"])
        buf = f.read_bytes()
        sha = hashlib.sha256(buf).hexdigest()
        assert sha not in hashes and sha == d[tier]["sha256"]
        hashes.add(sha)
        g = json.loads(buf[20 : 20 + struct.unpack_from("<I", buf, 12)[0]])
        prims = [
            p
            for n in g["nodes"]
            if "mesh" in n
            for p in g["meshes"][n["mesh"]]["primitives"]
        ]
        assert all({"NORMAL", "TEXCOORD_0"} <= p["attributes"].keys() for p in prims)
        tris = sum(g["accessors"][p["indices"]]["count"] // 3 for p in prims)
        assert g["images"] and g["animations"]
        b.ops.wm.read_factory_settings(use_empty=True)
        b.ops.import_scene.gltf(filepath=str(f))
        scene = b.context.scene
        print(
            "OBJECTS",
            [
                (o.name, len(o.data.polygons), o.parent and o.parent.name)
                for o in scene.objects
                if o.type == "MESH"
            ],
        )
        obs = [
            o
            for o in scene.objects
            if not (o.name == "Icosphere" and o.parent is None and g.get("skins"))
        ]
        actual = sum(len(o.data.polygons) for o in obs if o.type == "MESH")
        print("COUNTS", f, actual, tris)
        assert actual == tris, (f, actual, tris)

        def state(t):
            scene.frame_set(t)
            return [
                tuple(round(a, 5) for r in m for a in r)
                for o in obs
                for m in (
                    [o.matrix_world]
                    + ([p.matrix for p in o.pose.bones] if o.type == "ARMATURE" else [])
                )
            ]

        a = min(q.frame_range[0] for q in b.data.actions)
        z = max(q.frame_range[1] for q in b.data.actions)
        start = state(round(a))
        mid = state(21)
        end = state(round(z))
        assert start != mid, (f, "frozen")
        bones = sum(len(o.pose.bones) for o in obs if o.type == "ARMATURE")
        assert not bones or all(
            abs(sum(g.weight for g in v.groups) - 1) < 0.001
            for ob in obs
            if ob.type == "MESH"
            for v in ob.data.vertices
        )
        row[tier] = dict(
            sha256=sha,
            triangles=tris,
            primitives=len(prims),
            bones=bones,
            images=len(g["images"]),
            clip=g["animations"][0]["name"],
            loop=max(abs(a - b) for x, y in zip(start, end) for a, b in zip(x, y)),
            size=len(buf),
        )
    assert row["Mobile"]["triangles"] < row["Master"]["triangles"]
P("Proof/reimport.json").write_text(json.dumps(report, indent=2))
print(
    "REOPEN", len(hashes), max(t["loop"] for r in report.values() for t in r.values())
)
