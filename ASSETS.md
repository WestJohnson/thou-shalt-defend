# Asset notebook

## Art and sound license

The original artwork, models, materials, textures, animations, rigs, studies, audio and score in this distribution are licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) to the extent rights exist and are held by the contributors. [Legal terms](https://creativecommons.org/licenses/by/4.0/legalcode). This includes the Blender, Sculta, OBJ and glTF files, authored visual assets in Game and Atelier, and the WAV bank. The programs used to make or present them are [MIT](LICENSE), subject to [third-party notices](THIRD_PARTY.md).

Credit: **Thou Shalt Defend — art and sound by the Thou Shalt Defend contributors, CC BY 4.0**. Include a link to the source where reasonably practical, the license link, and a statement of your changes. Keep attribution and notices with copies. No endorsement is implied. No grant is made for material not present here. Provider-generated recordings from earlier tests, outside visual references, review notes and private archives are not included.

## Find the source

| Path | What to edit or inspect |
| --- | --- |
| `References/*.sculta` | Original Seraph and Regent design studies. These are source programs, not a folder of third-party reference photos. |
| `Atelier/models/<name>/` | Editable Sculta study, its GLB and preview. `forge.py` contains study recipes; `audit.json` supplies identity and geometry information. |
| `Atelier/Finals/` | 15 Order, 15 Grove, 14 Free Cities and four landmarks. Each has a Blender source, Master and Mobile export. Order also has a Far tier. Use `editions.json`, not a guessed filename. |
| `Atelier/Rank2/` | Eight upgraded defenders for each faction. Each has a separate editable Blender source, full and Mobile GLBs and descriptive information. `Rank2/editions.json` is the game catalog for these variants. |
| `Game/Art/`, `Game/Folio/vale/` | Title skies and day/night background plates. `land.py` draws the sky; `paint.js` inside the vale directory paints the garden. Backgrounds are scenery, not flattened cast members. `icon.py` composites a project portrait and sky into the app icon. |
| `Game/Audio/` | `effects.js` defines the individual attack sounds. `forge_bank.py` renders additional PCM resonances per combatant, `bank.json` binds the bytes to IDs and `score.js` synthesizes The Bell and the Briar. `effects.json` contains design descriptions, not a mandatory generation service. |

## Pipeline and invariants

1. Keep an untouched source before editing. Work on copies. Sculta studies establish shape; Blender constructs final geometry, mesh details, textures, materials, armatures or rigid assemblies and keyed actions. Order uses `order.py` with `figures.py`, `relics.py` and `pipeline.py`; Grove uses `grove.py` and its companion modules; Free Cities and landmark construction are in `FreeCities/build.py`, `people.py`, `machines.py`, `sites.py` and `foundry.py`. Authoring recipes can overwrite their outputs. The delivered editable files and checked exports, not a claim of byte-for-byte reauthoring from scripts, are the sources for revisions.
2. Preserve scale in metres, ground origin, orientation and local attachment points. Blender uses Z up; exported glTF uses Y up. Keep packed texture data and relative resource names. Preserve actual action names and durations: mechanical actions can be named for their function rather than Idle and Attack. A model with rigid animated children need not have a skeleton. Export self-contained binary glTF with materials, textures, skins where applicable and sampled animation. Open the export again and examine seams, silhouettes, pivots, skinned motion and materials before accepting it.
3. Resolve the base name by position in `Game/names.json`. Use the original `Mobile` path and SHA-256 in `Atelier/editions.json`. A promoted ID is `100 + base ID`. Its `Mobile` path and SHA-256 come from `Atelier/Rank2/editions.json`. Do not reorder the roster or redirect an edition to a proxy. Edit promoted parts on a separate copy of that character's rig. Compare the same clip on both editions before and after a promotion.
4. `build.py` validates models, hashes and matching upgrade clips. It embeds gzip data rather than images of the units. On the web, models live in separately fetched `.bin` files. `theatre.js` decompresses, hashes, loads and draws the selected GLB, releasing unused chapter resources. The field, card and inspector may draw the same source in different roles. Check **field** draws and changing local poses, not just a changing clock or a moving card.
5. Changes to exports require updating the relevant manifest after inspecting the actual files. Rebuild the inspector and compare its catalog; its generated `rank2.json` is not the game's Rank 2 manifest. Validate both builds. Test the corresponding actor in a real battle at phone scale. Do not replace models with 2D actors, impostors, generic geometry or other models.

## Reliquary inspector

Install dependencies as in [Development](DEVELOPMENT.md), then work in `Atelier`:

```sh
python pack_studies.py
python studio.py
mkdir -p Proof
python test_studio.py
python test_studio.py roster
python rank2_check.py . Proof/upgrades
```

Open `Reliquary.html` beside `Reels/`. Search by name, filter faction or availability, compare Study and Master, or switch to Mobile and Far where available. Rank 2 shows the promoted model; Upgrade places both Mobile versions together. The inspector's draft/review wording describes an edition, not a missing game upgrade. Use Play, the clip selector and timeline; drag to orbit, scroll to zoom and right-drag to pan. Check gallery and alternate lights, clay, wire and silhouette. Inspect part/material isolation and export an individual GLB. Reviews use local storage; only import your own trusted notes. Keep generated proofs, browser storage and review exports private.

## Sound regeneration

From `Game`, run `python Audio/forge_bank.py`, `python build.py` and `python Audio/check_bank.py`. Check the generated files and `bank.json` together. `Audio/live.py` checks decoded samples, mute, pause and interruption on a real browser audio graph. No remote calls or service credit are required.
