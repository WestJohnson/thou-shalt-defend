from playwright.sync_api import sync_playwright
from pathlib import Path
import json, sys, hashlib, zipfile

records = json.loads(Path("audit.json").read_text())
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        headless=True,
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    )
    page = b.new_page(viewport={"width": 1440, "height": 928})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(8000)

    def ready(n):
        page.wait_for_function(
            'n=>document.querySelector("#stage").dataset.ready===n',
            arg=records[n]["name"],
        )
        page.wait_for_timeout(60)

    def snap(n):
        page.screenshot(path=n + ".jpg", quality=85)

    from PIL import Image, ImageOps, ImageDraw
    import io

    folder = Path("Proof")
    folder.mkdir(exist_ok=True)
    page.set_default_timeout(20000)
    page.on(
        "request", lambda r: errors.append(r.url) if r.url.startswith("http") else None
    )
    page.goto(Path("Reliquary.html").resolve().as_uri())
    ready(37)
    loc = page.locator

    def take(n):
        page.screenshot(path=f"Proof/{n}.jpg", quality=91)

    def btn(t):
        page.get_by_role("button", name=t, exact=True).click()

    def edition(t, i):
        btn(t)
        ready(i)
        assert loc("#stage").get_attribute("data-edition") == t

    def pick(i):
        page.evaluate(
            'i=>{const q=document.querySelector("#query");q.value="";q.dispatchEvent(new Event("input"));document.querySelectorAll("#list button")[i].click()}',
            i,
        )
        ready(i)

    def frame():
        return page.evaluate(
            'document.querySelector("canvas").toDataURL("image/jpeg",.8)'
        )

    def capture():
        return Image.open(io.BytesIO(loc("#stage").screenshot())).convert("RGB")

    def montage(images, n):
        out = Image.new("RGB", (1400, 280 * ((len(images) + 3) // 4)), "#12161e")
        draw = ImageDraw.Draw(out)
        for j, (name, im) in enumerate(images):
            im.thumbnail((349, 250))
            x = j % 4 * 350
            y = j // 4 * 280
            out.paste(im, (x + (350 - im.width) // 2, y))
            draw.text((x + 12, y + 255), name, fill="#ffce86")
        out.save("Proof/" + n + ".jpg", quality=93)

    page.set_viewport_size({"width": 1120, "height": 825})
    mont = []
    motion = {}
    for i in range(30, 48):
        pick(i)
        initial = frame()
        loc("#seek").fill("370")
        page.wait_for_timeout(70)
        later = frame()
        assert initial != later, records[i]["name"]
        motion[records[i]["name"]] = [
            loc("#clip").input_value(),
            loc("#time").inner_text(),
        ]
        mont.append((records[i]["name"], capture()))
    montage(mont, "motion")
    print("Changed poses", len(motion), flush=True)
    btn("Play")
    page.wait_for_function(
        'document.querySelector("#cadence").innerText.includes("ms")', timeout=90000
    )
    btn("Pause")
    motion["Armillary Sphere p95 / Chrome SwiftShader"] = loc("#cadence").inner_text()
    print(motion["Armillary Sphere p95 / Chrome SwiftShader"], flush=True)
    page.evaluate(
        "()=>{const buttons=document.querySelectorAll('#list button');for(const i of [12,17,34,44,42,3,41])buttons[i].click()}"
    )
    ready(41)
    page.wait_for_timeout(1000)
    ready(41)
    before = frame()
    bb = loc("#stage").bounding_box()
    x = bb["x"] + bb["width"] / 2
    y = bb["y"] + bb["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 100, y - 12, steps=5)
    page.mouse.up()
    assert before != frame()
    before = frame()
    page.mouse.wheel(0, -140)
    page.wait_for_timeout(300)
    assert before != frame()
    print("drag, zoom and rapid navigation", errors)
    assert not errors
    Path("Proof/motion.json").write_text(json.dumps(motion, indent=2))
