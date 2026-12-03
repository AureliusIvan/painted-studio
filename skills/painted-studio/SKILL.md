---
name: painted-studio
description: This skill should be used when the user asks to make a short hand-painted animated film, explainer or motion piece in a watercolour / picture-book / painterly style (with or without outlines), e.g. "bikin animasi gaya lukisan", "buat video animasi cat air tentang...", "painted animation of...", or wants to remake, fix, add sound to or QA such a film. Runs the AI Training Indonesia pipeline: brief, one Fable animator agent, motion strips, Haiku QA, synthesised score, render.
---

# painted-studio: the AI Training Indonesia way to make a painted film

Build short films (30–60 s) on the `painted-animation` engine (p5.js + p5.brush watercolour and ink, every frame a pure function of time). This plugin adds the house standards on top of it:

| Part | Where | Use |
|---|---|---|
| No-outline light style | skill `painted-light-style` (`assets/style.js`) | outline-free, light-shaped look (switchable back to outlines) |
| Standard hands | skill `painted-hands` (`assets/hands.js`) | 16 poses, exact grip points, skin tones, sleeves |
| Portable characters | skill `painted-figure` (`assets/figure.js`) | views/turning, walk cycle, expressions, costume presets (biblical, 1945 Java, modern) |
| Animator | agent `painted-animator` | one Fable agent builds the whole film |
| QA reviewer | agent `painted-qa` | cheap Haiku checklist review of contact sheets and strips |
| Score | `scripts/score.py` | original shot-aware music, no samples |

Measured on 40–44 s films at 1920×1080, 12 fps: one Fable agent ≈ 220–300k subagent tokens and 30–35 min versus ≈ 950k for 7 parallel agents at the same quality; Haiku QA ≈ 70k tokens in under a minute; render 3.5–6 s/frame in software GL (30–50 min per film), minutes on a machine with a GPU.

## 0. Prerequisites
- The engine: install the `painted-animation` plugin (`/plugin marketplace add tuzhechen2005/opus-video-skills` then `/plugin install painted-animation@opus-video-skills`) and scaffold a project with its `new_project.sh` (if `rsync` is missing, copy the template with `cp -a template/. <dir>`). Needs Node, Chrome and ffmpeg. Without a GPU add `--soft-gl` to every render command.
- For sound: the `claude-animation` plugin's `scripts/sound.mjs` (`claude plugin marketplace add buildwithhanif/claude-animation-skill`, then install `claude-animation`).
- Copy the add-on modules into the project's `src/` and load them in `studio.html` in this order, after `src/core.js` and `src/timeline.js`: `style.js`, then the project kit (if any), `hands.js`, `figure.js`, then the scene files.

## 1. Write the brief yourself (orchestrator), then start
Write `BRIEF.md` in the project. Model it on `references/brief-example-merdeka.md` (historical, real people) or `references/brief-example-crucifixion.md` (religious, sensitive):
- Title, length, a shot table with fixed start times; for each shot the event and its "reads" (what the viewer must see, with timings) and the seam (iris, brushWipe colours, dissolve, fade, cut on action).
- Tone, colour arc, one motif that recurs in every shot.
- Characters (FIGURE presets or kit cast, colours), period details, the light preset per shot.
- Always: no text in the picture; pure functions of t; `boilSeed` per element; ≤ ~6 s/frame in software GL; at most one or two big watercolour `fill`s per shot; nobody smiles unless the beat calls for it.
- Content rules where relevant:
  - Real historical people: never a recognisable likeness (from behind, far away, silhouette or hands only); no invented quotes.
  - Religious or violent events: reverent and non-graphic; no blood, wounds, nails or hammering; tell suffering with light, weather, posture and the people around.
  - National flags exact (e.g. Merah Putih red over white), fold shading only.
- A look budget (8 for a new film, 12 if the kit is extended) and "read each file once, targeted edits".
Ask the user only when the format or the depiction of a sensitive subject is genuinely unclear; otherwise start and state the reading taken.

## 2. One animator agent builds it
Spawn the `painted-animator` agent (Fable) in the background with the project path. It reads the brief, builds kit additions, then shots in order, checks motion with strips, writes `notes/NOTES.md`, and does not render the full film. Split work across several agents only for films longer than ~2 minutes (one per chapter, after the kit and one reference shot exist): parallel agents re-read the same docs, compete for CPU and produce clashing seams.

## 3. QA with Haiku; fixes by the same animator
1. Render the QA set into `out/qa/`: a full-film contact sheet (~30 moments covering every shot and seam), a key-moments sheet, and every-frame strips of walks, turns and hand beats:
   `node render.mjs --sheet=<t,...> --cols=6 --w=320 --out=out/qa/full_sheet.jpg` · `node render.mjs --strip=a:b --cols=6 --w=320 --out=out/qa/strip_x.jpg`
2. Write `QA_CHECKLIST.md` from the brief (pattern: `references/qa-checklist-example.md`): content rules, characters on model, each shot's reads, no merging silhouettes, no detached limbs or floating props, feet step not slide, intentional transitions, smooth skies.
3. Spawn the `painted-qa` agent (Haiku) on the checklist and images. Send its "Top 3 fixes" to the same animator agent with SendMessage (it keeps its context, so it is cheap), look budget 3. Verify the fixes on one small sheet yourself.

## 4. Render
```
rm -rf out/frames
node render.mjs --frames --workers=2 --fps=12 [--soft-gl] && node render.mjs --encode --fps=12 --out=out/film.mp4
ffmpeg -i out/film.mp4 -vf "scale=1280:-2,fps=24" -c:v libx264 -preset veryfast -crf 24 -pix_fmt yuv420p -an -movflags +faststart film_web.mp4
```
Run it in the background and poll the log. To redo only some shots, delete their frames (`out/frames/fNNNNN.jpg`, N = t × 12) and run `--frames` again; it resumes.

## 5. Score and sound
1. Write `score.json` from the shot table (format in the header of `scripts/score.py`; example `references/score-example.json`): chord sections that follow the emotional arc, quiet sections for solemn beats, a swell for the climax, `gamelan` strikes for Indonesian subjects, `strings` for melody, `wind` and `swell` breakpoints. Then `python3 scripts/score.py score.json bed.wav`.
2. Write `cues.json` for SFX at event times, about 0.03 s before each visual (example `references/cues-example.json`; effects: step, thump, crack, scratch, whoosh, riser, chime, sparkle, splash, drip, click, tick, chirp, burner, buzz, fall; per cue `vol`, `dur`, `pitch`).
3. Mix: `node <claude-animation>/scripts/sound.mjs cues.json film_web.mp4 film_audio.mp4 --bed bed.wav --bed-vol .8`.
4. Check loudness per second (ffmpeg to mono raw + numpy RMS): quiet beats ≈ -26 dB, climaxes ≈ -12 to -16 dB; lower `wind` if a dark section is louder than intended.

## 6. Deliver
Send the final MP4 with audio, one line per shot, token and render costs, and known issues. Keep earlier versions and name files clearly (`name_v2_audio.mp4`).
