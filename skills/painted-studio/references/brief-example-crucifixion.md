# "Sudah Selesai" — a 40-second hand-painted film of the crucifixion of Jesus, from the road to Golgotha to his death on the cross

Project folder: `/home/claude/work/salib` (absolute paths; `cd` into it for every shell command).
Engine: painted-animation (p5.js + p5.brush), 1920×1080, rendered at 12 fps. No text anywhere.

## Tone: reverent, sorrowful, dignified — like a fine illustrated children's Bible
- Non-graphic. No blood, no wounds, no nails, no hammering, no whipping, no close-ups of suffering. The nailing is never shown: we cut from the cross lying on the ground to the cross being raised.
- The crown of thorns is a simple woven ring of dark twigs on his head, nothing more.
- On the cross Jesus wears a cream loincloth; arms out along the beam, body upright, calm face. His suffering is told by light, weather, posture and the people around him, not by injury.
- The death is told by: darkness at noon, Jesus lifting his face to the sky one last time, then bowing his head; the wind stops; the earth trembles; the centurion takes off his helmet and kneels.

## Look: the no-outline, light-shaped style (already built)
- `src/style.js` with `STYLE.outline = false` (active): no ink outlines; soft shadow side, tapering warm rim, soft cast shadows, ink details as dark local tones, `STYLE.set(preset, {pos|dir})` per shot, helpers `contact`, `grad`, `haze`, `bloom`. Read its header comment and `notes/STYLE_NOTES_from_merdeka.md`.
- `src/kit.js` is the Jesus-film kit (cast: jesus, mary, john, magdalene, disciples, silhouette mode; props: crosses, hills, sky, clouds, rocks, town, sun, rays...). Read `KIT.md`. It was written for the outlined style: add whatever small STYLE hooks the kit's person and props need (as was done for another kit) so characters separate by light without outlines. Keep everyone on model (Jesus: cream robe, red mantle, brown shoulder-length hair and beard; Mary: blue mantle and veil; John: young, no beard; Magdalene: plum mantle and veil).
- `src/hands.js` (HANDS, see `HANDS.md`) for every hand that is big enough to read (Simon's hands on the beam, Mary's clasped hands, John's hand on her shoulder, the centurion's hands on his helmet).
- New characters you add to the kit: Roman soldiers (red tunic, bronze helmet with a crest for the centurion, spear), Simon of Cyrene (sturdy, brown and ochre robe), a few women of Jerusalem (veils), a crowd helper that is cheap.

## Colour arc
Hot pale morning in the city (A) → yellow-grey sky with gathering cloud (B) → heavy grey-violet sky at noon (C) → near-night darkness with a dim, eclipsed sun (D, E) → deep blue-violet with a thin line of light on the horizon (F). Motif: the light. It drains from the world as he dies; a single thin line of dawn-like light remains at the very end (a quiet promise of the resurrection, never explained).

## Shots (fixed times; total 40 s)
| shot | time | what happens (the reads) | seam IN → OUT |
|---|---|---|---|
| A Via Dolorosa | 0–7 | A narrow street of Jerusalem, stone walls, onlookers. 0.6–2.2 Jesus carries the crossbeam on his shoulder, slow heavy walk, soldiers beside him; 2.2–3.4 he stumbles to one knee; 3.4–5.0 Simon of Cyrene steps out of the crowd and lifts the beam onto his own shoulder; 5.0–7.0 Jesus rises and walks on beside him; women of Jerusalem weep at the side. | iris opens from black → brushWipe ['#8A7A6A', '#5C5470'] |
| B The hill | 7–13 | Wide: the procession climbs the bare hill of Golgotha outside the city walls, small figures, two other condemned men; cloud gathers over the sky; the empty upright posts wait on the crest. | brushWipe in (second half, same colours) → dissolve to C over 0.5 s (flash toward '#4E4A5E') |
| C The cross is raised | 13–19 | Low angle against a heavy grey-violet sky: soldiers pull ropes and the cross with Jesus on it rises from slanted to upright (13.6–15.6), settles with a small shudder; the two other crosses beside it (silhouettes, smaller); Mary, John and Magdalene stand at the foot, small, looking up. | dissolve in → brushWipe ['#3A3550', '#22203A'] |
| D Darkness at noon | 19–26 | The sun dims behind a dark disc of cloud; the land goes dark and cold; medium shot of the foot of the cross: Mary sinks to her knees, hands clasped; John kneels beside her and puts his arm around her; Jesus, above, turns his head down toward them. | brushWipe in → cut |
| E It is finished | 26–33 | Closer on Jesus on the cross against the dark sky (dignified framing, chest up, arms out to the frame edges): 26.6–28.6 he lifts his face to the sky; 28.6–29.6 a last breath (shoulders rise and fall); 29.6–31.0 he bows his head; the wind that moved his hair and cloth stops; 31.0–33.0 the image shakes (earthquake), dust falls; cut to a soldier-centurion at the foot taking off his helmet and kneeling (32.0–33.0) or include him in a reverse shot. | cut → slow fade toward dark |
| F Silence | 33–40 | Wide: three crosses in silhouette on the hill against a deep blue-violet sky, Mary, John and Magdalene small at the foot; slow pull back; a thin line of pale light appears along the horizon (35–38) and holds; fade to black over the last 1.2 s, fully black by 39.9. | → fade to black |

## Files (you own these)
- `src/kit.js` (extend: STYLE hooks, soldiers, Simon, women, crowd, street set, upright posts, ropes, crossbeam carried; the existing API must keep working).
- `src/scenes/salib.js`: all six shots in one IIFE ending with `shots([[0, A], [7, B], [13, C], [19, D], [26, E], [33, F]])`, with `STYLE.set(...)` per shot (and changes over time where the light changes).
- You may make small fixes in `src/style.js` and `src/hands.js` if this film needs them; keep `STYLE.outline = true` rendering as before.

## Rules
- Read `ANIMATION_GUIDE.md` first (rules, principles, Painting, Time and motion, Engine), then `KIT.md`, `HANDS.md`, the header of `src/style.js`. Skim `src/core.js` / `src/timeline.js` for signatures.
- Pure functions of t, `hash(i)`, `boilSeed(key)` per element, no globals named after p5's.
- Performance (software GL, no GPU): aim ≤ ~6 s/frame in the render log; at most one or two big watercolour `fill`s per shot.
- Look budget: at most 8 looks for the whole film, each a contact sheet covering several shots (`node render.mjs --sheet=<times> --cols=4 --w=480 --out=out/check/s_N.jpg --soft-gl`, at least 6 frames per sheet), opened with the Read tool. Spend the last look on a full-film sheet that covers every shot and seam.
- Work shot by shot, A to F. Economical with tokens: read each file once, targeted edits, do not reread large files.
- When done, remove TODO from salib.js and write `notes/NOTES.md` (under 120 words: what you made, looks used, known issues, mean ms/frame).
