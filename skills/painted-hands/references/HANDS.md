# HANDS: the standard painted hand (`src/hands.js`)

One global, `window.HANDS`. Load it after `src/core.js` and `src/timeline.js` (in `studio.html` it sits right after
`src/kit.js`). Every call is a pure function of its arguments; pass `t` for the idle motion.

```js
const h = HANDS.draw(x, y, size, { pose: 'pen', rot: -.7, flip: true, skin: HANDS.SKIN.sawo,
                                   sleeve: { style: 'kebaya', color: '#D88C90', length: 4 }, t, key: 'writer' });
// h = { wrist, palm, tips[5] (thumb..pinky), thumb, index, grip, angle, m(px, py) }
```

- `(x, y)` is the wrist, `size` the palm width in px. Hands read from about 40 px to 400 px.
- All returned points are world positions and exact: draw props at them. `m(px, py)` maps the hand's local space
  (unit = palm width, wrist at 0,0, fingers toward -y, thumb on +x) to the world.

## Options

| option | meaning |
|---|---|
| `pose` | a name from the library, or a pose object. Default `'rest'`. |
| `mix` | `{ a, b, k }`: blend two poses, k = 0..1. Use it to animate (`k` from `seg`/`ease`). Overrides `pose`. |
| `rot` | wrist angle in radians. 0 = fingers up, positive = clockwise. |
| `flip` | mirror: the other hand. Not flipped, back view, the thumb is on the right (a left hand). |
| `view` | `'back'` (default), `'palm'` (same hand turned over; curled fingers lie on the palm), `'side'` (edge-on from the thumb side: bends show in profile, the palm faces +x). |
| `skin` | hex. `HANDS.SKIN`: `langsat, kuning, sawo` (default, sawo matang), `sawoTua, coklat, gelap`. The shadow and crease tones are derived (`HANDS.shade(skin)`). |
| `sleeve` | `{ style: 'none' \| 'shirt' \| 'kebaya' \| 'robe' \| 'uniform', color, length, cuff }`. `length` = how far it runs up the forearm, `cuff` = where it starts (both in palm widths from the wrist; defaults 3 and .3). Shirt: paler buttoned cuff. Kebaya: fitted, scalloped lace edge. Robe: wide loose mouth the wrist sits inside. Uniform: dark turned cuff with a braid line. |
| `arm` | bare forearm length in palm widths when there is no sleeve (default .5; 0 = none). |
| `t`, `idle` | time for the finger breathing; `idle: 0` (or no `t`) turns it off. |
| `key` | boil seed. Required when a frame has more than one hand. |
| `sw` | ink weight. Default scales with size (`size / 150`, clamped .35 to 1.1). Lower it under a zoomed camera. |
| `ink`, `tint`, `nails` | outline colour (`null` = none); `[colour, k]` mixes every colour toward a light; `nails: false` drops them. |
| `detail` | `'closeup'`, `'general'` or `'far'`. Omit it and the palm width chooses: closeup from 96 px, general from 30 px, otherwise far. All three draw the same shorter, fuller fingers. Creases and nails are painted only from 80 px and 96 px, so a small close-up does not grow cuts on the knuckles. `far` is a palm, one finger mass and a thumb (about 3 shapes). Returned grip points stay exact at every level. `HANDS.level(size)` is the size rule. |
| `only` | `0..4` (thumb..pinky): draw that one digit again. Use it to sandwich a prop: hand, prop, then the digit. `only` is ignored at `far`. |

## Helpers

- `HANDS.solve(x, y, size, o)`: the same result object as `draw`, without drawing.
- `HANDS.tip(x, y, size, o, i)`: world position of fingertip `i` (0 = thumb).
- `HANDS.place(target, size, o, which = 'grip')`: the wrist position that puts the grip (or `'palm'`, or tip `0..4`)
  exactly on `target`. Place the prop first, then the hand:

```js
const o = { key: 'w', pose: 'pen', rot: -.72, flip: true, t }, w = HANDS.place(penGrip, 150, o);
HANDS.draw(w[0], w[1], 150, o); drawPen(); HANDS.draw(w[0], w[1], 150, { ...o, only: 1 });   // index over the pen
```

- `HANDS.pose(name)`: a copy of a library pose. `HANDS.mixPose(a, b, k)`: a blended pose object.
- `HANDS.pair(x, y, size, o)`: palms together (prayer), edge-on; `(x, y)` is the point between the wrists.
- `HANDS.clasp(x, y, size, o)`: one hand wrapped over the other; `(x, y)` is the centre. `o.under` / `o.over` set
  the two poses, `o.open` the angle between the forearms. Both return `{ a, b, grip, angle }`.
- `HANDS.shapes`: brush shapes used by the last `draw` (for budgets).

## Poses

`rest, open, spread, point, fist, grip, pen, pinch, hold, type, press, wave, salute, bless, cup, reach`

| pose | use | `grip` returns |
|---|---|---|
| `pen`, `pinch` | tripod grip; needle or thread | the point between thumb tip and index tip |
| `hold` | flat edge grip of paper or cloth, fingers together | between the thumb tip and the index's middle joint |
| `fist`, `grip`, `point`, `bless` | closed hand; rope or pole | the centre of the fist |
| everything else | open hands; `cup` holds a cup | the palm (in side view, the hollow in front of it) |

A pose is data:

```js
{ f: [[spread, b1, b2, b3], ...4],   // index..pinky. spread in radians (+ fans out), bends 0 = straight, 1 = curled
  th: [spread, b1, b2, opposition],  // thumb: angle out from the hand, two bends, 0..1 across the palm
  touch: 0..1,                       // pull the thumb tip onto the index tip
  g: { pinch, hold, fist, palm } }   // weights for the grip point
```

Add your own with `HANDS.POSES.name = {...}`. Blends interpolate everything, including the grip point.

## How it is painted

- Back and palm views: forearm, palm, fingers and thumb are outlined first and washed second, so the hand is one
  silhouette with no seams. Then one darker wash (outer edge on the back, the hollow on the palm), knuckle marks
  (back) or two palm creases, and pale nails from 100 px up.
- A finger bends away from the viewer, so in back view a curled finger shortens to a knuckle bump and its tip is
  hidden under the hand; in palm view the folded part is drawn on top. An opposed thumb (> .5) goes under the hand
  on the back view and over the fingers on the palm view. Returned tips are still the true positions.
- Cost: about 22 brush shapes with a sleeve (26 with nails); 12 to 16 below 70 px. Roughly 125 ms a hand with `--soft-gl`.

## Model sheets

```
node render.mjs --loop=hands --sheet=0.5 --cols=1 --w=1200 --out=out/check/hands.jpg --soft-gl
node render.mjs --loop=handsmotion --sheet=0.5 --cols=1 --w=1200 --out=out/check/handsmotion.jpg --soft-gl
```

`hands`: every pose, back view, both hands, six skin tones, four sleeves. `handsmotion`: three blends at three
phases each (dots mark the returned tips and grip), side and palm views, `pair`, `clasp`, and a 40 px row.

## Limits

- Flat 2D: there is no three-quarter view, and `side` is always seen from the thumb side.
- In back view `pen`, `pinch`, `cup`, `fist` are mostly knuckles. Use `side` when the fingers must act in profile.
- The thumb can only be layered whole (under or over the hand), and a prop is layered by draw order plus `only`.
