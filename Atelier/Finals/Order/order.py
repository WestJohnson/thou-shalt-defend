import bpy as b, numpy as np, sys, json, os
from math import *
from mathutils import Vector as V, Matrix as M
from pathlib import Path

names = "Cinder Seraph|All-Seeing Wheel|Fourfold Guardian|Biblically Accurate Angel|Brother Bonk|Holy Water Sprinkler|Collection Plate|Sister Superior|Confessional Booth|Choir Boys|The Exorcist|Medieval Monk|Cathedral Bell|The Inquisitor|The Popemobile".split(
    "|"
)
X, Y, Z = map(V, [(1, 0, 0), (0, 1, 0), (0, 0, 1)])
S = (-1, 1)
colors = dict(
    gold="ecac50",
    bronze="8a4726",
    light="ffe9af",
    silk="f1e1c9",
    wine="9a1638",
    ink="181426",
    blue="21304c",
    oak="552637",
    silver="9baabe",
    skin="f5b696",
    tan="ad6048",
    ash="e1d0b9",
    ember="ff4413",
    ice="42edff",
    star="fff2b1",
    iris="da4b1a",
    sea="216494",
    hair="36212d",
    jet="0b0712",
    page="fff2dc",
    plume="fff2d8",
    rust="a74524",
    velvet="571533",
)


def material(key):
    if key in mats:
        return mats[key]
    m = b.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes.get("Principled BSDF")
    metal = key in ("bronze", "silver", "gold", "light")
    fire = key in ("ember", "ice", "star")
    p.inputs["Metallic"].default_value = 0.78 if metal else 0
    p.inputs["Roughness"].default_value = 0.29 if metal else 0.49
    c = np.array(list(bytes.fromhex(colors[key]))) / 255
    if fire:
        p.inputs["Emission Color"].default_value = (*c**2.2, 1)
        p.inputs["Emission Strength"].default_value = 3
    n = (
        512
        if metal or key in ["wine", "silk", "blue", "velvet", "plume", "ink"]
        else 128
    )
    v, u = np.mgrid[0:n, 0:n] / n
    band = np.sin(tau * u * 12)
    a = np.abs(v - 0.135)
    w = np.abs(band) * 0.067
    tone = 0.84 + 0.14 * v + 0.035 * np.sin(u * tau * 7 + v * 4)
    if metal:
        tone += 0.10 * np.sin(tau * v * 3) + 0.036 * np.sin(tau * u * 87)
        tone -= 0.36 * (
            (abs(abs(v - 0.5) - 0.32) < 0.012)
            | (abs(abs(v - 0.5) - abs(band) * 0.26) < 0.019)
        )
        tone += 0.17 * (abs(abs(v - 0.5) - abs(band) * 0.26 - 0.035) < 0.012)
    if key in ("hair", "ash", "plume", "rust"):
        tone += 0.06 * np.sin(
            tau * (u * 28 + (v * 8 if key == "plume" else 0.4 * sin(1) * np.sin(v * 6)))
        ) + 0.09 * np.cos(u * tau * 4)
        tone -= 0.23 * (1 - v) ** 3
    rgb = c * tone[:, :, None]
    if key in ("wine", "ink", "velvet", "blue", "silk"):
        stitch = (
            (abs(a - w) < 0.007)
            | (abs(a - 0.083) < 0.008)
            | (abs(a - 0.099) < 0.003)
            | ((abs(band) < 0.24) & (a < 0.023))
        )
        rgb[stitch] = [0.96, 0.69, 0.31]
        rgb *= 1 + 0.033 * np.sin(tau * (u + v) * 110)[:, :, None]
    if key in ("sea", "iris"):
        rgb *= (
            0.85
            + 0.18 * np.sin(320 * u + np.cos(90 * u))
            + 0.13 * np.cos(220 * u)
            + 0.2 * np.sin(pi * v)
        )[:, :, None]
    im = b.data.images.new("Illumination_" + key, width=n, height=n, alpha=False)
    pixels = np.ones((n, n, 4), np.float32)
    pixels[:, :, :3] = np.clip(rgb, 0, 1)
    im.pixels.foreach_set(pixels.ravel())
    im.update()
    im.pack()
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = im
    t.location = (-550, 140)
    nt.links.new(t.outputs[0], p.inputs[0])
    mats[key] = m
    return m


