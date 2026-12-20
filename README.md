# Thou Shalt Defend

A five-lane strategy game about an argument over the Holy Well. Deploy a furious book-wielding cleric, defend the orchard as a witch, or let Free Cities try to settle things with engineering. The battlefield uses the project's actual textured, animated 3D models.

## Play

On a hosted copy, use landscape orientation. Choose **Begin campaign → The Order → To battle**. Block lane 2 with Bonk, set up a Font in lane 5, buy a Tithe, then start. Tap cards and tiles or drag. Press **H** for controls. The second chapter introduces upgrades. Complete either starting campaign to unlock the third.

- [Player manual](Game/README.md): survival, cards, upgrades, campaign unlocks, keyboard, mouse, touch and transferring progress.
- [Development](DEVELOPMENT.md): environment, architecture, builds, tests, deployment, rollback and troubleshooting.
- [Asset notebook](ASSETS.md): license, editable sources, pipeline, animation, inspector and source-to-scene checks.
- [Tools and dependencies](THIRD_PARTY.md) · [Contributing](CONTRIBUTING.md) · [Release checks](VERIFICATION.md).

## Build locally

Use Node.js with npm, Python 3.11+ and a browser supporting WebGL 2, Web Audio, Web Crypto and gzip DecompressionStream. No account, API key, model downloads, external font service or running AI is required to play. From the repository root:

```sh
(cd Atelier && npm ci --ignore-scripts)
(cd Game && python3 build.py --engine)
```

Open `Game/Defend.html`. It contains all 48 base and 24 promoted Mobile models and can run offline. The generated file is large; do not commit it. To serve the lighter, on-demand web edition:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python Game/Web/export.py ../defend-site
python -m http.server 8080 --bind 127.0.0.1 --directory ../defend-site
```

Open `http://127.0.0.1:8080/`. Keep this origin stable for saves. Use `progress.html` on the same site to back up or merge chapter scores. A new deployment hostname cannot automatically read another site's storage.

For the 3D inspector, build the studies and Reliquary after installing dependencies:

```sh
(cd Atelier && python pack_studies.py && python studio.py)
```

Open `Atelier/Reliquary.html` with its adjacent `Reels/` directory. Switch from Study to Master, Mobile or Upgrade to compare actual models and play their clips. These are development tools, not files needed by players.

## Reuse

Original software and documentation: [MIT](LICENSE). Original art and sound assets: [CC BY 4.0](ASSETS.md). Keep the bundled [Three.js notice](Game/THREE-LICENSE.txt). This distribution uses a project-authored synthesis bank instead of external recordings and contains no private reviews or player saves. Do not assume that unrelated reference images, recordings or other releases carry these licenses.
