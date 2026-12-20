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

    if "roster" in sys.argv:
        import base64

        page.set_viewport_size({"width": 1120, "height": 825})
        page.wait_for_timeout(250)
        hashes = set()
        frames = []
        results = []
        for i, r in enumerate(records):
            pick(i)
            assert loc("#stage").get_attribute("data-edition") == "Master", r
            for tier in ["Master", "Mobile", "Study"] + (
                ["Far"] if page.evaluate("i=>!!catalog[i].takes.Far", i) else []
            ):
                if tier != "Master":
                    edition(tier, i)
                photo = frame()
                img = Image.open(io.BytesIO(base64.b64decode(photo.split(",")[1])))
                assert img.convert("L").getextrema()[1] > 45, (i, tier)
                h = hashlib.sha256(photo.encode()).hexdigest()
                hashes.add(h)
                results.append(
                    [
                        r["name"],
                        tier,
                        h,
                        loc("#stats").inner_text(),
                        loc("#status").inner_text(),
                    ]
                )
                if tier == "Master":
                    frames.append((r["name"], img))
            if i % 6 == 5:
                print(i, errors, flush=True)
        montage(frames[30:], "plate")
        montage(frames[:30], "other")
        print("Unique", len(hashes), "of", len(results))
        Path("Proof/frames.json").write_text(json.dumps(results))
        assert not errors
        sys.exit()
    take("studio")
    m = []
    for name in [
        "Front",
        "Side",
        "Back",
        "Fit",
        "Clay",
        "Wire",
        "Silhouette",
        "Color",
        "Moonlight",
        "Furnace",
        "Gallery",
    ]:
        if name in ["Moonlight", "Furnace", "Gallery"]:
            loc("#light").select_option(label=name)
        else:
            btn(name)
        m.append((name, capture()))
    loc("#mat").select_option(index=1)
    assert "metal" in loc("#pbr").inner_text()
    m.append(("Isolated material", capture()))
    loc("#mat").select_option(index=0)
    loc("#part").select_option(index=1)
    loc("#part").select_option(index=0)
    montage(m, "looks")
    f = frame()
    btn("Play")
    page.wait_for_timeout(700)
    btn("Pause")
    assert frame() != f and float(loc("#time").inner_text().split()[0]) > 0
    loc("#seek").fill("580")
    assert frame() != f
    for i in [37, 41, 45]:
        pick(i)
        edition("Compare", i)
        take("compare" + str(i))
        edition("Master", i)
    pick(37)
    loc("#stars button").nth(3).click()
    loc("#decision").select_option("Revise")
    loc("#notes").fill("Check brass")
    edition("Study", 37)
    assert loc("#notes").input_value() == ""
    loc("#notes").fill("study")
    page.reload()
    ready(37)
    assert loc("#notes").input_value() == "Check brass"
    assert loc("#stars .on").count() == 4
    for t in ["export", "glb"]:
        with page.expect_download() as d:
            loc("#" + t).click()
        raw = Path(d.value.path()).read_bytes()
        if t == "export":
            reviews = raw
            assert len(json.loads(raw)["reviews"]) == 2
        else:
            assert (
                raw == Path("Finals/FreeCities/Field Engineer/model.glb").read_bytes()
            )
    loc("#stars button").last.click()
    page.on("dialog", lambda d: d.accept())
    loc("#file").set_input_files(
        {"name": "r.json", "mimeType": "application/json", "buffer": reviews}
    )
    page.wait_for_function('document.querySelectorAll("#stars .on").length===4')
    loc("#query").fill("Regent")
    assert loc("#list button").count() == 1
    loc("#query").fill("")
    loc("#faction").select_option("Grove")
    assert loc("#list button").count() == 15
    loc("#faction").select_option(index=0)
    page.keyboard.press("Tab")
    page.evaluate("document.activeElement.blur()")
    page.keyboard.press("ArrowRight")
    ready(38)
    page.keyboard.press("ArrowLeft")
    ready(37)
    for w in [768, 375]:
        page.set_viewport_size({"width": w, "height": 900})
        page.wait_for_timeout(260)
        take(str(w))
        print(w, page.evaluate("[document.body.scrollWidth,innerWidth,scrollY]"))
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
    page.set_viewport_size({"width": 1440, "height": 928})
    page.wait_for_timeout(200)
    import tempfile, shutil

    with tempfile.TemporaryDirectory() as td:
        folder = Path(td) / "FreeCities"
        target = folder / "Armillary Sphere"
        target.mkdir(parents=True)
        shutil.copy("Finals/FreeCities/Armillary Sphere/model.glb", target)
        loc("#local").set_input_files(str(folder))
        page.wait_for_function(
            'document.querySelector("#kicker").textContent.includes("Missing final")'
        )
        ready(37)
        assert page.get_by_role("button", name="Master", exact=True).is_disabled()
        take("missing")
        pick(47)
        assert loc("#stage").get_attribute("data-edition") == "Master"
        loc("#availability").select_option("Missing")
        assert loc("#list button").count() == 13
    print("All interaction checks finished", errors)
    assert not errors
