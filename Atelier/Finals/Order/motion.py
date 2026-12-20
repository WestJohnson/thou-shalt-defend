"""Evaluate every frame of both exported actions on the full-resolution mesh."""

from pathlib import Path
import bpy as b, numpy as np, json, sys
from mathutils import Vector

for name in sys.argv[sys.argv.index("--") + 1 :]:
    folder = Path(name).resolve()
    b.ops.wm.read_factory_settings(use_empty=True)
    sc = b.context.scene
    sc.render.fps = 30
    b.ops.import_scene.gltf(filepath=str(folder / "L0.glb"))
    rig = next(o for o in sc.objects if o.type == "ARMATURE")
    model = next(o for o in sc.objects if o.type == "MESH")
    root = rig.pose.bones["Root"]
    results = {}
    for tr in rig.animation_data.nla_tracks:
        tr.mute = True
    for action in b.data.actions:
        rig.animation_data.action = action
        start, end = map(round, action.frame_range)
        rest = None
        frames = []
        previous = None
        for frame in range(start, end + 1):
            sc.frame_set(frame)
            dg = b.context.evaluated_depsgraph_get()
            ob = model.evaluated_get(dg)
            pos = np.empty(len(ob.data.vertices) * 3, np.float32)
            ob.data.vertices.foreach_get("co", pos)
            pos = pos.reshape(-1, 3)
            assert np.isfinite(pos).all()
            anchor = np.array(rig.evaluated_get(dg).pose.bones["Root"].matrix)
            if rest is None:
                rest = pos
                first = anchor
            assert np.allclose(first, anchor, atol=0.00001)
            frames.append(
                dict(
                    frame=frame,
                    min=pos.min(0).tolist(),
                    max=pos.max(0).tolist(),
                    step=float(np.linalg.norm(pos - previous, axis=1).max())
                    if previous is not None
                    else 0,
                )
            )
            previous = pos
        results[action.name] = dict(
            samples=len(frames),
            seam=float(np.linalg.norm(pos - rest, axis=1).max()),
            peakStep=max(x["step"] for x in frames),
            frames=frames,
        )
        assert (
            results[action.name]["seam"] < 0.003
            and results[action.name]["peakStep"] > 0.00001
        )
    (folder / "motion.json").write_text(json.dumps(results, indent=1))
    print(
        "FRAMES",
        name,
        [(k, v["samples"], round(v["peakStep"], 4)) for k, v in results.items()],
        flush=True,
    )
