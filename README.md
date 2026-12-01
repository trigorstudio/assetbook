# the Asset Book

**Canvas 2D VFX for vibe-coded games — and for the agents writing them.**

![The catalogue](docs/preview.png)

the Asset Book is a zero-dependency effects library plus a local gallery. Every effect is one folder,
one `meta.json`, and one JS file that draws itself on a 320×180 stage. Browse them with live
previews, retune the two colours, inspect the impact timeline, then drop the file into your game.

**[Open the live gallery →](https://theassetbook.vercel.app/)** · **[Source on GitHub](https://github.com/trigorstudio/theassetbook)**

## Why

- **61 effects, 12 categories** — sword slashes, impacts, weapons, fire, ice, lightning, holy,
  dark, nature, chaos, status auras (debuffs and buffs) and legendary weapons.
- **Agent-readable** — a JSON manifest and an effect contract an LLM can follow without opening
  a canvas.
- **Playable parameters** — two hex colours per effect, hit count, random spread *and* starting
  rotation, an optional damage-text preview, synthesized SFX.
- **Engine-friendly events** — every effect publishes its impact times and positions
  (`onImpact`, `impacts()`), so the game can spawn damage numbers, hitstop or audio on the exact
  frame.

## Quick start

```bash
npm run build   # validate effects, write manifest + catalog, bundle public/
npm start       # http://localhost:5173
```

There is no install step: no runtime dependencies. Any static server works, and the gallery also
runs from `file://` as long as the folder layout is preserved.

## Gallery

- English by default; the interface switches between EN, FR, 中文, 日本語 and ES. Effect names,
  ids and tags stay English.
- Search, favourites (kept for the browser session).
- Progression slider (OFF by default): shuffles skills into LV tiers of N−2…N skills (LV 4 gives
  2–4 per tier). Drag cards to reorder or move them between tiers; the dice rerolls and the download
  icon exports the arrangement as `assetbook-levels.json`.
- Live canvas previews driven by a single rAF; only visible cards animate.
- Detail drawer: speed, two-colour palette, background, loop, hit count, spread, damage text,
  SFX toggle, integration snippet, deep link `#/fx/<id>`. Status effects add a Full / Start / Loop /
  End preview picker.
- `web/qa.html?cat=combat&t=0.2,0.45,0.7` renders a contact sheet of every effect at three
  frames — useful when tuning a batch.

## Repository layout

```
assets/effects/2d/
  categories.json          # category order, labels, colours
  CATALOG.md               # generated table: colours, impact times, sfx, file paths
  <category>/<slug>/
    meta.json              # card + parameters
    <slug>.js              # implementation
web/                       # the gallery (static, no framework)
  js/core.js               # stage, palette, player, impact schedule
  js/app.js                # UI
  js/sfx.js                # WebAudio synth bank
tools/build.mjs            # validate + manifest + catalog + public/ bundle
tools/serve.mjs            # local server
```

## Effect contract

`meta.json`:

```json
{
  "id": "slash-arc",
  "name": "Slash Arc",
  "category": "combat",
  "tags": ["slash", "sword", "melee"],
  "description": "…",
  "duration": 0.45,
  "blend": "lighter",
  "colors": { "primary": "#ff7a2a", "secondary": "#ffe6c2" },
  "impact": { "times": [{ "t": 0.34, "x": 0.78, "y": 0.56 }], "count": 1, "spread": 0 },
  "sfx": "slash"
}
```

`<slug>.js`:

```js
EffectLab.register('slash-arc', function (w, h, fx) {
  var cx = w / 2, cy = h * 1.18;
  return {
    draw: function (ctx, t) {
      fx.bladeArc(ctx, cx, cy, 140, -2.3, -0.85, 14, 1.2, '#ff9c4a', 0.8);
    }
  };
});
```

Rules:

- The stage is always 320×180; `w`/`h` are those values.
- `t` is normalized 0→1 over `duration`.
- `draw` is a pure function of `t` — no per-frame state — so previews can loop, scrub and freeze.
- Colours go through the `fx.*` helpers so the palette can repaint them.

### Parameters

| Field | Type | Meaning |
| --- | --- | --- |
| `colors.primary` | hex | Main hue. Re-tints every drawing call while keeping relative luminance. |
| `colors.secondary` | hex | Highlights and accents (brightest layers). |
| `impact.times` | `number[] \| {t,x,y}[]` | Impact moments. A plain `0.34` hits the stage centre; `{ "t": 0.28, "x": 0.22, "y": 0.84 }` pins the hit to the actual visual impact (stage-local coordinates 0–1). Several entries = several hits. Total impacts = entries × `hits`. |
| `impact.count` | 1–16 | Default number of repetitions ("hits"). |
| `impact.spread` | 0–120 | Max positional scatter (px) and starting rotation of each hit. |
| `status` | `{start, loop, end}` | Status effects only: seconds for each state. `duration` must be ≥ start + 3 × loop + end. |
| `sfx` | enum | `slash`, `impact`, `weapon`, `fire`, `ice`, `thunder`, `holy`, `heal`, `dark`, `nature`, `utility`, `ambient`. |

## Runtime

```js
const fx = EffectLab.player(canvas, meta, {
  colors: ['#ff7a2a', '#ffe6c2'],
  hits: 9,        // nine-hit flurry
  spread: 62,     // scattered positions and rotation
  damage: false,  // the engine owns damage numbers
  loop: true,
  bg: 'night'
});

fx.onImpact(({ index, time, x, y, angle, value }) => {
  // time in seconds, x/y in stage coordinates
  spawnDamageText(x, y, value);
  playSfx('hit');
  hitstop(40);
});

fx.play();
fx.impacts(); // full schedule: [{ index, time, x, y, angle, value }]

fx.setColors('#38ff7a', '#eaffd0');
fx.setHits(3);
fx.setSpread(40);
```

`damage: true` draws sample damage numbers at each impact (gallery preview only). For engine
use, keep it `false` and react to `onImpact`.

## Status effects

Status effects have three states — `start`, `loop`, `end` — and no impact schedule. The gallery
preview plays start → three loops → end. In a game you only say "begin" and "finish":

```js
const stun = EffectLab.status(canvas, meta);

stun.onEnd(() => removeFromScene(stun));
stun.begin();     // appearance, then it loops forever
// …later, when the debuff expires:
stun.finish();    // waits for the current loop to end, then plays the end state
```

`finish()` never cuts a loop mid-way: the state machine flips to `end` at the next loop boundary,
then fires `onEnd`. Each effect exposes `start(ctx,t)`, `loop(ctx,t)`, `end(ctx,t)`, all pure
functions of a 0→1 progress.

## Voxels & sprites

A second tab in the gallery shows **63 Minecraft-style blocks**. Textures are generated procedurally
at 16×16 (no images at all). A **Voxel / Sprite** toggle in the topbar switches the whole tab:
in Voxel mode blocks render as isometric cubes with per-face shading; in Sprite mode they render as
flat pixel sprites. Clicking a block opens a drawer with a small **Perlin-noise side-view biome**
built entirely from that block, with a reroll button.

The **Preview** button mixes several blocks into one scene. Each block gets a *Presence* slider
(how much of it appears) and a *Low / High* slider that pushes it toward the bottom layers or the
top of the terrain. The first row builds the terrain, the rows below **add patches on top of it**
(drag rows to restack). In Voxel mode the scene is isometric; in Sprite mode it is a **2D side-view
level** (Terraria-style). The mix is saved in localStorage.

Each block is one folder:

```
assets/voxels/<slug>/meta.json   # id, name, pattern, palette, tags
```

Patterns: `grass`, `flower-grass`, `noise`, `cobble`, `sand`, `gravel`, `planks`, `log`, `ore`, `snow`, `ice`,
`liquid`, `obsidian`, `glow`, `mossy`, `bricks`, `tnt`, `leaves`, `metal`, `gem`, `books`, `table`,
`furnace`, `chest`, `wool`, `glass`, `terracotta`, `wavy`, `column`. The machine-readable list is
generated at `web/data/voxels.js` (`window.VOXEL_MANIFEST`) and the human table at
`assets/voxels/CATALOG.md`.

### Helper reference

`glow`, `blob`, `ring`, `spark`, `star`, `shine`, `crescent`, `wedge`, `poly`, `bladeArc`,
`streak`, `bolt`, `motion`, `streakPoint` — all take the canvas context first. They accept hex
colours and are palette-aware.

## 3D buildings

A third tab hosts four **procedural building generators**: Castle, Temple, House and Tower / Office.
Each card is a seeded variation; clicking it opens a live orbit view (drag to rotate, scroll to zoom)
with sliders for **floors, width, depth and detail**, plus *New version* and *Reset*.

A **Simple / WFC city** toggle switches the generator. *Simple* is one rectangular building.
*WFC city* runs a wave-function-collapse pass over **16 road module masks** (straight, corners, T,
crossroads, dead ends) with connector matching, forces a main avenue, then builds a styled city:

- raised sidewalks and curbs, asphalt with lane dashes, parked cars,
- glass-banded towers with balconies, rooftop units and setbacks (tower),
- crenellated stone blocks and turrets (castle), colonnades (temple), gabled cottages (house),
- street lamps, planters, parks, and the occasional **footbridge** over a straight street.

The generators assemble coherent module sets, so elements always belong together: castles place
curtain walls between corner towers with a gate aligned to the approach path, temples stack platform
tiers, a colonnade and a pediment roof, houses get a gable roof, chimney and garden path, towers
stack window bands, balconies and a parapet. Paths, doors and props come from the same kit as the
building they serve.


### 3D source files

Each generator also ships as an editable Blender scene and as per-portion GLB chunks:

```
3d/blend/<type>.blend          # castle, temple, house, tower
2d/glb/<type>/<portion>.glb    # foundation, walls, roof, windows, towers, props, path
tools/build3d_blend.py         # rebuilds both sets headlessly
```

Regenerate with:

```
blender --background --python tools/build3d_blend.py
```

Rendering lives in `web/js/build3d.js`: a painter's-algorithm Canvas 2D renderer with near-plane
clipping, per-face lighting and a generated sky — no WebGL, no dependencies.

## Sounds

`web/js/sfx.js` synthesizes one-shots with WebAudio (oscillator chords, melodies, filtered noise and a generated reverb), so there are
no audio files to ship. The gallery's "♪ Son" toggle is off by default. To mute everywhere:
`EffectLabSFX.setMuted(true)`.

## Deploy

`vercel.json` sets `buildCommand: npm run build` and `outputDirectory: public`. The build
assembles a self-contained bundle in `public/` (gallery at the root, assets next to it), so no
rewrite rules are needed.

Any static host works too: publish `public/`.

## Adding an effect

1. Create `assets/effects/2d/<category>/<slug>/meta.json` (the folder name is the id).
2. Add `<slug>.js` calling `EffectLab.register('<slug>', …)`.
3. Run `npm run build` — validation, manifest, catalog, script tags and the public bundle.

The build fails on an unknown category or sfx, invalid hex colours, impact times outside 0–1,
missing files, or a JS file that does not register its own id.

## License

MIT — see [LICENSE](LICENSE).
