# Build, test and deploy

## Toolchain

The player is a static WebGL 2 and Canvas application. The optional iOS target wraps the same offline HTML in SwiftUI and WebKit. No server process, database, credentials, account SDK, CDN, shader service or inference step is needed during play. Network access is needed to install the build tools and to play the streamed edition.

Reference setup: Python 3.14, Node.js 26 with npm, Chrome with hardware acceleration, Pillow and Playwright from `requirements-dev.txt`, Three.js and esbuild pinned by `Atelier/package-lock.json`. Browser scripts launch the installed stable **Chrome** channel, not Playwright's default browser. Some checks use the Chrome DevTools Protocol. Install FFmpeg and ffprobe on PATH for capture. The optional ZIP smoke test also uses uv with Playwright cached. Blender 5.1 and Sculta are authoring tools only. Xcode and XcodeGen are needed only for the native project and the native-inclusive ZIP.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
(cd Atelier && npm ci --ignore-scripts && npm audit)
(cd Game && python build.py --engine && python Audio/check_bank.py)
```

Use a writable checkout. Do not set `PYTHONOPTIMIZE` or run Python with `-O`: checks use assertions. Install dependencies for the actual platform; don't copy `node_modules` from another machine. The first `--engine` rebuilds `engine.bundle.js` from `engine.js` and copies the Three.js license. Later runs can omit `--engine` unless the imports or package versions changed. `Defend.models.json` is generated with the standalone page. Do not rebuild the scene from preview images. `--encounter` and `--models-only` are limited diagnostics, not releases.

## Runtime map

| Source | Responsibility |
| --- | --- |
| `Game/battle.cjs` | Roster, three difficulty profiles, encounters, resource rules, damage, shot movement, orders, upgrade eligibility and terminal results. The simulation steps at 60 Hz. It is also importable by Node tests. |
| `Game/screen.js`, `folio.js`, `victory.js` | Shared action handler, loading, chapter book, guide, save/merge, pause, win/lose presentation, unlocks and replay. The result is saved before the skippable celebration. |
| `Game/lanes.js`, `keys.js`, `ledger.js`, `insight.js` | Cell geometry, pointer/drag validation, keyboard dispatch and focus, HUD, orders and card details. The approach is not a build tile. |
| `Game/theatre.js`, `engine.js`, `render.js` | Three.js, GLTFLoader, SkeletonUtils, lighting, chapter cache, rig instances, WebGL render passes and Canvas effects. `Folio/order` and `Folio/grove` contain actor motion; `flights.js` gives projectiles their identity. |
| `Game/Audio` | The score and short procedural effects run on Web Audio. The resonator layer is decoded only for active combatants. `mix.js` mixes music/effects through a limiter to the master output. `levels.js` manages volume and away behavior. |
| `Game/release_sources.py`, `build.py`, `shell.html` | Ordered scripts and styles, manifests, exact gzip model blocks, embedded audio/terrain, offline entry point. `Web/export.py` changes the transport to on-demand, content-addressed model files. |
| `Game/Native`, `UITests`, `project.yml` | Landscape iPhone wrapper, interruption handling and UI tests. The renderer is WebGL inside WKWebView, not a separate Metal game. |
| `Atelier` | Editable sources, export catalogs, inspection and comparisons. See [asset notebook](ASSETS.md). |

The game reads `tsd.holywell.1` from localStorage (three arrays of eight star values, mute, lastSide); `.difficulty`, `.levels` and `.away` are separate preferences. Announcement read state is separate too. The web ledger merges only stars, never imports executable code, never lowers scores and refuses malformed existing storage. There is no server backup. Test with throwaway profiles: some fixtures modify browser state. When moving origin, let players copy their star codes or record their chapter maps first. An archived web build does not contain player data.

## Test matrix

In `Game` with the environment active:

```sh
node --test test.cjs rivals.cjs difficulty.test.cjs flights.test.cjs orders.test.cjs Audio/effects.test.cjs Audio/score.test.cjs
python check.py quick
python campaign.py
python field_checks.py
python keys_check.py
python rank2_play.py --size 932x430
python rank2_play.py --size 1440x900 --mouse
python Audio/live.py
python perf.py
SIZE=667x375 TAG=small python first_fight.py movie
SIZE=932x430 TAG=large python first_fight.py movie
python provenance.py small large
```

`campaign.py` accelerates the clock across the complete chapter matrix. `field_checks.py` stages budget and arrivals for coverage, tests control geometry and records non-card draws. The keyboard suite uses real keystrokes with a charged-power fixture and shortened ending. `rank2_play.py` supplies chapter access, money and contact targets; placement and promotion use real taps or clicks. `Audio/live.py` checks decoded buffers and output signal, not subjective speaker quality. `perf.py` compares blank-page callback cadence with opening and stressed gameplay at phone dimensions. It is not hardware FPS. Run it without simultaneous recordings. `first_fight.py movie` plays at 1×; inspect the videos, not just their return codes. Confirm moving joints at attack, flash on damage, recovery, readable prices and unobstructed outer cells. Repeat on real hardware for thermals, touch latency, notches and sustained GPU performance.

`QA/Live` is private, generated evidence. Run tests again on each changed build and label screenshots with the relevant build digest. Never commit QA captures, profiler traces or local inspector notes.

## Web build and hosting

From `Game`, choose an unused directory **outside** the checkout:

```sh
python Web/export.py ../../defend-site
python Web/check.py ../../defend-site --size 667x375 --all-models
python Web/check.py ../../defend-site --size 932x430 --movie
python Web/progress_check.py ../../defend-site
```

Supply `--origin` with the canonical HTTPS site including any project prefix if absolute social previews are desired. That address becomes public HTML. The default uses relative links, including the icon and all model URLs. Serve only `index.html`, `progress.html`, `models/`, `icon.png`, `cover.jpg` and `.nojekyll` over HTTPS. Do not serve the repository root. Keep `.bin` payloads opaque: each contains a gzip stream decoded by the game, so don't mark the stored bytes themselves as HTTP `Content-Encoding: gzip`. Do not rewrite missing model requests to HTML. Cache models by their content hashes, revalidate the index. A full model check deliberately downloads the whole roster; ordinary startup does not.

For GitHub Pages in a public repository, use a separate publishing branch such as `gh-pages` containing only the export at its root. Select **Settings → Pages → Deploy from a branch**, the publishing branch and `/(root)`. Use the deployment URL GitHub reports, with its final slash. No external actions, paid runner or custom domain is required. Keep source on the main branch and the previous export and commit for rollback. A Pages project shares origin storage with other projects under that host; use dedicated key names and do not store secrets. Recheck the provider's free limits before a high-traffic release.

Repeat on the actual URL, not a preview. Set `GAME_URL` to the canonical HTTPS address and `WEB_SHA256` to the digest printed as **Web**, not **Source**. Export both environment variables. The keyboard, promotion and performance tests verify both web and offline identity on navigation.

```sh
python Web/check.py ../../defend-site --url "$GAME_URL" --size 667x375 --all-models
python Web/check.py ../../defend-site --url "$GAME_URL" --size 932x430 --movie
python Web/progress_check.py ../../defend-site "$GAME_URL"
python keys_check.py
python rank2_play.py --url "$GAME_URL" --size 932x430
TAG=web-performance python perf.py
```

Check from a second browser or network. Compare the served index digest, both cover models, all model digests and actual combat. If requests fail, the build differs, saves regress, motion disappears or controls stop responding, keep the previous site running. Restore the last known good export as a new deployment, repeat the same checks and investigate before retiring any old host. Never delete shared DNS, tokens or projects to roll back this game.

## iPhone and offline ZIP

After building the HTML, in `Game` on macOS run `xcodegen generate`, open `Defend.xcodeproj`, choose the `Defend` scheme and an installed iPhone Simulator (deployment target iOS 17+). Run and test the landscape app. The file under Copy Bundle Resources must match the current `Defend.html`. XcodeGen 2.46 and Xcode 27.3 were used for project generation and local tooling. Use your own unique identifier and team only when separately authorized for a real device. Do not commit signing material, provisioning files, derived data or developer preferences.

For a local portable package, first cache Playwright with `uv run --with playwright python -c 'import playwright'`, then `python archive.py --smoke`. This rebuilds and compares the extracted standalone and catalog, checks the Mobile bytes and runs smoke and simulation tests. The ZIP includes the runtime sources and Mobile models, **not** the full editing studio. Keep the repository for editable assets and inspector. No store signing or distribution is implied.

## Diagnostics

If the loader stops, check HTTPS, WebGL 2, hardware acceleration, gzip streams, MIME handling and the first failing network response. An HTML response to a `.bin` request often means an incorrect project prefix. For a digest mismatch, compare manifest, file and selected edition; never disable integrity checks. On iPhone, watch memory and loading when switching chapters. If the inspector has empty previews rebuild `Studies.html`, `Reliquary.html` and its neighboring `Reels/` together. Do not publish the reel cache or imported annotations.