def bone(name, pos, parent="Root", tail=None):
    bones[name] = (T @ V(pos), parent, T @ V(tail) if tail else T @ V(pos) + Z * 0.09)
    return name


def mesh(c, pts, fs, uvs, group, smooth=True):
    base = len(verts)
    verts.extend([T @ V(p) for p in pts])
    material(c)
    mat = list(mats).index(c)
    for i in range(len(pts)):
        weight = group[i] if isinstance(group, list) else group
        if isinstance(weight, str):
            weight = {weight: 1}
        for k, w in weight.items():
            if w > 0:
                weights.setdefault(k, {}).setdefault(round(w, 5), []).append(base + i)
    for f, uv in zip(fs, uvs):
        faces.append(tuple(base + i for i in f))
        coords.extend(uv)
        slots.append((mat, smooth))


def skin(c, rows, g, cap=True, smooth=True):
    n = len(rows[0])
    h = len(rows) - 1
    fs = []
    uv = []
    for j in range(h):
        for i in range(n):
            k = (i + 1) % n
            l = j * n
            fs.append((l + i, l + k, l + n + k, l + n + i))
            uv.append(
                [
                    (i / n, j / h),
                    ((i + 1) / n, j / h),
                    ((i + 1) / n, (j + 1) / h),
                    (i / n, (j + 1) / h),
                ]
            )
    if cap:
        for j in (0, h):
            r = list(range(n)) if j else list(reversed(range(n)))
            fs.append(tuple(j * n + i for i in r))
            uv.append(
                [
                    (0.5 + 0.49 * cos(tau * i / n), 0.5 + 0.49 * sin(tau * i / n))
                    for i in r
                ]
            )
    mesh(
        c,
        sum(rows, []),
        fs,
        uv,
        [w for w in g for i in range(n)] if isinstance(g, list) else g,
        smooth,
    )


def lathe(c, p, profile, g, n=24, fold=0, shape=1):
    def q(a):
        return copysign(abs(a) ** shape, a)

    rows = []
    for j, (z, r, *dep) in enumerate(profile):
        row = []
        for i in range(n):
            a = tau * i / n
            d = dep[0] if dep else r
            f = 1 + fold * cos(10 * a + j * 0.25)
            row.append(
                V(p)
                + V(
                    (
                        r * q(sin(a)) * f,
                        -d * q(cos(a)) * f + (dep[1] if len(dep) > 1 else 0),
                        z,
                    )
                )
            )
        rows.append(row)
    skin(c, rows, g)


def path(c, points, r, g, n=8, flat=1, ref=Y, cap=True):
    ps = list(map(V, points))
    rows = []
    prev = None
    for j, p in enumerate(ps):
        v = (ps[min(j + 1, len(ps) - 1)] - ps[max(0, j - 1)]).normalized()
        a = (
            ref.cross(v).normalized()
            if prev is None
            else (prev - v * prev.dot(v)).normalized()
        )
        if a.length < 0.01:
            a = v.orthogonal().normalized()
        prev = a
        d = v.cross(a)
        w = r[j] if isinstance(r, list) else r
        rows.append(
            [
                p + w * (a * cos(tau * i / n) + flat * d * sin(tau * i / n))
                for i in range(n)
            ]
        )
    skin(c, rows, g, cap)


def gem(c, p, r, g, n=12):
    x, y, z = r if isinstance(r, tuple) else (r, r, r)
    lathe(
        c,
        p,
        [
            (z * sin(a), x * cos(a), y * cos(a))
            for a in (-1.46, -0.9, -0.43, 0, 0.43, 0.9, 1.46)
        ],
        g,
        n,
    )


def ring(c, p, r, w, g, A=X, B=Z, n=48):
    rows = []
    for j in range(n + 1):
        a = tau * j / n
        D = A * cos(a) + B * sin(a)
        rows.append(
            [
                V(p) + D * (r + w * cos(i * pi / 3)) - A.cross(B) * w * sin(i * pi / 3)
                for i in range(6)
            ]
        )
    skin(c, rows, g, False)


