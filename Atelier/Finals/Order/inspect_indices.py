import struct, json, sys, collections
from pathlib import Path

for name in sys.argv[1:]:
    f = Path(name) / "L2.glb"
    d = f.read_bytes()
    end = 20 + struct.unpack_from("<I", d, 12)[0]
    doc = json.loads(d[20:end])
    off = end + 8

    def fetch(i):
        a = doc["accessors"][i]
        v = doc["bufferViews"][a["bufferView"]]
        fmt = (
            "<"
            + {"SCALAR": "", "VEC3": "3"}[a["type"]]
            + {5123: "H", 5125: "I", 5126: "f", 5121: "B"}[a["componentType"]]
        )
        p = off + v["byteOffset"] + a.get("byteOffset", 0)
        return [
            struct.unpack_from(
                fmt, d, p + j * v.get("byteStride", struct.calcsize(fmt))
            )
            for j in range(a["count"])
        ]

    print(name)
    for pr in doc["meshes"][0]["primitives"]:
        pos = fetch(pr["attributes"]["POSITION"])
        ix = [x[0] for x in fetch(pr["indices"])]
        fs = [tuple(ix[j : j + 3]) for j in range(0, len(ix), 3)]
        eq = sum(len(set(t)) != 3 for t in fs)
        dup = len(fs) - len(set(tuple(sorted(t)) for t in fs))
        co = sum(len(set(pos[i] for i in t)) != 3 for t in fs)
        if eq + dup + co:
            print(doc["materials"][pr["material"]]["name"], eq, dup, co)
