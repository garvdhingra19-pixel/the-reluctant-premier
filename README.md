# The Reluctant Premier

A narrative strategy game set in the fictional Republic of Veradesh. You play Kabir Sanyal, an economist and principal advisor to Prime Minister Raghunath Devrani.

The default **Three.js edition** delivers Stage 1 of the conversion, the playable Hospital in **Mission 1 · The Last Wish**. It ends at the **Deathbed** checkpoint. The full three-act **Phaser 2D edition** remains available from the menu and at `/legacy.html`. Both editions use the same mission JSON, StoryEngine, and browser save slot. You can carry the Hospital checkpoint into the 2D campaign.

## Run locally

Use Node.js 22.12 or later and npm. The repository’s `.nvmrc` selects Node.js 22 for Netlify and local tools that read it.

```sh
npm ci
npm run dev
```

Open the URL that Vite prints. Use **New game** to begin and **Continue** to resume the current run. The game saves each story step and choice in this browser. The Hospital restores a spawn near the saved objective. Starting another run prompts before replacing the shared save.

## Build and preview

```sh
npm run build
npm run preview
```

Open the preview URL printed by Vite. The build runs the strict TypeScript check and writes the static site to `dist/`, including both HTML entry points and the game art and audio.

## Deploy to Netlify

1. Push the latest game source, assets, `package-lock.json`, `.nvmrc`, and `netlify.toml` to the branch you want to deploy.
2. In Netlify, choose **Add new project** and import the Git repository. Select your production branch and leave the base directory at the repository root.
3. Netlify uses Node.js 22 from `.nvmrc`. Its `netlify.toml` settings run `npm run build` and publish `dist`. Deploy the project and open the generated site URL.

For a manual deploy, run `npm ci` and `npm run build`, then upload the `dist` folder to Netlify’s manual deploy page. The game runs as a static site with no required secrets or environment variables.

Save progress and volume preferences live in browser storage scoped to the current site origin. A local preview, a Netlify deploy preview, and the production domain each have their own saves.

## Hospital controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD | Left joystick |
| Run | Hold Shift | Push the joystick to its edge |
| Orbit camera | Drag the scene | Drag the scene |
| Jump | Space | Jump |
| Interact | E or click the object prompt | Interact or tap the prompt |
| View objectives and stats | Tab or the Objectives button | Objectives button |
| Reveal or advance dialogue | Click the prompt, or press Enter/Space outside a button | Tap the prompt |
| Select a dialogue choice | Click or press its number key | Tap the choice |

Use the objective marker and floor plan to find the private ward. You can open the door, speak to the nurse or Devrani, take the envelope, inspect the heart monitor, sit or stand at the bench, and answer Meera’s call. The graphics menu offers Low, Medium, and High. The 3D edition requires WebGL 2. Low disables shadows and post-processing. Medium enables bloom and a limited shadow light. High also enables depth of field during conversations.

## 2D controls

- Click the line or **Reveal line** to finish typing. Click **Continue** to advance. Space and Enter also work when focus is outside a control.
- Choose a reply with the mouse, touch, or a number key. During a timed choice, the timer starts after the text is revealed and pauses in audio settings or when the tab is hidden.
- **Auto** advances narration after a reading pause and stops at choices. **Skip typing** displays full lines immediately.
- The gear opens independent music and sound effects sliders. The browser enables audio after interaction.

## Act 2 mini-games in the 2D edition

- **Evidence Hunt** gives you 60 seconds to inspect the study. Click or tap objects, or use Tab and Enter. After 30 seconds a hint highlights an unsearched document location. The deadline and recovered documents are saved as you play. Once you begin, the clock continues while you are away.
- **The Leak** lets you select individual recovered documents or use **Vikram only** or **Select all**. Review the likely stat changes, then send your selection to Meera or continue without sending. Sending the full packet can build public support while reducing loyalty within the party. A draft selection is restored if you leave and return.

## Act 3 · The Floor Count in the 2D edition

