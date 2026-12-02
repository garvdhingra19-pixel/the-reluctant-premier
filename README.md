# The Reluctant Premier

A Phaser 3 narrative strategy game set in the fictional Republic of Veradesh. You play Kabir Sanyal, an economist and principal advisor to Prime Minister Raghunath Devrani.

This build delivers **Mission 1 · The Last Wish**, through **Act 1 · Deathbed**. Two decisions change your stats and carry forward in the save. The act ends with a checkpoint and a stat recap.

## Run, build, and deploy

Use Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the URL that Vite prints. Use **New game** to begin and **Continue** to resume the current run. The game saves after each story step or choice in this browser. Starting another run prompts before replacing it.

```sh
npm run build
npm run preview
```

The build runs the strict TypeScript check and writes the static site to `dist/`. Deploy the contents of that directory to a static host. The configured relative base supports deployment below a site subpath.

## Controls

- Click the line or **Reveal line** to finish typing. Click **Continue** to advance. Space and Enter also work when focus is outside a control.
- Choose a reply with the mouse, touch, or a number key. During a timed choice, the timer starts after the text is revealed and pauses in audio settings or when the tab is hidden.
- **Auto** advances narration after a reading pause and stops at choices. **Skip typing** displays full lines immediately.
- The gear opens independent music and sound effects sliders. The browser enables audio after interaction.

## Source layout

| Directory | Contents |
| --- | --- |
| `src/scenes/` | Phaser boot, loading, menu, story, ending and mission summary scenes |
| `src/systems/` | StoryEngine, audio, cinematic stage and generated texture fallbacks |
| `src/ui/` | Responsive, keyboard-accessible controls and styling over the Phaser stage |
| `src/story/` | Mission JSON, data contracts and mission discovery |
| `src/minigames/` | Scene registry for mission triggers |

## Add a mission or continue Act 1

Add a JSON file under `src/story/` with a unique mission `id`, `title`, `start` node ID, four `initialStats`, `initialLoyalty` map, and `nodes`. Vite discovers the mission at build time and the main menu exposes it as a selection. Use `mission1.json` and `types.ts` as the reference.

Give each node one way out. Use `next` for narration, `choices` for branching, `trigger` for a mini-game, `checkpoint` for an act break, or `ending` for a final result. Choices can add or subtract from stats and faction loyalty, and set persistent string, number or boolean flags. Scores stay in the 0–100 range. Conditions use `{ "stat": "Integrity", "min": 60 }`, `{ "loyalty": "Allies-A", "min": 50 }` or `{ "flag": "envelope", "equals": true }`. All conditions on a node or choice must pass. A conditional node needs an `otherwise` destination. A timed choice uses `timeout.seconds` and a zero-based, unconditional `timeout.choice` fallback. Give choice nodes at least one reachable option.

To extend Mission 1, add the Act 2 nodes and set `act1-complete.checkpoint.next` to the opening node. Keep the checkpoint ID so existing saves can continue. Register future Phaser mini-game scenes in `src/minigames/registry.ts`. The scene key must match the JSON `trigger.game` key. Use the supplied `complete(effects)` callback when the mini-game finishes, so its result is applied and saved before story playback resumes.

## Act 1 asset list

Place the following files in `public/assets/`. The loader uses `src/assets.manifest.ts` as its source of filenames and keys. Portraits should use transparent WebP with the figure anchored near the bottom center. Missing images are drawn at runtime and missing audio plays silently.

| File | Size or format |
| --- | --- |
| `bg-rajnagar.webp` | 1600 × 900 px, included concept art |
| `bg-deathbed.webp` | 1600 × 900 px, included concept art |
| `portrait-kabir-neutral.webp` | 640 × 800 px |
| `portrait-kabir-troubled.webp` | 640 × 800 px |
| `portrait-devrani-weary.webp` | 640 × 800 px |
| `portrait-devrani-resolute.webp` | 640 × 800 px |
| `portrait-meera-alert.webp` | 640 × 800 px |
| `music-menu.ogg` | Ogg Vorbis, stereo, 28 s, included |
| `music-deathbed.ogg` | Ogg Vorbis, stereo, 30 s, included |
| `sfx-choice.ogg` | Ogg Vorbis, mono, 0.2 s, included |
| `sfx-flatline.ogg` | Ogg Vorbis, mono, 1.5 s, included |
