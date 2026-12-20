from pathlib import Path as P
import json, gzip, base64, hashlib, struct, subprocess, os, re

os.chdir(P(__file__).resolve().parent)
subprocess.run(
    [
        "./node_modules/.bin/esbuild",
        "studio.js",
        "--bundle",
        "--minify",
        "--outfile=studio.bundle.js",
    ],
    check=True,
)
src = P("Studies.html").read_text()
items = json.loads(src.split("window.catalog=", 1)[1].split("</script>", 1)[0])
assert len(items) == len(set(d["name"] for d in items)) == 48
cache = P("Reels")
cache.mkdir(exist_ok=True)
log = {}
drafts = {}
# Published drafts live in Atelier/Rank2; a scratch checkout can point RANK2 elsewhere.
rank2 = P(os.environ.get("RANK2", "Rank2" if P("Rank2/editions.json").is_file() else "../rank2")).resolve()
for i, d in enumerate(items):
    folder = P("Finals") / d["faction"].replace(" ", "") / d["name"]
    d["studyHash"] = hashlib.sha256(
        (P("models") / d["name"] / "model.glb").read_bytes()
    ).hexdigest()
    d["takes"] = {}
    log[d["name"]] = {}
    for tier, opts in [
        ("Master", ["model", "L0", "LOD0", "final", "hero", d["name"]]),
        ("Mobile", ["mobile", "lane", "L1", "LOD1", "model_LOD1", "lod1"]),
        ("Far", ["L2", "LOD2", "lod2", "model_LOD2"]),
    ]:
        files = {f.stem.lower(): f for f in folder.glob("*.glb")}
        f = next((files[k.lower()] for k in opts if k.lower() in files), None)
        if not f:
            continue
        buf = f.read_bytes()
        try:
            assert (
                buf[:4] == b"glTF" and len(buf) == struct.unpack_from("<I", buf, 8)[0]
            )
            g = json.loads(buf[20 : 20 + struct.unpack_from("<I", buf, 12)[0]])
            assert g["meshes"] and g["scenes"]
            assert not any("uri" in x for x in g.get("images", []) + g["buffers"])
            assert buf != (P("models") / d["name"] / "model.glb").read_bytes()
        except (AssertionError, KeyError, ValueError, struct.error):
            print("Invalid:", f)
            continue
        h = hashlib.sha256(buf).hexdigest()
        out = cache / (h + ".js")
        if not out.exists():
            out.write_text(
                'window.reel["'
                + h
                + '"]="'
                + base64.b64encode(gzip.compress(buf, 3, mtime=0)).decode()
                + '";'
            )
        log[d["name"]][tier] = dict(path=str(f), sha256=h)
        d["takes"][tier] = h
    # Rank 2 drafts live outside Atelier; the originals stay untouched.
    upgrade = rank2 / d["faction"].replace(" ", "") / d["name"]
    for tier, fname in [("Rank2", "Rank2.glb"), ("Rank2 Mobile", "Rank2-mobile.glb")]:
        f = upgrade / fname
        if not f.is_file() or "Master" not in d["takes"]:
            continue
        buf = f.read_bytes()
        if buf[:4] != b"glTF" or len(buf) != struct.unpack_from("<I", buf, 8)[0]:
            print("Invalid:", f)
            continue
        g = json.loads(buf[20 : 20 + struct.unpack_from("<I", buf, 12)[0]])
        if not g.get("meshes") or any("uri" in x for x in g.get("images", []) + g["buffers"]):
            print("Invalid:", f)
            continue
        h = hashlib.sha256(buf).hexdigest()
        out = cache / (h + ".js")
        if not out.exists():
            out.write_text('window.reel["' + h + '"]="' + base64.b64encode(gzip.compress(buf, 3, mtime=0)).decode() + '";')
        drafts.setdefault(d["name"], {})[tier] = dict(path=str(f), sha256=h)
        d["takes"][tier] = h
    if (upgrade / "info.json").is_file():
        d["rank2"] = json.loads((upgrade / "info.json").read_text())
    if "Master" not in d["takes"]:
        d["takes"] = {}
P("editions.json").write_text(json.dumps(log, indent=2))
P("rank2.json").write_text(json.dumps(drafts, indent=2))
print(
    "Masters",
    sum("Master" in d["takes"] for d in items),
    "rank 2",
    sum("Rank2" in d["takes"] for d in items),
    "mobile",
    sum("Mobile" in d["takes"] for d in items),
)
html = (
    P("desk.html")
    .read_text()
    .replace("</style>", "<css></style>")
    .replace("<css>", P("studio.css").read_text())
    .replace(
        "<div id=list>",
        "<button id=scan>Open Finals folder…</button><input type=file id=local hidden webkitdirectory multiple><div id=list>",
    )
    .replace(
        "<div id=list>",
        "<select id=availability aria-label='Edition filter'><option value=''>All editions</option><option>Available</option><option>Missing</option></select><div id=list>",
    )
    .replace(
        "<div id=stage>",
        "<nav id=editions><button>Study</button><button>Master</button><button>Mobile</button><button>Far</button><button>Compare</button><button>Rank 2</button><button>Upgrade</button></nav><div id=stage><div id=labels hidden><b>STUDY</b><span>MASTER</span></div><p id=upgrade hidden></p>",
    )
    .replace(
        "<nav id=views>",
        "<nav id=timeline><button id=play>Play</button><select id=clip aria-label='Clip'></select><input id=seek type=range min=0 max=1000 value=0 aria-label='Time'><output id=time></output></nav><nav id=views>",
    )
    .replace(
        "<small>Geometry audit</small>",
        "<small>Inspection</small><select id=light aria-label='Lighting'><option>Gallery</option><option>Moonlight</option><option>Furnace</option></select><select id=mat aria-label='Material'></select><p id=pbr></p><small>Geometry audit</small>",
    )
    .replace(
        "Static studies · No skeleton or UVs. Closed parts can still overlap. Dimensions in metres, width × depth × height.",
        "Width × depth × height. Counts include mesh instances. Frame time is browser cadence, not device GPU time.",
    )
    .replace("CATALOG_DATA", json.dumps(items))
    .replace(
        "DESK_BUNDLE",
        "/*"
        + P("node_modules/three/LICENSE").read_text()
        + "*/"
        + P("studio.bundle.js").read_text().replace("</script", r"<\/script"),
    )
)
P(".review.tmp").write_text(html)
P(".review.tmp").replace("Reliquary.html")
