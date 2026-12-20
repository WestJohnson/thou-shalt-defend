# Dependencies and production notes

## Distributed components

- **Three.js 0.183.2**, MIT. The engine entry uses Three.js, GLTFLoader, SkeletonUtils and RoomEnvironment. The studio also uses OrbitControls. [Copyright and permission notice](Game/THREE-LICENSE.txt) is preserved in generated bundles. See [upstream](https://github.com/mrdoob/three.js). No runtime CDN.
- Original software and documents: [MIT](LICENSE). Art and audio: [CC BY 4.0](ASSETS.md). The source release contains project studies and editable art, not downloaded reference collections. Fonts are resolved by the browser/OS, not shipped as font files.

## Tools, not runtime dependencies

| Tool | Purpose |
| --- | --- |
| Node.js, npm, esbuild 0.25.12 (MIT) | Bundle locally installed modules. `Atelier/package-lock.json` pins versions and includes optional platform binaries. Only bundle output is needed by players. |
| Python 3, Pillow, Playwright and Chrome | Build, process images, record and exercise the actual controls. Install through the developer environment. |
| Blender with its Python API, NumPy and glTF exporter; Sculta (formerly Forma) | Modeling, rigging, authoring, conversion and inspection. The software, plug-ins and SDKs are not included. |
| Web Audio, Canvas, WebGL 2, Web Crypto, DecompressionStream | Browser APIs. No external game engine service or remote AI calls. |
| SwiftUI, WebKit, AVFoundation, XCTest, XcodeGen and Xcode | Optional iOS wrapper and Simulator tests. No signing keys or Apple SDK files are distributed. |
| FFmpeg/ffprobe, uv, Git and GitHub CLI | Optional capture, archive smoke tests, source control and release tooling. Not bundled. |

Use the tools under their respective upstream licenses. A lockfile is not a distribution of all its packages. Audit the lock and generated bundles again when upgrading; include all required notices if you redistribute a tool or add another dependency.

## AI assistance and sound provenance

Development involved human direction and AI-assisted programming, modeling scripts, documentation and testing. The release work used GPT-6.3 Astra through Codex and the Hermes/Oh My Hermes workflow. These are development aids, not software shipped in the game. The source notebooks are not a complete model-by-model production log; do not infer per-asset authorship from tool availability.

An earlier build used ElevenLabs `eleven_text_to_sound_v3` audio. The [sound-effects terms (Exhibit 4)](https://elevenlabs.io/creative-terms) distinguish use in a project from sharing isolated samples. This open release excludes all those recordings, private banks and old packages. The public bank is rendered from mathematical oscillators, seeded noise and envelopes by `Game/Audio/forge_bank.py`, without reading or deriving samples from the earlier recordings. The live procedural effects and original score remain. No paid service is required for development or play.
