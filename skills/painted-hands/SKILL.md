---
name: painted-hands
description: This skill should be used whenever a painted-animation / p5.brush film shows hands (writing, typing, sewing, holding a rope, cup, flag or cloth, praying, saluting), or the user asks for better, consistent or standard hands in a painted animation. Provides the HANDS module: 16 poses, pose blending, exact grip points, skin tones and sleeves.
---

# painted-hands: the standard painted hand

## Setup
1. Copy `assets/hands.js` from this skill's folder into the project's `src/hands.js`.
2. Load it in `studio.html` after `src/core.js`, `src/timeline.js`, `src/style.js` (if used) and the kit, before the scene files.
3. Check the model sheets once: `node render.mjs --loop=hands --sheet=0.5 --cols=1 --w=1200 --out=out/check/hands.jpg` and `--loop=handsmotion` (add `--soft-gl` without a GPU).
The full API and pose format are in `references/HANDS.md`.

## Essentials
```js
const h = HANDS.draw(x, y, size, { pose: 'pen', rot: -.7, flip: true, skin: HANDS.SKIN.sawo,
                                   sleeve: { style: 'kebaya', color: '#D88C90', length: 4 }, t, key: 'writer' });
// h = { wrist, palm, tips[5] (thumb..pinky), thumb, index, grip, angle, m(px, py) } — exact world positions
```
- `(x, y)` = wrist, `size` = palm width in px (reads from ~40 to ~400 px).
- Poses: rest, open, spread, point, fist, grip, pen, pinch, hold, type, press, wave, salute, bless, cup, reach. `grip` returns the pen/needle point for pen and pinch, the paper edge for hold, the fist centre for fist/grip/point/bless, the palm otherwise.
- Options: `mix: { a, b, k }` to animate between poses; `rot`, `flip`, `view: 'back' | 'palm' | 'side'`, `skin` (`HANDS.SKIN`: langsat, kuning, sawo, sawoTua, coklat, gelap), `sleeve: { style: 'none' | 'shirt' | 'kebaya' | 'robe' | 'uniform', color, length, cuff }`, `detail: 'closeup' | 'general' | 'far'` (omit it and the palm size chooses: closeup from 96 px, general from 30 px, far below that; `HANDS.level(size)` returns the same), `t`/`idle`, `key` (unique per hand), `sw`, `ink`, `tint`, `nails`, `only` (redraw one digit over a prop).
- `closeup` and `general` paint separate fingers. Creases start at 80 px and nails at 96 px, so a smaller hand stays plain instead of growing knuckle cuts. `far` is three shapes: palm, one finger mass, one thumb. Fingers are short and full. Grip points stay exact at every level.
- Helpers: `HANDS.place(target, size, o, which)` returns the wrist position that puts the grip (or palm, or a tip) on a target; `HANDS.solve`, `HANDS.tip`, `HANDS.pair` (palms together), `HANDS.clasp` (one hand over the other), `HANDS.mixPose`, `HANDS.POSES`, `HANDS.shapes` (shape count of the last draw).

## Use it well
1. Place the prop first, then the hand: `const w = HANDS.place(propGrip, size, o)`, then `HANDS.draw(w[0], w[1], size, o)`.
2. Sandwich held props: draw the hand, the prop, then `HANDS.draw(..., { ...o, only: 1 })` so the index finger is over it.
3. Animate with `mix`, never by swapping poses between frames; offset two hands' timings.
4. One skin tone and one sleeve per character, stored once and reused in every shot.
5. Back view for most hands; `side` when fingers act in profile (in back view pen, pinch, cup and fist read mostly as knuckles); `palm` when the inside faces the camera.
6. Close-ups 150–400 px, medium shots 40–90 px (nails and creases drop out automatically when small).
7. In the no-outline style (`painted-light-style`), fingers get a soft dark sliver on the far side and no knuckle chevrons; that is built in.
8. Budget ≈ 22–26 brush shapes per hand with a sleeve (≈ 0.1 s in software GL). Check story-carrying hands with a full-resolution crop (`--crop=x,y,w,h`): props must sit at the grip, thumbs on the correct side after `flip`, a typist's two hands must not overlap.

Limits: flat 2D only (no three-quarter hand view); `side` is always from the thumb side.
