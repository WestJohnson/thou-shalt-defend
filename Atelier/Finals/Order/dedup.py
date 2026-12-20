"""Remove coincident index triples that QEM can leave on collapsed details.
Keep vertex data and all view offsets intact. Only touch generated LODs.
"""

import struct, json
from pathlib import Path


def clean(f):
    data = bytearray(f.read_bytes())
    end = 20 + struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:end])
    off = end + 8
    removed = 0
    for mesh in doc["meshes"]:
        for p in mesh["primitives"]:
            a = doc["accessors"][p["indices"]]
            view = doc["bufferViews"][a["bufferView"]]
            assert "byteStride" not in view and p.get("mode", 4) == 4
            fmt = "<3" + {5123: "H", 5125: "I", 5121: "B"}[a["componentType"]]
            width = struct.calcsize(fmt)
            start = off + view.get("byteOffset", 0) + a.get("byteOffset", 0)
            seen = set()
            keep = []
            for j in range(a["count"] // 3):
                t = struct.unpack_from(fmt, data, start + j * width)
                key = tuple(sorted(t))
                if key in seen:
                    removed += 1
                    continue
                seen.add(key)
                keep.append(t)
            if len(keep) * 3 == a["count"]:
                continue
            for j, t in enumerate(keep):
                struct.pack_into(fmt, data, start + j * width, *t)
            a["count"] = len(keep) * 3
            if "min" in a:
                a["min"] = [min(map(min, keep))]
            if "max" in a:
                a["max"] = [max(map(max, keep))]
    if removed:
        js = json.dumps(doc, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        blob = (
            struct.pack(
                "<4sIII4s", b"glTF", 2, 20 + len(js) + len(data) - end, len(js), b"JSON"
            )
            + js
            + data[end:]
        )
        temp = f.with_suffix(".clean")
        temp.write_bytes(blob)
        temp.replace(f)
    print("Duplicate triangles removed:", f, removed)


if __name__ == "__main__":
    import sys

    for name in sys.argv[1:]:
        clean(Path(name) / "L2.glb")
