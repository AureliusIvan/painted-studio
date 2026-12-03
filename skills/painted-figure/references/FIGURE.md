# FIGURE: the portable painted character (`src/figure.js`, global `FIGURE`)

The cast system of `kit.js` (views and turning, walk cycle, expressions, the shared head) as a standalone module. The
costume is a description (`spec`), not a fixed cast, so any film can use it: a Passion play, Java in 1945, an office
explainer. Load it after `src/core.js`, `src/timeline.js`, `src/style.js` and `src/hands.js` (`studio.html` does). It does
not need `kit.js`. The film `salib.js` still uses the kit; both draw with the same code, so they look the same.

```js
const F = FIGURE;
const p = F.draw(x, y, h, 'youth', { t, key: 'B_adi', view: 'three-quarter', expr: 'resolve' });   // a preset
F.draw(x, y, h, { body: 'kebaya', top: '#3F8A86', bottom: '#5A3E2E', bun: true, skin: F.SKIN.sawo }, { t, key: 'B_sri' });
// p = { head, top, chest, handR, handL, elbowR, elbowL, shoulderR, shoulderL, footR, footL, u }  world px
```

`(x, y)` = ground point between the feet, `h` = standing height in px (`u = h / 10`; the head is about 2.3 u). Every call
is a pure function: pass `t` for motion, and a `key` unique in your shot (it seeds the boil).

## Costume: `spec`

