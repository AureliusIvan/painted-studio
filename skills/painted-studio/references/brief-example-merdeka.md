# "Merah Putih" — a 40-second hand-painted film about how Indonesia proclaimed its independence (August 1945)

Project folder: `/home/claude/work/merdeka` (absolute paths; `cd` into it for every shell command).
Engine: painted-animation (p5.js + p5.brush watercolour and ink), 1920×1080, rendered at 12 fps. No text anywhere: no captions, no readable writing on papers, banners or signs (paper shows only ink squiggle lines), no letters on screen.

## Tone and look
Warm, proud, quietly emotional, like a fine illustrated history picture-book for children. Layered backgrounds with depth (far / mid / near), textured foliage, lamp and morning light, secondary motion everywhere (lamp flames, curtains, smoke, grass, fireflies, cloth, the flag). Characters flat 2D, wash plus ink outline, simple faces (dot eyes), on model in every shot.

## Real historical figures: depict respectfully and without a likeness
Sukarno, Hatta, Fatmawati and other real people are never drawn as recognisable portraits. Show them from behind, at a distance, as small figures, in silhouette, or only their hands. Everyone else (youths, villagers, the crowd) are generic, invented characters. No fabricated words.

## Period details (1945 Java)
Men: white or cream shirts, many wearing a black peci, trousers or sarung. Women: kebaya with batik kain, hair in a bun. Village: rice fields, coconut palms, bamboo, tiled-roof houses, an old car (1940s sedan). The proclamation house: a white colonial-era house with a front porch and simple columns; a bamboo flagpole in the yard; a microphone on a stand.

## Motif
The red-and-white cloth. It appears in every shot and grows: a folded red-white scrap hidden in a youth's hand (A), glimpsed in the car (B), on the table by the lamp (C), sewn into the flag (D), folded over an arm before the reading (E), raised and flying (F). The film starts in a dark room and ends in an open bright sky.

## Shots (fixed times; video total 40 s)
| shot | time | what happens (the reads) | seam IN → OUT |
|---|---|---|---|
| A Malam penantian (15 Aug 1945) | 0–6 | A dim room at night, oil lamp, a radio on a table. 0.6–2.0 young men lean toward the radio; 2.0–3.2 the radio's sound rings pulse out (news that Japan has surrendered); 3.2–4.6 they rise, look at each other, one clenches a fist; 4.6–6.0 he opens his other hand to show a folded red-white cloth, push in on it. | iris opens from black on the radio → brushWipe ['#1F2550', '#7A2F3A'] |
| B Rengasdengklok (dawn 16 Aug) | 6–12 | An old car drives along a road through rice fields before dawn, fireflies, palms; it stops at a village house; small figures seen from behind walk to the house with the youths; the sky starts to lighten. | brushWipe in (second half, same colours) → brushWipe ['#3E5A3A', '#C9A35A'] |
| C Malam perumusan (night 16–17 Aug) | 12–18 | Lamp-lit table: hands draft with a pen (ink squiggles, one line crossed out), the paper slides to another pair of hands at a typewriter; keys strike, the carriage moves, the typed sheet comes out (squiggle lines only); a wall clock's hands sweep toward early morning; the red-white cloth lies folded by the lamp. Close shots, hands big. | brushWipe in → crossfade to warm paper over the last 0.5 s (`flash(seg(lt, dur - .5, dur), PAL.cream)`) |
| D Bendera dijahit | 18–24 | Close-up: a woman's hands (kebaya sleeve) sew a red strip and a white strip together with needle and thread; the seam runs across; she lifts the finished flag, it unfolds and catches the morning light from a window. | fade in from cream (`flash(1 - seg(lt, 0, .5), PAL.cream)`) → brushWipe ['#B8322E', '#F3EBDC'] |
| E Proklamasi (17 Aug 1945, 10:00) | 24–32 | Morning at the white house with the porch; a crowd gathers in the yard; a figure in white with a peci, seen from behind and at a distance, steps to the microphone with a paper and reads (paper and voice rings, no words); the crowd goes still, a few heads bow; a young woman holds the folded flag over her arm. Slow push toward the porch. | brushWipe in (second half, same colours) → cut on action into F as hands take the flag |
| F Merah Putih berkibar | 32–40 | Two young men tie the flag to the bamboo pole's rope and pull; the crowd raises right hands in salute (respectful, no exaggeration); the flag climbs (tilt up with it), reaches the top and unfurls in the wind against a bright sky with clouds and birds; hold on the waving flag; iris closes on the flag, fully black by 39.9. | → iris out on the flag |

## Code and files (you own these two only)
- `src/kit.js`: palette, cast (youth variations, villagers, a woman in kebaya, the figure in white seen from behind, crowd helper that draws many small people cheaply), props and set pieces (oil lamp, radio, table, typewriter, pen and paper, wall clock, old car, rice fields, palms, bamboo, village house, white colonial house with porch, microphone, bamboo flagpole with rope, the flag with cloth wave as a function of t, clouds, birds). One global object `window.KIT`, nothing else global.
- `src/scenes/merdeka.js`: all six shots in one IIFE ending with `shots([[0, A], [6, B], [12, C], [18, D], [24, E], [32, F]])`.
- You may read `KIT_JESUS_REFERENCE.md` to see how a previous kit in this engine was organised (API ideas only).

## Rules
- Read `ANIMATION_GUIDE.md` first (rules, principles, Painting, Time and motion, Engine). Skim `src/core.js` and `src/timeline.js` for helper signatures.
- Pure functions of t, `hash(i)` for stable randomness, `boilSeed(key)` before every separate element, no globals named after p5's.
- Performance on this machine (software GL, no GPU): aim for ≤ ~6 s per frame in the render log; at most one or two big watercolour `fill`s per shot (each costs ~1.2 s); prefer `wash`; the crowd must be cheap (simple shapes, few outlines).
- Look budget: at most 8 looks for the whole film. Use them on contact sheets (`node render.mjs --sheet=<times> --cols=4 --w=480 --out=out/check/m_N.jpg --soft-gl`) covering several shots at once; open them with the Read tool. Do not spend looks on single frames.
- Work shot by shot in order, A to F; keep each look covering at least 6 frames.
- When done, remove TODO from both files and write `notes/NOTES.md` (under 120 words: what you made, looks used, known issues, measured ms/frame).
