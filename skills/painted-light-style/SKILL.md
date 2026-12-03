---
name: painted-light-style
description: This skill should be used when the user wants a painted-animation / p5.brush film without outlines ("tanpa outline", "no outline", a soft painterly cel-shaded game-like look shaped by light), or wants to switch an existing film between outlined and outline-free styles, or fix shading, rims, shadows or banded skies in that style. Provides the STYLE module.
---

# painted-light-style: films without outlines, shaped by light

## Setup
1. Copy `assets/style.js` from this skill's folder into the project's `src/style.js`.
2. Load it in `studio.html` right after `src/timeline.js`, before the kit, `hands.js`, `figure.js` and scenes.
3. Choose the look: `outline: false` (no outlines, default in the file) or `true` (classic outlined; every frame then renders exactly as without the module). The switch is the `outline` field of the `ST` object near the top of the file.
The file's header comment documents every option.

## What it does with outlines off
Every formerly outlined shape gets a soft cast/contact shadow, one smooth shadow mass on the side away from the key light (fine steps clipped to the form, cooler than the lit side) and a continuous tapering rim of light on the lit edge. Ink-coloured lines and dots (eyes, writing, clock hands, seams) become a dark tone of the colour they sit on, never black. See-through shapes stay clear with a soft edge.

## Per shot
`STYLE.set('lamp' | 'day' | 'dawn' | 'morning', { pos: [x, y] } or { dir: [dx, dy] }, ...overrides)`: `pos` is a point light (world px), `dir` points toward the light; overrides `shade`, `shadeK`, `rim`, `rimK`, `rimW`, `cast`, `castOp`, `castD`, `split`. Animate light changes (dimming sun, window light growing) by calling `set` with values from `seg`/`ease`.

Per-shape options (ignored with outlines on): `flat: 1` (no shading), `form: 1 | 2 | 3` (shade a shape that never had an outline; 3 = finger sliver), `shade: false`, `split`, `shadeK`, `cast: false`, `castOnly: 1`, `rim: false`, `local: colour`.

Helpers (no-ops with outlines on): `STYLE.contact(x, y, rx, ry, op)` soft contact shadow · `STYLE.sky(cols, { y0, y1, x0, x1, bands })` smooth multi-colour sky (use instead of banded skies) · `STYLE.grad(...)` one-colour vertical gradient · `STYLE.haze(...)` atmospheric veil for far layers · `STYLE.fold(pts, col, k)` gentle cloth fold (cream on white, flags stay true) · `STYLE.seam(cloth, dark)` · `STYLE.bloom(x, y, r, col, a)` · `STYLE.on(local, fn)` · `STYLE.nocast(on, fn)` · `STYLE.dark(col)`.

## Rules learned in production
- Deleting outlines naively fails (shapes merge, details vanish, everything goes flat); keep this light rig on.
- Separate overlapping same-colour shapes by value and temperature; rims on white are warm amber, not white.
- Flags and national colours: fold shading only, never form shading.
- Faces: a small soft shadow on the far side and under chin or brim, never a hard split.
- Cost ≈ the outlined style (≈ 3.5–5 s/frame in software GL).
- It patches `brush.Polygon.prototype.wash` and the 2D context `fill` (p5.brush 2.2.3 internals); recheck after upgrading p5.brush.