| field | values |
|---|---|
| `body` | `'robe'` · `'tunicLegs'` (soldier: short tunic, bare legs) · `'dress'` · `'shirtTrousers'` · `'shirtSarung'` · `'kebaya'` (fitted blouse over a kain) · `'suit'` |
| `top`, `bottom` | colours: the robe / tunic / dress / shirt / kebaya / jacket, and the trousers / sarung / kain (a suit's trousers default to `top`) |
| `band`, `shirt`, `belt`, `armor` | sarung band · the shirt under a suit · a belt line (robes) · a leather cuirass (colour) |
| `hem`, `ragged` | robe kinds: hem height above the ground in u (above 0 the legs are bare; tunic 3.3, dress 2.5). Sarung / kain: ankle gap (.5) |
| `sleeve`, `sleeveL`, `sleeveR` | `'short'` for short sleeves; a colour per sleeve (a mantle over one arm) |
| `shoes` | a colour, or `'none'` for bare feet |
| `drape`, `drapeCol` | `'none'` · `'sash'` (diagonal mantle) · `'shawl'` · `'veil'` (head veil and long cloak) · `'cloak'` (long cloak, bare head) · `'cape'` (soldier's, with a shoulder fold) |
| `head`, `headCol`, `crest` | `'none'` · `'peci'` · `'veil'` (head cloth only) · `'hood'` (head cloth with a shoulder piece) · `'helmet'` (+ `crest` colour) · `'caping'` · `'cap'` |
| `hair`, `hairStyle`, `bun` | colour; `'short'` · `'long'` · `'wild'` · `'bald'`; `bun: true` adds a low bun at the nape |
| `beard`, `beardLen` | `true` (hair colour) or a colour; length factor (1 = short) |
| `skin`, `blush` | hex, e.g. `F.SKIN.langsat / kuning / sawo / sawoTua / coklat / gelap` (= `HANDS.SKIN`); rosy cheeks |
| `build`, `age` | `'slim'` · `'average'` · `'sturdy'`; `'child'` (bigger head: give a smaller `h`) · `'adult'` · `'elder'` (a slight stoop) |
| `faceless`, `pose` | never paint a face; default options for this figure (e.g. `{ view: 'back' }`) |

`F.spec(base, changes)` makes a new spec from a preset: `F.spec('youth', { top: '#586F8E', head: 'cap' })`. Build each
spec once (outside the frame function): the module caches what it derives from a spec object.

## Presets: `F.PRESETS`

- Biblical (the kit's look): `jesus`, `mary`, `john`, `magdalene`, `soldier`, `centurion`.
- Java, 1945: `youth` (white shirt, khaki trousers, peci), `sarungMan` (shirt, sarung, peci), `kebayaWoman` (kebaya, kain,
  bun), `villager` (caping, short sleeves, bare feet), `whiteSuit` (white suit and peci, **seen from behind, faceless**).
- Real historical people are never drawn as a likeness: use `whiteSuit` (or any spec with `faceless: true` and a back or
  back-three-quarter view) and let the costume and the staging say who it is.

## Acting: `o`

| option | meaning |
|---|---|
| `view` | `'front'` (default), `'three-quarter'` / `'three-quarter-left'`, `'profile'` / `'profile-left'`, `'back-three-quarter'`, `'back'` (`F.VIEWS`) |
| `turn` | heading in turns added to the view: 0 front, .125 three-quarter right, .25 profile right, .5 back, negative = left. Any value blends; animate it to turn. Drapes, hats and the face go round continuously (nothing flips at profile) |
| `headTurn` | extra heading of the head (±.2). `F.turnTo(t, t0, t1, a0, a1, lead)` returns `{ turn, headTurn }` with the head leading |
| `walk` | `true` or `{ phase (cycles, 1 = two steps) or speed (with t), amp 0..1, weight 0..1 }`. The stride brings the leading foot and shin out of a robe or sarung, the hem opens and lifts, the trailing heel peels off, the body bobs, free arms counter-swing |
| `weight` | default walk weight: 0 light, 1 heavy (shorter, slower, lower steps) |
| `pose`, `kneel` | `'stand'`, `'kneel'`, `'sit'` (torso only: `y` is the seat or table line; paint the chair or table after). `kneel: 0..1` blends stand to kneel |
| `aR bR aL bL` | arm angle at the shoulder and extra bend at the elbow, radians. `a`: 0 = straight out (to the side at the front, ahead in profile), +1.57 up, −1.57 down. Arms you pose do not swing. `hxR` / `hxL` (−1..1) force which way an arm folds, e.g. `hxL: 1` brings the near arm across the chest at three-quarter |
| `handR`, `handL` | a `HANDS` pose name or options object for that hand (`'point'`, `'fist'`, `{ pose: 'hold', view: 'palm' }`); `false` = no hand (paint your own) |
| `expr` | `neutral sorrow weep pain peace surprise awe resolve` (`F.EXPR`), `[from, to, k]` to blend, or an object of the same fields |
| `blink`, `eyes`, `look`, `nod`, `tilt` | `blink: false` stops blinking; `eyes: 'closed'`; `look: [x, y]` −1..1; `nod` −1 (face lifted) .. 1 (bowed); `tilt` leans the head |
| `lean`, `flip`, `wind`, `idle`, `seed` | shear toward +x (feet stay put); mirror; cloth and hair blown; `idle: 0` freezes breathing; phase offset between figures |
| `tint` | `[colour, 0..1]`: every colour mixed toward a light (night, dusk) |
| `silhouette` | a colour (or `true` = ink): one flat shape, no face |
| `t`, `key`, `sw`, `shadow: false`, `lite`, `hands`, `handsFrom` | time; boil seed; ink weight; no ground shadow; flat cheap figure (default below 85 px); `hands: false` or the height from which `HANDS` are used (default 300) |

Walking without sliding feet:

```js
const w = F.walkTo(t, 2, 6, 300, 1500, h, { weight: 0 });        // -> { x, walk }
F.draw(w.x, y, h, 'sarungMan', { t, key: 'C_pak', view: 'profile', walk: w.walk });
// or drive it yourself: walk: { phase: distance / F.stride(h, weight) }   (stride = px per cycle = .76 h, heavy .39 h)
```

Props in the hand: build the options once, then use the returned points (or `F.pose` before drawing).

```js
const o = { t, key: 'D_flag', view: 'three-quarter', aR: .9, bR: .4, handR: 'grip' };
const p = F.pose(x, y, h, 'youth', o);            // same object as F.draw returns, nothing painted
drawPole(p.handR); F.draw(x, y, h, 'youth', o);   // pole behind the figure; draw it after for in front
Object.assign(o, F.reach(x, y, h, 'youth', o, 'R', target)) // -> o.aR, o.bR that put the hand on a world point
```

`F.head(spec, cx, cy, r, o)` paints a head and shoulders alone (close-ups, faces): `(cx, cy)` = middle of the skull,
`r` = px per head unit (the head is about 2 r tall); `o { view, turn, nod, tilt, expr, look, eyes, blink, tint, t, key }`.

## Style and hands

- Outline on / off follows `STYLE.outline` (see `style.js`): with it off, figures are light-shaped, with a soft contact
  shadow; below 85 px they are flat shapes. Without `style.js` loaded they are drawn with ink outlines.
- Hands come from `HANDS` whenever it is loaded (`hands: false` turns them off). `handDetail` (or `hands: 'closeup' | 'general' | 'far'`) picks the level; leave it unset and the palm size chooses (`HANDS.level`). Without `hands.js` the hand is a simple oval.
- Sleeves are an upper arm and a forearm, wider at the shoulder and the elbow, narrow at the wrist, with a round joint. Outlines off: each limb is form-shaded and a darker band sits on the side away from `STYLE.light`.
- Cost in software GL: about .07 s per figure, about .2 s with `HANDS` hands.

## Model sheets

```
node render.mjs --loop=figviews --sheet=0.5 --cols=1 --w=1600 --out=out/check/figviews.jpg --soft-gl   # presets x front, 3/4, profile, back
node render.mjs --loop=figwalk --strip=0:1 --cols=5 --out=out/check/figwalk.jpg --soft-gl             # robe, sarung, kebaya, trousers; profile and 3/4
node render.mjs --loop=figfaces --sheet=0.5 --cols=1 --w=1600 --out=out/check/figfaces.jpg --soft-gl   # the 8 expressions on three presets
```

## Known limits

- The far arm switches from in front of the body to behind it about 20° off the front and the back view: a small layer
  change, not a drape snap. Kneeling figures should not be turned through the exact front (the kneel is drawn to one side).
- `sit` is a torso only; the legs under a table or chair are yours to hide. A child is an adult rig with a bigger head.
- Hats are view-symmetric (peci, caping) or have one visor (cap). `caping` is wide: leave room between neighbours.