Open **Vote Math** and talk to all five faction leaders. Each accepted argument adds that bloc’s seats. The Jan Sabha has 543 seats and a majority requires 272. The five negotiable blocs total 313. Sudhakar’s 38 seats require a fitting argument, at least four recovered documents, and projected Integrity of at least 60 after concessions.

The game saves unfinished talks. If the tally falls short, **Reopen talks** lets you start a fresh round. The provisional answers apply no permanent effects until you file a majority. A count of 275 can pass without Sudhakar if you secure the other four blocs.

The ending uses the final Integrity and Influence scores, plus private concessions in the floor talks and the outcome of Madhavi’s Act 2 offer. **Idealist** requires Integrity of at least 75, Integrity at least as high as Influence, and no more than one compromise. **Pragmatist** requires Influence of at least 65 and either a lead of more than eight points over Integrity or at least three compromises. Other successful counts unlock **Reluctant Strongman**. The **Mission Summary** records the unlocked ending, final stats, seat count, supporting blocs, and major decisions.

## Source layout

| Directory | Contents |
| --- | --- |
| `src/engine/` | Three.js rendering, asset loading, input, camera and Cannon physics |
| `src/world/` | Hospital layout, collision geometry, props and interaction targets |
| `src/entities/` | Player movement and humanoid playback, including procedural fallback rigs |
| `src/main3d.ts` | Hospital entry point and mapping from saved story beats to world objectives |
| `src/scenes/` | Phaser boot, loading, menu, story, ending and mission summary scenes |
| `src/systems/` | StoryEngine, audio, cinematic stage and generated texture fallbacks |
| `src/ui/` | Responsive, keyboard-accessible controls and styling over the Phaser stage |
| `src/story/` | Mission JSON, data contracts and mission discovery |
| `src/minigames/` | Scene registry, Evidence Hunt, The Leak, Vote Math, and their gameplay rules |

## Add a 3D level

1. Add a level module in `src/world/` using `Hospital.ts` as the reference. Keep visible props and their Cannon collision shapes aligned. Define the spawn and interaction anchors as world coordinates.
2. Route the mission’s saved node IDs to that level and its objective targets. Open dialogue through the shared StoryEngine and keep published node IDs stable so saves resume. The 3D entry currently routes Mission 1 Act 1. The 2D edition discovers mission JSON automatically.
3. Declare optional models and assets in `src/assets.manifest.ts`. Add the files under `public/models/` or `public/assets/` so Vite copies them with the static build.

## Add a mission or continue an act

Add a JSON file under `src/story/` with a unique mission `id`, `title`, `start` node ID, four `initialStats`, `initialLoyalty` map, and `nodes`. Vite discovers the mission at build time and the main menu exposes it as a selection. Use `mission1.json` and `types.ts` as the reference.

Give each node one way out. Use `next` for narration, `choices` for branching, `trigger` for a mini-game, `checkpoint` for an act break, or `ending` for a final result. Choices can add or subtract from stats and faction loyalty, and set persistent string, number or boolean flags. Scores stay in the 0–100 range. Conditions use `{ "stat": "Integrity", "min": 60 }`, `{ "loyalty": "Allies-A", "min": 50 }` or `{ "flag": "envelope", "equals": true }`. All conditions on a node or choice must pass. A conditional node needs an `otherwise` destination. A timed choice uses `timeout.seconds` and a zero-based, unconditional `timeout.choice` fallback. Give choice nodes at least one reachable option. The news ticker can take plain text or a bulletin such as `{ "text": "The family confirms the Prime Minister’s death.", "breaking": true }`. The last bulletin carries forward until a node supplies a new one.

A checkpoint can link to the next act with `checkpoint.next`. Keep checkpoint IDs stable so existing saves can continue. Checkpoint `recap` and mission `endingRecap` entries display saved flags with optional labels or suffixes. A node can request oath lighting with `cameraFlashes: true` and an audio cue with `cue`. Register future Phaser mini-game scenes in `src/minigames/registry.ts`. The scene key must match the JSON `trigger.game` key. Use the supplied `complete(effects)` callback when the mini-game finishes, so its result is applied and saved before story playback resumes. A mini-game can save a record of scalar values during play. The engine clears temporary progress when the trigger completes.

