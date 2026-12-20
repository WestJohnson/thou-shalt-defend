import bpy as b, numpy as np, random, sys, json, struct
from pathlib import Path
from math import *
from mathutils import Vector as V, Euler

here = Path(__file__).resolve().parent
A = here.parents[1]
records = json.loads((A / "audit.json").read_text())
G = "OldGold"
D = "BluedIron"
W = "Walnut"
F = "Steel"
K = "Ink"
I = "Vellum"
J = "Aether"
R = "Oxblood"
L = "Limestone"
B = "Slate"
T = "Moss"
H = "Honey"
S = "Skin"
C = "Coat"
M = "Hair"
palette = {
    G: "edaf50",
    D: "283349",
    W: "88442a",
    F: "95acc4",
    K: "191529",
    I: "fff1ce",
    J: "39e4dc",
    R: "ac2442",
    L: "c9ac89",
    B: "485473",
    T: "427155",
    H: "ff9029",
    "Jade": "77ab60",
    "Bark": "482c30",
    "Copper": "be673b",
    "Snow": "ffffff",
    "Lip": "9a4549",
}
sides = (-1, 1)
Z = (0, 0, 1)
X = (1, 0, 0)
Y = (0, 1, 0)


def joint(n, pos=(0, 0, 0), parent="Root", axis=0, angles=None):
    global group
    group = n
    rig[n] = (V(pos), parent, axis, angles)


def use(n):
    global group
    group = n


def geo(mat, v, faces, smooth=False):
    verts, polys, attrs = parts.setdefault(group, ([], [], []))
    i = len(verts)
    verts.extend(v)
    polys.extend([tuple(i + k for k in f) for f in faces])
    attrs.extend([(mat, smooth)] * len(faces))


