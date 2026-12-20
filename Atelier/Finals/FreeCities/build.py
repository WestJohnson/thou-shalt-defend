from pathlib import Path
import sys

for src in ["foundry", "machines", "people", "sites"]:
    path = Path(__file__).with_name(src + ".py")
    if path.exists():
        exec(compile(path.read_text(), str(path), "exec"))
for idx in map(int, sys.argv[sys.argv.index("--") + 1 :]):
    for low in (False, True):
        b.ops.wm.read_factory_settings(use_empty=True)
        b.context.preferences.filepaths.save_version = 0
        parts = {}
        rig = {}
        mats = {}
        images = {}
        random.seed(idx)
        joint("Root", parent=None)
        (
            site
            if 41 <= idx <= 44
            else person
            if idx in (34, 35, 37, 38, 39, 40)
            else machine
        )()
        finish()
