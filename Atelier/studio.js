import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const $ = (s) => document.getElementById(s),
  data = window.catalog,
  store = "tsd.review.v1",
  area = $("stage"),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(31, 1, 0.005, 200),
  loader = new GLTFLoader();
let reviews = {},
  current = 0,
  visible = [],
  token = 0,
  root,
  renderer,
  ctrl,
  mode = "Color",
  view = "Fit",
  orbit = false,
  raw,
  dist,
  center,
  frame = 0;
try {
  reviews = JSON.parse(localStorage.getItem(store) || "{}");
} catch {}
const lights = [
  [0xffeed6, 3.15, 4, 6, 5],
  [0xabcaff, 1.55, -4, 2, 3],
  [0xffcd91, 3, -1, 4, -4],
];
scene.add(new T.HemisphereLight(0xfff4e9, 0x8d8aa7, 1.55));
for (const [c, p, x, y, z] of lights) {
  let l = new T.DirectionalLight(c, p);
  l.position.set(x, y, z);
  scene.add(l);
}
const materials = {
  Clay: new T.MeshStandardMaterial({ color: 0xdab99b, roughness: 0.9 }),
  Wire: new T.MeshBasicMaterial({ wireframe: true, color: 0xfeda97 }),
  Silhouette: new T.MeshBasicMaterial({ color: 0xffedcd }),
};
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
let edition = "Master",
  mixer,
  clips = [],
  action,
  playing = false,
  last = 0,
  samples = [],
  surface = [],
  stats,
  active,
  base,
  shadow;
// Paired editions show [shown, left-hand comparison]. Rank 2 drafts are reviewed under their own hash.
const pairs = {
    Compare: ["Master", "Study"],
    Upgrade: ["Rank2 Mobile", "Mobile"],
    "Rank 2": ["Rank2"],
  },
  tierOf = (e) => (pairs[e] || [e])[0],
  paired = () => !!pairs[edition]?.[1],
  rankEdition = () => edition === "Rank 2" || edition === "Upgrade";
const reviewKey = (d) =>
    edition === "Study" || !d.takes.Master
      ? d.name
      : rankEdition() && d.takes.Rank2
        ? d.name + "::rank2::" + d.takes.Rank2
        : d.name + "::" + d.takes.Master,
  key = () => reviewKey(data[current]);