def lily(p, h, g, a=0):
    R = M.Rotation(-a, 3, "Y")
    pts = [V(p) + R @ V((x, -z, y)) * h for x, y, z in lilypts]
    mesh(
        "gold",
        pts,
        lilyfaces,
        [[((lilypts[i][0] + 0.35) / 0.7, lilypts[i][1]) for i in f] for f in lilyfaces],
        g,
        False,
    )


def cross(p, h, g):
    p = V(p)
    path(
        "gold",
        [p - Z * 0.58 * h, p, p + Z * 0.34 * h],
        [0.073 * h, 0.042 * h, 0.074 * h],
        g,
        8,
        0.58,
    )
    path(
        "light",
        [p - X * 0.31 * h, p, p + X * 0.31 * h],
        [0.074 * h, 0.042 * h, 0.074 * h],
        g,
        8,
        0.55,
    )
    lily(p + Z * 0.19 * h, h * 0.36, g)
    gem("ember", p - Y * 0.05 * h, h * 0.065, g)


def halo(p, r, g, count=12):
    ring("gold", p, r, 0.016, g, X, Y)
    ring("light", p, r * 0.88, 0.006, g, X, Y)
    for j in range(count):
        a = tau * j / count
        d = X * cos(a) + Y * sin(a)
        path(
            "gold",
            [
                V(p) + d * r * 0.8,
                V(p) + d * r,
                V(p) + d * r * (1.4 if j % 3 == 0 else 1.14),
            ],
            [0.003, 0.026, 0.001],
            g,
            5,
        )


def eye(p, r, g, c="iris", n=24):
    p = V(p)
    lathe_eye = [
        (1, 0),
        (0.94, 0.27),
        (0.8, 0.43),
        (0.61, 0.53),
        (0.38, 0.59),
        (0.25, 0.61),
        (0.04, 0.62),
    ]
    for k, col in enumerate(("bronze", "page", "page", c, c, "jet")):
        skin(
            col,
            [
                [
                    p
                    + r * (X * cos(tau * i / n) * d + Z * sin(tau * i / n) * d - Y * y)
                    for i in range(n)
                ]
                for d, y in lathe_eye[k : k + 2]
            ],
            g,
            False,
        )
    gem("jet", p - Y * r * 0.614, r * 0.052, g, 8)
    gem("star", p + r * (-0.21 * X - 0.61 * Y + 0.24 * Z), r * 0.082, g, 8)


def wings(p, side, angle, size, tag, parent, amount=11):
    p = V(p)
    U = X * side * cos(angle) + Z * sin(angle)
    D = X * side * sin(angle) - Z * cos(angle)

    def pt(x, z, y=0):
        return p + size * (x * U + z * D + y * Y)

    a = bone("Pinion" + tag, p, parent)
    e = bone("Elbow" + tag, pt(0.35, -0.13), a)
    f = bone("Fan" + tag, pt(0.64, -0.2), e)
    path(
        "wine",
        [p, pt(0.32, -0.14), pt(0.68, -0.21), pt(0.94, -0.35)],
        [0.083 * size, 0.12 * size, 0.073 * size, 0.002],
        [a, e, f, f],
        10,
    )
    for layer in range(3):
        for j in range(amount - layer * 2):
            t = j / (amount - layer * 2 - 1)
            x = 0.08 + 0.63 * t
            z = 0.04 - 0.26 * t
            w = size * (0.101 - layer * 0.014)
            length = (1 - 0.25 * t) * [1, 0.74, 0.48][layer]
            y = 0.064 - 0.078 * layer - 0.046 * t
            start = pt(x, z, y)
            end = pt(
                x + length * (0.23 + 0.78 * t),
                z + length * (0.65 - 0.85 * t),
                y + 0.06 * sin(t * 4),
            )
            bend = size * (U * 0.065 + D * 0.092)
            mid = (start + end) / 2 + bend
            g = a if t < 0.25 else e if t < 0.63 else f
            ps = [
                start,
                start.lerp(mid, 0.56),
                mid,
                mid.lerp(end, 0.56) + bend * 0.19,
                mid.lerp(end, 0.87),
                end,
            ]
            rs = [0.23 * w, 0.8 * w, w, 0.68 * w, 0.29 * w, 0.001]
            path(["wine", "plume", "gold"][layer], ps, rs, g, 6, 0.23)
            if layer == 0:
                path(
                    "plume",
                    [q - Y * w * 0.21 for q in ps],
                    [k * 0.92 for k in rs],
                    g,
                    6,
                    0.19,
                )
            if layer > 0:
                path(
                    "light",
                    [ps[0] - Y * w * 0.14, ps[2] - Y * w * 0.25, ps[4] - Y * w * 0.11],
                    [0.002, 0.005, 0.001],
                    g,
                    4,
                )
    path(
        "gold",
        [
            pt(0, 0, -0.084),
            pt(0.32, -0.14, -0.124),
            pt(0.68, -0.22, -0.081),
            pt(0.94, -0.35, -0.012),
        ],
        [0.016, 0.039, 0.022, 0.001],
        [a, e, f, f],
        7,
    )


