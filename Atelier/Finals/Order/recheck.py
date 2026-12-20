import sys, runpy, json
from pathlib import Path

items = sys.argv[sys.argv.index("--") + 1 :]
sys.argv = sys.argv[: sys.argv.index("--") + 1]
context = runpy.run_path("order.py")
check = context["check"]
clean = runpy.run_path("dedup.py")["clean"]
for item in items:
    i = int(item)
    name = context["names"][i]
    folder = Path(name).resolve()
    clean(folder / "L2.glb")
    check.__globals__.update(idx=i, name=name, folder=folder)
    out = folder / "audit.json"
    stats = json.loads(out.read_text())
    stats[2] = check(2)
    out.write_text(json.dumps(stats, indent=2))