const disk = new Map();
async function digest(buf) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", buf)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
$("scan").onclick = () => $("local").click();
$("local").onchange = async (e) => {
  const files = Array.from(e.target.files);
  e.target.value = "";
  let updates = [],
    reject = 0;
  const folders = new Set(
    files
      .flatMap((f) => f.webkitRelativePath.split("/"))
      .filter((k) => ["Order", "Grove", "FreeCities", "Landmarks"].includes(k)),
  );
  if (files.some((f) => f.webkitRelativePath.startsWith("Finals/")))
    for (let k of ["Order", "Grove", "FreeCities", "Landmarks"]) folders.add(k);
  if (!folders.size) return alert("Choose Finals or a faction folder.");
  $("scan").disabled = true;
  try {
    for (let d of data) {
      let faction = d.faction.replaceAll(" ", "");
      if (!folders.has(faction)) continue;
      const subset = files.filter((f) =>
        ("/" + f.webkitRelativePath).endsWith(
          "/" + faction + "/" + d.name + "/" + f.name,
        ),
      );
      let takes = {};
      for (let [tier, names] of Object.entries({
        Master: ["model", "l0", "lod0", "final", "hero", d.name.toLowerCase()],
        Mobile: ["mobile", "lane", "l1", "lod1", "model_lod1"],
        Far: ["l2", "lod2", "model_lod2"],
      })) {
        const f = names
          .map((n) => subset.find((f) => f.name.toLowerCase() === n + ".glb"))
          .find(Boolean);
        if (!f) continue;
        try {
          let buf = await f.arrayBuffer(),
            dv = new DataView(buf);
          if (
            dv.getUint32(0, true) !== 0x46546c67 ||
            dv.getUint32(8, true) !== buf.byteLength
          )
            throw Error("Invalid GLB");
          let meta = JSON.parse(
            new TextDecoder().decode(
              new Uint8Array(buf, 20, dv.getUint32(12, true)),
            ),
          );
          if (
            !meta.meshes?.length ||
            [...meta.buffers, ...(meta.images || [])].some((x) => x.uri)
          )
            throw Error("Not self-contained");
          let hash = await digest(buf);
          if (hash === d.studyHash) throw Error("Study duplicate");
          disk.set(hash, f);
          takes[tier] = hash;
        } catch (err) {
          reject++;
          console.warn(f.name, err.message);
        }
      }
      updates.push([d, takes.Master ? takes : {}]);
    }
    for (let [d, takes] of updates) d.takes = takes;
    $("scan").textContent =
      `Rescan · ${updates.filter((x) => x[1].Master).length} loaded${reject ? " · " + reject + " invalid" : ""}`;
    load(current);
  } finally {
    $("scan").disabled = false;
  }
};
window.reel = {};
const pending = new Map();
async function fetchTake(d, t) {
  const h = d.takes[t];
  let encoded = d.file;
  if (t !== "Study" && disk.has(h)) {
    let buf = await disk.get(h).arrayBuffer();
    if ((await digest(buf)) !== h) throw Error("File changed · rescan");
    let g = await loader.parseAsync(buf, "");
    g.bytes = buf;
    return g;
  }
  if (t !== "Study") {
    if (!h) throw Error("No " + t + " export");
    if (!pending.has(h))
      pending.set(
        h,
        new Promise((ok, fail) => {
          let el = document.createElement("script");
          el.src = "Reels/" + h + ".js";
          el.onload = () => {
            el.remove();
            ok(window.reel[h]);
            delete window.reel[h];
          };
          el.onerror = () =>
            fail(Error("Missing reel · refresh library with studio.py"));
          document.head.append(el);
        }),
      );
    try {
      encoded = await pending.get(h);
    } finally {
      pending.delete(h);
    }
  }
  let bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  const buf = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  if (h && crypto.subtle) {
    let hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", buf)),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
    if (hash !== h) throw Error("Reel digest mismatch");
  }
  const g = await loader.parseAsync(buf, "");
  g.bytes = buf;
  return g;
}
function paint() {
  if (!renderer) return;
  if (root && paired() && root.children.length === 2) {
    let axis = new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    for (let node of root.children)
      if (node.offset)
        node.position.copy(node.origin).addScaledVector(axis, node.offset);
  }
  renderer.render(scene, camera);
  if (root) $("draw").textContent = renderer.info.render.calls + " calls";
}
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  if (last && samples.length < 120) samples.push(now - last);
  last = now;
  if (samples.length === 120) {
    $("cadence").textContent =
      samples.sort((a, b) => a - b)[113].toFixed(1) + " ms";
    samples = [];
  }
  if (orbit) ctrl.update(dt);
  if (playing) {
    mixer.update(dt);
    sync();
  }
  paint();
  if (playing || orbit) frame = requestAnimationFrame(tick);
}
function schedule() {
  cancelAnimationFrame(frame);
  last = performance.now();
  samples = [];
  if (playing || orbit) frame = requestAnimationFrame(tick);
}
function toggle(on) {
  orbit = on;
  ctrl.autoRotate = on;
  $("spin").setAttribute("aria-pressed", on);
  schedule();
}
function play(on) {
  playing = on;
  $("play").textContent = on ? "Pause" : "Play";
  schedule();
}
function sync() {
  if (!action) return;
  $("seek").value = (1000 * action.time) / action.getClip().duration;
  $("time").textContent = action.time.toFixed(2) + " s";
}
function choose() {
  if (!clips.length) return;
  mixer.stopAllAction();
  action = mixer.clipAction(clips[$("clip").selectedIndex]).reset().play();
  mixer.update(0);
  sync();
  paint();
}
$("clip").onchange = choose;
$("play").onclick = () => play(!playing);
$("seek").oninput = (e) => {
  play(false);
  action.time =
    action.getClip().duration * Math.min(0.999999, e.target.value / 1000);
  mixer.update(0);
  sync();
  paint();
};
function lighting() {
  const index = $("light").selectedIndex;
  const palette = [
    [0xffe5c4, 0xb4ceff, 0xffbf83],
    [0x859dff, 0x79dedf, 0xf0d9ff],
    [0xff9235, 0xe3b3a1, 0xff4646],
  ][index];
  scene.children
    .filter((l) => l.isDirectionalLight)
    .forEach((l, i) => {
      l.color.setHex(palette[i]);
      l.intensity = [
        [2.1, 1, 3.4],
        [1.2, 0.7, 5],
        [2.7, 0.55, 4],
      ][index][i];
    });
  scene.environmentIntensity = [0.39, 0.19, 0.25][index];
  scene.children.find((l) => l.isHemisphereLight).intensity = [0.86, 0.29, 0.4][
    index
  ];
  area.parentElement.style.background = [
    "",
    "radial-gradient(#293f61,#09101e)",
    "radial-gradient(#653f39,#1a1319)",
  ][index];
  paint();
}
$("light").onchange = lighting;
function fit(v = "Fit") {
  if (!root || !ctrl) return;
  view = v;
  if (paired()) {
    let axis = new T.Vector3(
      ...({ Side: [0, 0, -1], Back: [-1, 0, 0] }[v] || [1, 0, 0]),
    );
    for (let node of root.children)
      if (node.origin)
        node.position.copy(node.origin).addScaledVector(axis, node.offset);
  }
  root.updateMatrixWorld(true);
  let bounds = new T.Box3();
  root.traverseVisible((m) => {
    if (m.isMesh) bounds.expandByObject(m, true);
  });
  if (bounds.isEmpty()) return;
  // Include the throw arc and string travel, not just the resting silhouette.
  if (
    action &&
    [
      "Catapult",
      "Trebuchet Launcher",
      "Windlass Trebuchet",
      "Crossbow",
    ].includes(data[current].name)
  ) {
    const original = action.time;
    for (const f of [0.22, 0.37, 0.5, 0.64, 0.8, 0]) {
      action.time = f * action.getClip().duration;
      mixer.update(0);
      root.updateMatrixWorld(true);
      root.traverseVisible((m) => {
        if (m.isMesh) bounds.expandByObject(m, true);
      });
    }
    action.time = original;
    mixer.update(0);
    root.updateMatrixWorld(true);
  }
  center = bounds.getCenter(new T.Vector3());
  const dir = new T.Vector3(
    ...{
      Front: [0, 0, 1],
      Back: [0, 0, -1],
      Side: [1, 0, 0],
      Fit: [paired() ? 0 : 0.42, 0.18, 1],
    }[v],
  ).normalize();
  camera.position.copy(center).add(dir);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  dist = 0;
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        let a = new T.Vector3(x, y, z)
          .sub(center)
          .applyQuaternion(camera.quaternion.clone().invert());
        dist = Math.max(
          dist,
          a.z +
            (1.08 * Math.max(Math.abs(a.x) / camera.aspect, Math.abs(a.y))) /
              Math.tan((camera.fov * Math.PI) / 360),
        );
      }
  camera.position.copy(center).addScaledVector(dir, dist);
  ctrl.target.copy(center);
  ctrl.maxDistance = dist * 6;
  ctrl.minDistance = 0.025;
  camera.far = Math.max(200, dist * 10);
  camera.updateProjectionMatrix();
  ctrl.update();
  paint();
}
function resize() {
  if (!renderer) return;
  camera.aspect = area.clientWidth / area.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(area.clientWidth, area.clientHeight, false);
  fit(view);
}
try {
  renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  pm.dispose();
  room.dispose();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const keyLight = scene.children.find((x) => x.isDirectionalLight);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1536, 1536);
  Object.assign(keyLight.shadow.camera, {
    left: -3,
    right: 3,
    top: 3,
    bottom: -3,
    near: 0.5,
    far: 19,
  });
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.normalBias = 0.008;
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.radius = 3;
  shadow = new T.Mesh(
    new T.PlaneGeometry(18, 18),
    new T.ShadowMaterial({ opacity: 0.31, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.009;
  shadow.receiveShadow = true;
  scene.add(shadow);
  lighting();
  area.prepend(renderer.domElement);
  ctrl = new OrbitControls(camera, renderer.domElement);
  ctrl.autoRotateSpeed = 1.7;
  ctrl.addEventListener("change", paint);
  new ResizeObserver(resize).observe(area);
  resize();
} catch (e) {
  $("banner").hidden = false;
  $("banner").textContent = "WebGL unavailable · static preview";
  $("fallback").style.display = "block";
  document
    .querySelectorAll("nav button,#part")
    .forEach((x) => (x.disabled = true));
}

function clean(node) {
  node?.traverse((m) => {
    if (m.isMesh) {
      m.geometry.dispose();
      let mat = m.native || m.material;
      for (let x of Object.values(mat)) if (x?.isTexture) x.dispose();
      mat.dispose();
      m.skeleton?.dispose();
    }
  });
}
function apply() {
  if (!root) return;
  shadow.visible =
    !$("mat").value && !$("part").value && ["Color", "Clay"].includes(mode);
  let mat = $("mat").value;
  for (let m of surface) {
    m.visible =
      (!$("part").value || m.groupKey === $("part").value) &&
      (!mat || m.native.uuid === mat);
    m.material = materials[mode] || m.native;
  }
  let s = surface.find((m) => m.native.uuid === mat)?.native;
  $("pbr").textContent = s
    ? `#${s.color.getHexString()} · metal ${s.metalness?.toFixed(2)} · rough ${s.roughness?.toFixed(2)} · ${s.map ? s.map.image.width + " px" : "solid"}`
    : "Select a material to isolate its surfaces.";
  for (let b of $("modes").children)
    b.setAttribute("aria-pressed", b.innerText === mode);
  paint();
}
$("mat").onchange = () => {
  $("part").value = "";
  apply();
  fit();
};
function topology(mesh) {
  const geo = mesh.geometry,
    index = geo.index,
    p = geo.attributes.position,
    remap = new Uint32Array(p.count),
    points = new Map(),
    edges = new Map();
  let collapsed = 0,
    open = 0,
    multi = 0;
  for (let i = 0; i < p.count; i++) {
    let key = [p.getX(i), p.getY(i), p.getZ(i)]
      .map((n) => Math.round(n * 1e6))
      .join(",");
    if (!points.has(key)) points.set(key, points.size);
    remap[i] = points.get(key);
  }
  const corner = (i) => remap[index ? index.getX(i) : i];
  function edge(a, b) {
    let k = Math.min(a, b) * p.count + Math.max(a, b);
    edges.set(k, (edges.get(k) || 0) + 1);
  }
  for (let j = 0; j < (index || p).count; j += 3) {
    let a = corner(j),
      b = corner(j + 1),
      c = corner(j + 2);
    if (a === b || b === c || a === c) {
      collapsed++;
      continue;
    }
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  for (let n of edges.values()) {
    if (n === 1) open++;
    if (n > 2) multi++;
  }
  return [collapsed, open, multi];
}
function audit(g) {
  let tri = 0,
    verts = 0,
    uv = 0,
    bones = new Set(),
    mats = new Map(),
    tex = new Set(),
    groups = new Set(),
    bad = 0;
  surface = [];
  g.scene.traverse((m) => {
    if (m.isBone) bones.add(m);
    if (!m.isMesh) return;
    surface.push(m);
    m.native = m.material;
    m.groupKey = m.name.replace(/_\d+$/, "") || m.parent.name || "Body";
    groups.add(m.groupKey);
    let a = m.geometry.attributes,
      p = a.position;
    verts += p.count;
    tri += (m.geometry.index || p).count / 3;
    if (a.uv) uv++;
    if (!a.normal) bad++;
    mats.set(m.material.uuid, m.material);
    for (let t of Object.values(m.material)) if (t?.isTexture) tex.add(t);
  });
  for (let k of groups) $("part").add(new Option(k, k));
  for (let [id, m] of mats) $("mat").add(new Option(m.name || "Unnamed", id));
  let size = new T.Box3().setFromObject(g.scene, true).getSize(new T.Vector3());
  $("scale").textContent =
    [size.x, size.z, size.y].map((x) => x.toFixed(2)).join(" × ") + " m";
  $("stats").innerHTML =
    Object.entries({
      Triangles: tri,
      Vertices: verts,
      Primitives: surface.length,
      Materials: mats.size,
      Maps: tex.size,
      Bones: bones.size,
      Clips: g.animations.length,
      GLB: (g.bytes.byteLength / 1048576).toFixed(2) + " MiB",
    })
      .map(([k, v]) => `<dt>${k}</dt><dd>${v.toLocaleString()}</dd>`)
      .join("") +
    "<dt>Viewport</dt><dd id=draw></dd><dt>p95 frame</dt><dd id=cadence>Play / Orbit</dd>";
  const [flat, open, non] = surface
    .map(topology)
    .reduce((a, r) => r.map((v, i) => v + a[i]), [0, 0, 0]);
  $("status").textContent =
    `UV ${uv}/${surface.length} · ${bad} missing normals · ${flat} collapsed faces · ${open} boundary / ${non} shared >2 edges. Welded per primitive; seams may count.`;
  $("status").style.color = flat || open || non ? "#ffcf87" : "#98dbbd";
}
function mount(g, x, ref = null) {
  const wrapper = new T.Group();
  g.scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  wrapper.add(g.scene);
  const b = new T.Box3().setFromObject(g.scene, true),
    c = b.getCenter(new T.Vector3()),
    s = b.getSize(new T.Vector3());
  // Upgrade pairs share the original's scale and ground line, so added height reads.
  const k = 2 / (ref ? ref.y : s.y);
  wrapper.scale.setScalar(k);
  wrapper.position.set(-c.x * k, ref ? -ref.base * k - 1 : -c.y * k, -c.z * k);
  wrapper.position.x += x;
  root.add(wrapper);
  return (s.x * k) / 2;
}
const sizeOf = (g) => {
  const b = new T.Box3().setFromObject(g.scene, true);
  return { y: b.getSize(new T.Vector3()).y, base: b.min.y };
};
async function load(i, requested = "Master") {
  let t = ++token;
  current = i;
  let d = data[i];
  edition = d.takes.Master ? requested : "Study";
  let tier = tierOf(edition);
  play(false);
  if (ctrl) toggle(false);
  if (root) {
    scene.remove(root);
    clean(root);
    root = null;
  }
  mixer = action = null;
  surface = [];
  area.dataset.ready = "";
  area.dataset.edition = edition;
  $("title").textContent = d.name;
  $("kicker").textContent =
    d.faction +
    "  /  " +
    String(i + 1).padStart(2, "0") +
    "  ·  " +
    (d.takes.Master ? edition + " · review" : "Missing final · study only");
  $("labels").hidden = !paired();
  $("labels").firstChild.textContent = edition === "Upgrade" ? "ORIGINAL · MOBILE" : "STUDY";
  $("labels").lastChild.textContent = edition === "Upgrade" ? "RANK 2 · MOBILE" : "MASTER";
  const info = rankEdition() && d.rank2;
  $("upgrade").hidden = !info;
  $("upgrade").replaceChildren();
  if (info) {
    const b = document.createElement("b");
    b.textContent = "★ 2 · " + (info.upgrade_title || "Rank 2");
    $("upgrade").append(b, " " + (info.description || "") + " · Draft for review");
  }
  $("timeline").hidden = true;
  $("glb").disabled = true;
  $("banner").hidden = false;
  $("banner").textContent = "Opening " + tier + "…";
  $("fallback").src = d.thumb;
  for (let id of ["stats", "scale", "status", "pbr"]) $(id).textContent = "";
  for (let id of ["mat", "part"])
    $(id).replaceChildren(
      new Option(id === "mat" ? "All materials" : "All components", ""),
    );
  for (let el of $("editions").children) {
    let k = el.textContent;
    el.disabled = k !== "Study" && !d.takes[tierOf(k)];
    el.setAttribute("aria-pressed", k === edition);
  }
  showReview();
  list();
  if (!renderer) {
    $("banner").textContent = "WebGL unavailable · study thumbnail";
    return;
  }
  try {
    let g = await fetchTake(d, tier),
      old = paired() ? await fetchTake(d, pairs[edition][1]) : null;
    if (t !== token) {
      clean(g.scene);
      clean(old?.scene);
      return;
    }
    raw = g.bytes;
    audit(g);
    root = new T.Group();
    scene.add(root);
    const shared = edition === "Upgrade" && old ? sizeOf(old) : null;
    let w = mount(g, 0, shared);
    if (old) {
      let u = mount(old, 0, shared);
      for (let [j, node] of root.children.entries()) {
        node.origin = node.position.clone();
        node.offset = j === 0 ? u + 0.12 : -w - 0.12;
        node.position.x += node.offset;
      }
    }
    clips = g.animations;
    $("timeline").hidden = !clips.length;
    $("clip").replaceChildren(
      ...clips.map((c) => new Option(c.name || "Motion")),
    );
    mixer = new T.AnimationMixer(g.scene);
    choose();
    apply();
    fit();
    $("glb").disabled = false;
    $("banner").hidden = true;
    area.dataset.ready = d.name;
  } catch (e) {
    if (t === token) {
      $("banner").textContent = e.message;
      console.error(e);
    }
  }
}
$("editions").onclick = (e) => {
  if (e.target.tagName === "BUTTON") load(current, e.target.textContent);
};
const review = () => reviews[key()] || {};
function revealSelection() {
  const item=document.querySelector('#list .on');
  if (!item) return;
  const host=$('list'), box=host.getBoundingClientRect(), row=item.getBoundingClientRect();
  if (row.top < box.top) host.scrollTop += row.top-box.top;
  else if(row.bottom>box.bottom) host.scrollTop += row.bottom-box.bottom;
}
function list() {
  $("scan").title = "Session-only · select Finals or one faction";
  const scroll = $("list").scrollTop;
  visible = [];
  $("list").replaceChildren();
  data.forEach((d, i) => {
    let r = reviews[reviewKey(d)] || {},
      f = $("filter").value;
    if (
      ($("availability").value &&
        !!d.takes.Master !== ($("availability").value === "Available")) ||
      ($("faction").value && d.faction !== $("faction").value) ||
      !d.name.toLowerCase().includes($("query").value.trim().toLowerCase()) ||
      (f &&
        (f === "Unrated"
          ? r.rating
          : f === "Rated"
            ? !r.rating
            : r.decision !== f))
    )
      return;
    visible.push(i);
    const b = document.createElement("button");
    b.className = current === i ? "on" : "";
    b.innerHTML = `<img alt='' src='${d.thumb}'><div><b>${d.name}</b><em>${d.takes.Master ? (d.takes.Rank2 ? "Master · Rank 2 draft" : "Master available") : "Missing final"} ·  ${r.rating ? "★ " + r.rating : "—"} ${r.decision && r.decision != "Undecided" ? r.decision : ""}</em></div>`;
    b.onclick = () => {
      load(i);
      if (innerWidth <= 690) window.scrollTo(0, 0);
    };
    $("list").append(b);
  });
  $("list").scrollTop = scroll;
  $("count").textContent = visible.length;
  $("progress").textContent =
    data.filter((d) => reviews[reviewKey(d)]?.rating).length +
    " / " +
    data.length +
    " rated · " +
    data.filter((d) => d.takes.Master).length +
    " masters";
  if (!$("query").value)
    revealSelection();
}
function save() {
  try {
    localStorage.setItem(store, JSON.stringify(reviews));
    $("save").textContent = "Saved locally";
  } catch {
    $("save").textContent = "Session only · Export to keep";
  }
  list();
}
function change(k, val) {
  reviews[key()] = { ...review(), [k]: val };
  save();
  stars();
}
function stars() {
  Array.from($("stars").children).forEach((x, j) => {
    x.className = j < (review().rating || 0) ? "on" : "";
    x.setAttribute("aria-pressed", j + 1 === review().rating);
  });
}
for (let i = 1; i <= 6; i++) {
  const b = document.createElement("button");
  b.textContent = i === 6 ? "Clear" : "★";
  b.ariaLabel = i === 6 ? "Clear rating" : `Rate ${i} out of 5`;
  b.onclick = () => change("rating", i % 6);
  $("stars").append(b);
}
function showReview() {
  stars();
  $("decision").value = review().decision || "Undecided";
  $("notes").value = review().notes || "";
  $("save").textContent = "";
}
function step(s) {
  if (!visible.length) return;
  let j = visible.indexOf(current);
  load(visible[j < 0 ? 0 : (j + s + visible.length) % visible.length]);
  revealSelection();
}
$("next").onclick = () => step(1);
$("prev").onclick = () => step(-1);
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input,select,textarea")) return;
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});
for (const id of ["query", "filter", "faction", "availability"])
  $(id).oninput = list;
$("decision").onchange = (e) => change("decision", e.target.value);
$("notes").oninput = (e) => {
  reviews[key()] = { ...review(), notes: e.target.value };
  save();
};
$("part").onchange = () => {
  $("mat").value = "";
  apply();
  fit();
};
$("modes").onclick = (e) => {
  if (e.target.tagName === "BUTTON") {
    mode = e.target.textContent;
    apply();
  }
};
$("views").onclick = (e) => {
  if (e.target.tagName !== "BUTTON") return;
  if (e.target.id === "spin") toggle(!orbit);
  else {
    toggle(false);
    fit(e.target.textContent);
  }
};
function download(bytes, name, type) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$("glb").onclick = () =>
  download(
    raw,
    data[current].name + "-" + edition + ".glb",
    "model/gltf-binary",
  );
$("export").onclick = () =>
  download(
    JSON.stringify({ version: 1, reviews }, null, 2),
    "TSD-reviews.json",
    "application/json",
  );
$("restore").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  try {
    let a = JSON.parse(await e.target.files[0].text());
    if (a.version !== 1 || !a.reviews) throw Error();
    const next = { ...reviews };
    for (const [k, r] of Object.entries(a.reviews)) {
      if (
        !data.some((d) => d.name === k.split("::")[0]) ||
        !Number.isInteger(r.rating ?? 0) ||
        (r.rating ?? 0) < 0 ||
        r.rating > 5 ||
        typeof (r.notes ?? "") !== "string" ||
        !["Undecided", "Revise", "Hold", "Approve"].includes(
          r.decision ?? "Undecided",
        )
      )
        throw Error();
      next[k] = {
        rating: r.rating ?? 0,
        notes: r.notes ?? "",
        decision: r.decision ?? "Undecided",
      };
    }
    if (confirm("Replace reviews for the models in this file?")) {
      reviews = next;
      showReview();
      save();
    }
  } catch {
    alert("Invalid review file. Nothing imported.");
  }
  e.target.value = "";
};
load(
  Math.max(
    0,
    data.findIndex((d) => d.name === "Field Engineer" && d.takes.Master),
  ),
);
