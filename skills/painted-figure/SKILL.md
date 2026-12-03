---
name: painted-figure
description: This skill should be used when a painted-animation / p5.brush film needs characters that turn (front, three-quarter, profile, back), walk without sliding, kneel or sit, and show expressions (sorrow, weep, pain, peace, surprise, awe, resolve), in any world: biblical scenes, Java 1945 (peci, sarung, kebaya, caping), or modern explainers. Provides the FIGURE module with costume presets.
---

# painted-figure: portable painted characters

## Setup
1. Copy `assets/figure.js` from this skill's folder into the project's `src/figure.js`.
2. Load it in `studio.html` after `src/core.js`, `src/timeline.js`, `src/style.js` (optional) and `src/hands.js` (optional), before the scene files. It does not need a kit.
3. Check the model sheets once (add `--soft-gl` without a GPU):
   `node render.mjs --loop=figviews --sheet=0.5 --cols=1 --w=1600 --out=out/check/figviews.jpg` · `--loop=figwalk --strip=0:1 --cols=5` · `--loop=figfaces --sheet=0.5 --cols=1 --w=1600`
The complete API (every spec field and acting option) is in `references/FIGURE.md`; reference renders are `references/model-sheet-views.jpg` and `references/model-sheet-walk.jpg`.

## Essentials
```js
const F = FIGURE;
const p = F.draw(x, y, h, 'youth', { t, key: 'B_adi', view: 'three-quarter', expr: 'resolve' });
// p = { head, top, chest, handR, handL, elbowR, elbowL, shoulderR, shoulderL, footR, footL, u }  (world px)
const w = F.walkTo(t, 2, 6, 300, 1500, h, { weight: 0 });          // feet stay planted
F.draw(w.x, y, h, 'sarungMan', { t, key: 'C_pak', view: 'profile', walk: w.walk });
```
- `(x, y)` = ground point between the feet; `h` = standing height in px; `key` unique per figure in a shot; `t` for motion.
- Costume `spec`: `body` (robe, tunicLegs, dress, shirtTrousers, shirtSarung, kebaya, suit), colours, `drape` (sash, shawl, veil, cloak, cape), `head` (peci, veil, hood, helmet, caping, cap), hair, beard, skin (`F.SKIN` = `HANDS.SKIN`), build, age, `faceless`. Derive variants with `F.spec(base, changes)`, built once outside the frame function.
- Presets `F.PRESETS`: biblical `jesus, mary, john, magdalene, soldier, centurion`; Java 1945 `youth, sarungMan, kebayaWoman, villager, whiteSuit` (back view, faceless).
- Acting: `view` / `turn` (any value blends; drapes, hats and the face go round continuously), `headTurn` and `F.turnTo` (head leads), `walk` / `weight`, `pose` stand / kneel / sit and `kneel: 0..1`, arm angles `aR bR aL bL` (+ `hxR/hxL` to fold an arm across the chest), `handR/handL` (a HANDS pose), `handDetail` (`'closeup'` | `'general'` | `'far'`, or pass the same words as `hands`), `expr` (8, blendable `[from, to, k]`), `blink`, `eyes`, `look`, `nod`, `tilt`, `lean`, `wind`, `tint`, `silhouette`.
- Sleeves are two tapered limbs (upper arm, forearm) with a round elbow and, when outlines are off, a shadow along the side away from the key light. They are not a single straight ribbon.
- Props in hand: `F.pose(...)` gives the same points without painting; `F.reach(..., 'R', target)` returns the arm angles that put a hand on a world point.

## Rules
- Real historical people are never drawn as a likeness: use `whiteSuit` or any spec with `faceless: true` in a back or back-three-quarter view; let costume and staging tell who it is.
- Set expressions explicitly; in serious films nobody smiles by default.
- Separate overlapping figures by value and temperature (one cooler and darker, the front one with a lit edge) when `STYLE.outline` is off.
- Check every walk, turn and kneel with an every-frame strip (`node render.mjs --strip=a:b`), not stills.
- Cost ≈ 0.07 s per figure in software GL, ≈ 0.2 s with HANDS hands (used from `h` ≥ 300 px).

Known limits: the far arm changes layer about 20° off front/back; do not turn a kneeling figure through exact front; `sit` is torso only; a child is an adult rig with a bigger head.