def loft(m, rows, n=24, pleat=0):
    n = max(6, n // 2) if low else n
    v = []
    fs = []
    for j, (x, y, z, w, d) in enumerate(rows):
        for k in range(n):
            a = tau * k / n
            r = 1 + pleat * cos(8 * a + j * 0.13)
            v.append((x + w * cos(a) * r, y + d * sin(a) * r, z))
            i = j * n + k
            o = j * n + (k + 1) % n
            if j:
                fs.append((i - n, o - n, o, i))
    geo(m, v, fs + [tuple(reversed(range(n))), tuple(range(len(v) - n, len(v)))], True)


def ball(m, p, w, d=None, h=None, n=16):
    x, y, z = p
    loft(
        m,
        [
            (x, y, z + (h or w) * sin(a), w * cos(a), (d or w) * cos(a))
            for a in np.linspace(-1.54, 1.54, max(5, n // (4 if low else 2)))
        ],
        n,
    )


def rod(m, p, q, r, t=None, n=12):
    p = V(p)
    q = V(q)
    a = (q - p).normalized()
    u = a.orthogonal().normalized()
    v = a.cross(u)
    n = max(5, n // 2) if low else n
    pts = [
        c + (cos(i * tau / n) * u + sin(i * tau / n) * v) * s
        for c, s in [(p, r), (q, t if t != None else r)]
        for i in range(n)
    ]
    geo(
        m,
        pts,
        [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        + [tuple(reversed(range(n))), tuple(range(n, 2 * n))],
        n > 8,
    )


def line(m, pts, r, n=8):
    for i, (a, c) in enumerate(zip(pts, pts[1:])):
        rod(
            m,
            a,
            c,
            r[i] if type(r) == list else r,
            r[i + 1] if type(r) == list else r,
            n,
        )


def hoop(m, p, r, t, axis=Y, n=36):
    u, v = {Y: (X, Z), X: (Y, Z), Z: (X, Y)}[axis]
    n = n // 2 if low else n

    def point(a, b):
        return (
            V(p)
            + (V(u) * cos(a) + V(v) * sin(a)) * (r + t * cos(b))
            + V(u).cross(V(v)) * t * sin(b)
        )

    k = 5 if low else 8
    geo(
        m,
        [point(i * tau / n, j * tau / k) for i in range(n) for j in range(k)],
        [
            (
                i * k + j,
                ((i + 1) % n) * k + j,
                ((i + 1) % n) * k + (j + 1) % k,
                i * k + (j + 1) % k,
            )
            for i in range(n)
            for j in range(k)
        ],
        True,
    )


def box(m, p, w, d, h, rot=(0, 0, 0)):
    e = Euler(rot)
    r = min(w, d, h) * 0.135
    pts = []
    fs = []
    for j, (z, bv) in enumerate(
        [(-h / 2, r), (-h / 2 + r, 0), (h / 2 - r, 0), (h / 2, r)]
        if not low
        else [(-h / 2, 0), (h / 2, 0)]
    ):
        for k, (x, y) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
            pts.append(
                V(p) + e.to_matrix() @ V((x * (w / 2 - bv), y * (d / 2 - bv), z))
            )
            i = 4 * j + k
            o = 4 * j + (k + 1) % 4
            if j:
                fs.append((i - 4, o - 4, o, i))
    geo(m, pts, fs + [(3, 2, 1, 0), tuple(range(len(pts) - 4, len(pts)))])


def metal(p, axis=Y, r=0.03):
    if not low:
        rod(G, p, V(p) + V(axis) * 0.025, r, r * 0.85, 6)


def gear(p):
    if low:
        rod(G, V(p) - V(X) * 0.017, V(p) + V(X) * 0.017, 0.215, n=24)
        return
    v = []
    f = []
    for l in (here / "wheel.obj").read_text().splitlines():
        a = l.split()
        if a and a[0] == "v":
            v.append(V(p) + V((float(a[3]), float(a[1]), float(a[2]))))
        if a and a[0] == "f":
            f.append(tuple(int(x) - 1 for x in a[1:]))
    geo(G, v, f)


def texture(kind):
    rng = np.random.default_rng(471)
    n = 128 if low else 512
    y, x = np.mgrid[:n, :n] / n
    noise = rng.normal(size=x.shape)
    pat = np.zeros_like(x)
    for f in (4, 8, 16, 32, 64):
        a = rng.normal(size=(f, f))
        u = x * f
        v = y * f
        i = u.astype(int)
        j = v.astype(int)
        u -= i
        v -= j
        pat += (
            (1 - u) * (1 - v) * a[i, j]
            + u * (1 - v) * a[(i + 1) % f, j]
            + v * (1 - u) * a[i, (j + 1) % f]
            + u * v * a[(i + 1) % f, (j + 1) % f]
        ) / 4
    if kind == "grain":
        val = (
            0.84
            + 0.1 * np.sin(tau * (y * 31 + pat * 0.85 + np.sin(x * tau)))
            + 0.13 * pat
            + 0.035 * noise
        )
    elif kind == "linen":
        val = 0.91 + 0.035 * (np.cos(x * tau * 61) + np.cos(y * tau * 61)) + 0.04 * pat
    else:
        val = (
            0.88
            + 0.11 * pat
            + 0.045 * noise
            - 0.19 * (noise > 2.16)
            - 0.17 * (pat < -0.85)
        )
    im = b.data.images.new(kind, n, n)
    im.pixels.foreach_set(
        np.stack([val, val, val * 0.98, np.ones_like(x)], -1)
        .clip(0, 1)
        .astype("f")
        .ravel()
    )
    im.pack()
    return im


def material(m):
    if m in mats:
        return mats[m]
    a = b.data.materials.new(m)
    mats[m] = a
    a.use_nodes = True
    tree = a.node_tree
    bs = tree.nodes.get("Principled BSDF")
    color = [(i / 255) ** 2.2 for i in bytes.fromhex(palette[m])] + [1]
    metallic = m in (G, D, F, "Copper")
    bs.inputs["Metallic"].default_value = 0.68 if metallic else 0
    bs.inputs["Roughness"].default_value = 0.31 if metallic else 0.73
    bs.inputs["Base Color"].default_value = color
    if m in (J, H):
        bs.inputs["Emission Color"].default_value = color
        bs.inputs["Emission Strength"].default_value = 1.1
    if m in (G, D, F, W, L, B, "Bark", "Copper", C, R, I):
        kind = "grain" if m in (W, "Bark") else "linen" if m in (C, R, I) else "patina"
        if kind not in images:
            images[kind] = texture(kind)
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = images[kind]
        mix = tree.nodes.new("ShaderNodeMixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        mix.inputs[1].default_value = color
        tree.links.new(node.outputs[0], mix.inputs[2])
        tree.links.new(mix.outputs[0], bs.inputs["Base Color"])
    return a


def finish():
    scene = b.context.scene
    scene.frame_start = 1
    scene.frame_end = 73
    scene.render.fps = 24
    objs = {}
    human = idx in (34, 35, 37, 38, 39, 40)
    if human:
        arm = b.data.armatures.new("Guild")
        skeleton = b.data.objects.new("Guild", arm)
        scene.collection.objects.link(skeleton)
        b.context.view_layer.objects.active = skeleton
        b.ops.object.mode_set(mode="EDIT")
        for name, (pos, parent, ax, angles) in rig.items():
            bone = arm.edit_bones.new(name)
            bone.head = pos
            bone.tail = pos + V((0, 0.12, 0))
            bone.parent = arm.edit_bones.get(parent or "")
        b.ops.object.mode_set(mode="OBJECT")
    for name, (pos, parent, ax, angles) in rig.items():
        me = None
        if name in parts:
            vs, fs, attrs = parts[name]
            me = b.data.meshes.new(name)
            me.from_pydata(vs if human else [V(v) - pos for v in vs], [], fs)
            me.update()
            names = list(dict.fromkeys(m for m, s in attrs))
            for m in names:
                me.materials.append(material(m))
            uv = me.uv_layers.new()
            coords = np.array(vs)
            ids = np.empty(len(me.loops), dtype="i")
            me.loops.foreach_get("vertex_index", ids)
            norm = np.empty(len(fs) * 3, dtype="f")
            me.polygons.foreach_get("normal", norm)
            axis = np.repeat(abs(norm.reshape(-1, 3)).argmax(1), [len(f) for f in fs])
            a = coords[ids]
            u = np.where(axis == 0, a[:, 1], a[:, 0])
            v = np.where(axis == 2, a[:, 1], a[:, 2])
            uv.data.foreach_set("uv", (np.stack([u, v], 1) * 1.35).astype("f").ravel())
            me.polygons.foreach_set(
                "material_index",
                np.array([names.index(m) for m, s in attrs], dtype="i"),
            )
            me.polygons.foreach_set(
                "use_smooth", np.array([s for m, s in attrs], dtype=bool)
            )
        ob = b.data.objects.new("Surface_" + name if human else name, me)
        scene.collection.objects.link(ob)
        objs[name] = ob
        if human:
            ob.parent = skeleton
            if me:
                ob.vertex_groups.new(name=name).add(list(range(len(vs))), 1, "REPLACE")
                ob.modifiers.new("Bind", "ARMATURE").object = skeleton
            target = skeleton.pose.bones[name]
        else:
            ob.parent = objs.get(parent)
            ob.location = pos - (rig[parent][0] if parent else V())
            target = ob
        if angles:
            target.rotation_mode = "XYZ"
            for j, angle in enumerate(angles):
                target.rotation_euler[ax] = radians(angle)
                target.keyframe_insert(
                    "rotation_euler", frame=1 + 72 * j / (len(angles) - 1)
                )
    if human:
        # Distinct acting beats; local Y rotations tilt the face around its forward axis.
        face, lead, off = {
            34: ([0, 11, 12, -2, 0], [0, -19, -23, 2, 0], [0, -4, 0, 3, 0]),
            35: ([0, 4, 1, 6, 0], [0, -23, -13, -18, 0], [0, -8, -6, -9, 0]),
            37: ([0, -8, 5, -4, 0], [0, -25, 9, -9, 0], [0, -11, -12, 5, 0]),
            38: ([0, 9, 4, 6, 0], [0, -19, -13, -18, 0], [0, 7, 9, 3, 0]),
            39: ([0, -8, 2, -6, 0], [0, -37, 14, -9, 0], [0, -7, 5, 0, 0]),
            40: ([0, 7, -9, 2, 0], [0, -7, -6, -4, 0], [0, -7, -6, -4, 0]),
        }[idx]
        for key, axis, track in [
            ("Neck", 1, face),
            ("Grip-1", 0, lead),
            ("Grip1", 0, off),
        ]:
            pose = skeleton.pose.bones[key]
            for j, value in enumerate(track):
                pose.rotation_euler[axis] = radians(value)
                pose.keyframe_insert("rotation_euler", index=axis, frame=1 + 18 * j)
    if idx == 31:
        for frame, fraction in [
            (1, 1),
            (24, 1),
            (28, 0.08),
            (34, 0.08),
            (57, 0.85),
            (73, 1),
        ]:
            bow = objs["Bowstring"]
            bow.scale.y = fraction
            bow.keyframe_insert("scale", frame=frame)
            bolt = objs["Bolt"]
            bolt.location.y = 0.84 * (fraction - 1)
            bolt.keyframe_insert("location", frame=frame)
    if human and low:
        b.ops.object.select_all(action="DESELECT")
        for ob in objs.values():
            if ob.type == "MESH":
                ob.select_set(True)
                b.context.view_layer.objects.active = ob
        b.ops.object.join()
    scene.frame_set(1)
    b.context.view_layer.update()
    folder = (
        here.parent
        / ("Landmarks" if 41 <= idx <= 44 else "FreeCities")
        / records[idx]["name"]
    )
    folder.mkdir(parents=True, exist_ok=True)
    if not low:
        b.ops.wm.save_as_mainfile(filepath=str(folder / "master.blend"), compress=True)
    out = folder / ("mobile.glb" if low else "model.glb")
    b.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_force_sampling=True,
        export_yup=True,
    )
    raw = out.read_bytes()
    g = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
    # Blender exports the image but can omit the constant in Multiply nodes.
    for mat in g["materials"]:
        pbr = mat["pbrMetallicRoughness"]
        if "baseColorTexture" in pbr:
            pbr["baseColorFactor"] = [
                (v / 255) ** 2.2 for v in bytes.fromhex(palette[mat["name"]])
            ] + [1]
    for clip in g.get("animations", []):
        clip["name"] = {
            30: "Wind and release",
            31: "Sight the bolt",
            32: "Spitting fuse",
            33: "Sweep",
            36: "Cast",
            41: "Vespers",
            42: "Matins",
            43: "Offering",
            44: "Solstice",
            45: "Windlass cycle",
            46: "Traverse",
            47: "Ecliptic",
            34: "Doubt",
            35: "Inventory",
            37: "Check the fit",
            38: "Examine",
            39: "Challenge",
            40: "Mind the apples",
        }.get(idx, "At attention")
    binary = raw[20 + struct.unpack_from("<I", raw, 12)[0] :]
    head = json.dumps(g, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    out.write_bytes(
        raw[:8]
        + struct.pack("<II", 20 + len(binary) + len(head), len(head))
        + b"JSON"
        + head
        + binary
    )
    print(
        "RESULT",
        idx,
        low,
        len(g.get("animations", [])),
        len(g.get("skins", [])),
        len(g.get("images", [])),
        sum(
            g["accessors"][p["indices"]]["count"] // 3
            for m in g["meshes"]
            for p in m["primitives"]
        ),
        flush=True,
    )
