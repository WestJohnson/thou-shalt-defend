# What was tested

These are build results, not a guarantee about any host or a physical phone benchmark. See the [reproduction commands](DEVELOPMENT.md) and [model mapping](ASSETS.md). Repeat the checks on the exact bytes you serve.

## Reference outputs (SHA-256)

| Output | Digest |
| --- | --- |
| Standalone game | `abea9ef93a6ce597b0dfeaba12dcad2144e0a899a35a45cf6df9faea954ae571` |
| Static web index (no fixed origin) | `d46df1552739f01d27938cb41932afabf2057413aa04fc8c981fc4404afed46f` |
| Campaign ledger | `2b544a41a2a0b2a705f8dd0ea2c6b333f6dc3e9ddb011c753a9b127456581030` |
| Reliquary inspector | `f5165227f9ec6a2a2c6ec8bcae4da076a0465cdd5dbf41041c1cfd9cbc5c6238` |

The index is not the entire site: serve all 77 files together. Only two models were fetched for the opening screen; the full integrity check exercised all 72 model payloads. The offline HTML embeds those models instead.

## Revision notes

The first public export (`5008be384e`, standalone `58fd0efc28`) was rebuilt from a clean clone. The observations below describe that baseline. A second browser run at 756×413 found that key labels covered about four pixels of the prices. The revision above changes only fine-pointer shortcut styling, the regression test and this document. The new keyboard check failed on that baseline and passed after the change at 756×413, 1152×672 and 1440×900. Compact windows keep the bindings and manual without the overlapping labels. The simulation, mobile controls, model files, inspector and ledger are unchanged.

## Coverage and limitations

- The Node suites passed 19 tests. An accelerated browser campaign won 24 distinct battles and saved the endings for all three factions. This demonstrates progression, not balance for a new player.
- Field fixtures exercised 48 base IDs at each of 667×375 and 932×430. In separate normal-speed touch runs the cleric's book reached the goat, the damage flash and segmented bar were visible and the halo settled back. Joint samples changed during combat; the draw checks distinguish deployed units from portraits. Ordered frames were examined, not a real phone display.
- Promotion fixtures exercised 24 upgrades by touch at 932×430 and all 24 by mouse at 1440×900. The setup supplies funds and unlocks. Promotion, clip movement and combat were checked separately from manifest counts.
- Keyboard checks covered menu navigation, placement and upgrades. On the locally served desktop build, the help sheet, transfer link and return button fit, and shortcut labels did not obscure zoom, speed or pause. Touch play covered deployment, fighting, pause and resume. At the smallest landscape size the full hand is dense and the control list scrolls.
- Star recovery was exercised with valid, lower, malformed and corrupt data. No other site's storage was read. See the [manual](Game/README.md) before changing hosts. The ledger was checked at 375×667, 667×375 and 1440×900.
- The audio check exercised 42 synthesized cues and measured the output bus through pause, resume, mute and interruption. This does not measure loudspeaker quality.
- The inspector enumerated 159 distinct editions, including the optional distant tier and both promoted tiers. All 24 promoted comparisons rendered. All 72 editable Blender scenes reopened after local path cleanup; geometry counts, bones, actions, materials and packed texture hashes were compared with the working originals.
- Headless Chrome callback timing varied with system load. One run measured a 50 ms opening p95 and 66.7 ms crowded p95; a slower run reached 133.4 ms even in the opening. These are scheduling intervals, not presented frames or sustained device performance. Check the hosted build on actual phones before drawing conclusions about frame rate, thermal load or latency.

## Before changing the public link

Compare the served index, ledger and model hashes against the export. Use a fresh browser profile and a second independent session, including a real mobile browser. Test an upgrade, damage and recovery, keyboard and touch, reload a merged save, and record load times and failed requests. Retain the previous origin until the checks succeed and players have a chance to copy their scores. Keep raw recordings, browser state and internal reports outside the source and hosting branches.