def wheel():
    P = Z * 1.58
    g = bone("Oracle", P, "Body")
    eye(P, 0.555, g, "sea" if idx == 1 else "iris", 64)
    # Convex rear housing and overlapping shutters behind the ocular dome.
    path(
        "ink",
        [P + Y * t for t in (-0.012, 0.033, 0.132, 0.251, 0.348, 0.405, 0.437)],
        [0.554, 0.556, 0.53, 0.452, 0.321, 0.179, 0.021],
        g,
        48,
        1,
        Z,
    )
    for j in range(16):
        t = tau * j / 16
        d = X * cos(t) + Z * sin(t)
        w = Z * cos(t) - X * sin(t)
        ps = [
            P + d * 0.545,
            P + d * 0.504 + Y * 0.196 + w * 0.056,
            P + d * 0.383 + Y * 0.321 + w * 0.097,
            P + d * 0.218 + Y * 0.413 + w * 0.069,
            P + Y * 0.467 + d * 0.04,
        ]
        path(
            "bronze" if j % 2 else "gold",
            ps,
            [0.016, 0.091, 0.068, 0.041, 0.003],
            g,
            7,
            0.32,
            d + Y,
        )
    ring("gold", P + Y * 0.421, 0.186, 0.019, g)
    gem("ember", P + Y * 0.453, (0.122, 0.032, 0.122), g)
    for j in range(3):
        r = [1.14, 0.88, 0.635][j]
        a = [0, 0.72, -0.57][j]
        A = X * cos(a) + Y * sin(a)
        k = bone("Orbit" + str(j), P, "Body")
        ring(["gold", "wine", "bronze"][j], P, r, 0.067, k, A, Z, 96)
        for d in S:
            ring("light", P, r + d * 0.072, 0.011, k, A, Z, 96)
        for i in range([16, 12, 20][j]):
            t = tau * i / [16, 12, 20][j]
            D = A * sin(t) + Z * cos(t)
            q = P + r * D
            if j == 0:
                lily(q + D * 0.084, 0.32 if not i % 4 else 0.46, k, t)
                ring("gold", q - Y * 0.048, 0.105, 0.021, k, n=20)
                eye(q - Y * 0.062, 0.092, k, "iris", 12)
                u = t + pi / 16
                d = X * sin(u) + Z * cos(u)
                path(
                    "light",
                    [P + d * 0.93, P + d * 1.14, P + d * 1.39],
                    [0.002, 0.039, 0.001],
                    k,
                    5,
                )
            elif j == 1:
                gem("ember", q, 0.071, k, 8)
            else:
                path(
                    "gold",
                    [q - D * 0.106, q, q + D * (0.23 if i % 2 else 0.14)],
                    [0.002, 0.049, 0.002],
                    k,
                    6,
                )
    for i in range(24):
        t = tau * i / 24
        d = X * sin(t) + Z * cos(t)
        q = P + d * 0.49 - Y * 0.16
        path(
            "jet",
            [q, q + d * 0.082 - Y * 0.07, q + d * 0.17],
            [0.013, 0.036, 0.001],
            g,
            6,
        )
    if idx == 3:
        for s in S:
            for j in (-1, 0, 1):
                wings(
                    (s * 0.73, 0.41, 1.58 + j * 0.48),
                    s,
                    j * 0.96 + 0.24,
                    1.07,
                    str((s, j)),
                    "Body",
                    9,
                )


for module in ["figures.py", "relics.py", "pipeline.py"]:
    exec(compile(Path(module).read_text(), module, "exec"))