Act 2 records `evidenceCount` and `evidenceIds`, plus `leakMode` (`focused`, `full`, `selective`, or `withheld`), `leakCount`, `leakEvidenceIds`, `leakBacklash`, and `madhaviDeal` (`accept`, `decline`, or `playAlong`). Document IDs are stored as comma-separated strings. Vote Math uses `evidenceCount` and projected Integrity for Sudhakar. It records `floorSeats`, `floorBackers`, `floorConcessions`, `sudhakarBacked`, and `premierEnding` when the count is filed.

## Hospital asset manifest

| File | Location and source |
| --- | --- |
| `kabir.glb` | Optional humanoid from Mixamo or Quaternius under `public/models/` |
| `devrani.glb`, `nurse.glb` | Optional humanoids from Quaternius under `public/models/` |
| `hospital-bed.glb` | Optional furniture mesh from Kenney or a custom model under `public/models/` |
| `kabir-idle.glb`, `kabir-walk.glb`, `kabir-run.glb` | Optional Mixamo-style in-place clips exported to GLB under `public/models/` |
| `hospital-marble.webp` | Optional Poly Haven stone texture converted to WebP under `public/assets/` |
| `sfx-hospital-step.ogg`, `sfx-monitor-beep.ogg` | Bundled original cues under `public/assets/` |
| `music-deathbed.ogg`, `sfx-flatline.ogg` | Bundled ambience and flatline under `public/assets/` |

Use self-contained GLB files with humanoids upright and facing +Z. Export separate animation clips with bone names that match Kabir’s rig. Embedded clips named for idle, walk, or run work too. Match the replacement bed to the procedural bed’s world footprint of approximately 1.5 × 3 meters, with its mattress 0.8 meters above the floor. The Hospital includes procedural character, furniture, and material fallbacks.

## 2D asset list

Place the following files in `public/assets/`. The loader uses `src/assets.manifest.ts` as its source of filenames and keys. Portraits should use transparent WebP with the figure anchored near the bottom center. Missing images are drawn at runtime and missing audio plays silently.

| File | Size or format |
| --- | --- |
| `bg-rajnagar.webp` | 1600 × 900 px, included concept art |
| `bg-deathbed.webp` | 1600 × 900 px, included concept art |
| `bg-corridor.webp` | 1600 × 900 px, included concept art |
| `bg-study.webp` | 1600 × 900 px, included concept art. Keep searchable objects aligned or update the hotspot bounds in `src/minigames/EvidenceHunt.ts`. |
| `bg-chamber.webp` | 1600 × 900 px, included concept art |
| `bg-oath.webp` | 1600 × 900 px, included concept art |
| `portrait-kabir-neutral.webp` | 640 × 800 px, included |
| `portrait-kabir-troubled.webp` | 640 × 800 px, included |
| `portrait-devrani-weary.webp` | 640 × 800 px, included |
| `portrait-devrani-resolute.webp` | 640 × 800 px, included |
| `portrait-meera-alert.webp` | 640 × 800 px, included |
| `portrait-vikram-cold.webp` | 640 × 800 px, included |
| `portrait-bhairav-calculating.webp` | 640 × 800 px, included |
| `portrait-madhavi-composed.webp` | 640 × 800 px, included |
| `portrait-sudhakar-principled.webp` | 640 × 800 px, included |
| `portrait-tarin-practical.webp` | 640 × 800 px, included |
| `portrait-leela-firm.webp` | 640 × 800 px, included |
| `portrait-varman-solemn.webp` | 640 × 800 px, included |
| `music-menu.ogg` | Ogg Vorbis, stereo, 28 s, included |
| `music-deathbed.ogg` | Ogg Vorbis, stereo, 30 s, included |
| `sfx-choice.ogg` | Ogg Vorbis, mono, 0.2 s, included |
| `sfx-flatline.ogg` | Ogg Vorbis, mono, 1.5 s, included |
