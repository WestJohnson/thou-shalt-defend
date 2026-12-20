"""Open Reliquary.html, exercise the Rank 2 / Upgrade editions and save shots.

Usage: rank2_check.py <Reliquary dir> <out dir> [unit name ...]
Waits on the stage's own ready flag instead of fixed sleeps.
"""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

site, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
data = json.loads((site / "rank2.json").read_text())
units = sys.argv[3:] or list(data)
report, errors = [], []

with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", args=["--enable-gpu"])
    p = b.new_page(viewport=dict(width=1440, height=900))
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: m.type == "error" and errors.append(m.text))
    p.goto((site / "Reliquary.html").resolve().as_uri())

    def ready(edition=None):
        # studio.js sets #stage data-ready to the unit name once the GLB has mounted.
        p.wait_for_function("e=>{const s=document.querySelector('#stage');return s.dataset.ready&&(!e||s.dataset.edition===e)}", arg=edition, timeout=60000)

    ready()
    for name in units:
        p.fill("#query", name)
        p.locator("#list button").filter(has_text=name).first.click()
        ready()
        row = {"unit": name}
        for edition in ["Rank 2", "Upgrade"]:
            p.get_by_role("button", name=edition, exact=True).click()
            ready(edition)
            p.wait_for_timeout(150)  # one settled frame after the GLB mounts
            row[edition] = info = p.evaluate("""()=>({kicker:document.querySelector('#kicker').textContent,
              labels:document.querySelector('#labels').hidden?null:document.querySelector('#labels').innerText.replace(/\\n/g,' | '),
              caption:document.querySelector('#upgrade').hidden?null:document.querySelector('#upgrade').textContent,
              clips:[...document.querySelectorAll('#clip option')].map(o=>o.textContent),
              stats:document.querySelector('#stats').textContent.slice(0,160)})""")
            shot = out / f"{name.replace(' ', '_')}-{edition.replace(' ', '')}.png"
            p.screenshot(path=str(shot))
            info["shot"] = str(shot)
        report.append(row)
    p.fill("#query", "")
    b.close()

(out / "report.json").write_text(json.dumps({"units": report, "errors": errors}, indent=2))
for r in report:
    print(r["unit"], "|", r["Rank 2"]["kicker"], "|", r["Upgrade"]["labels"], "|", r["Rank 2"]["clips"])
print("errors", errors)
