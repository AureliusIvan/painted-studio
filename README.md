# painted-studio

AI Training Indonesia's studio kit for short hand-painted animated films (watercolour / picture-book look, with or without outlines), built on the `painted-animation` engine (p5.js + p5.brush).

## What's inside

| Component | Purpose |
|---|---|
| Skill `painted-studio` | The full pipeline: write the brief, one Fable animator agent, motion strips, Haiku QA, render, synthesised score and sound, delivery |
| Skill `painted-light-style` | `style.js`: the no-outline look shaped by light (smooth shadow masses, rims, soft cast shadows, sky gradients); switchable back to outlines |
| Skill `painted-hands` | `hands.js`: 16 hand poses, blending, exact grip points, 6 skin tones, 4 sleeve styles |
| Skill `painted-figure` | `figure.js`: characters that turn, walk, kneel and emote, with costume presets for biblical scenes and Java 1945 |
| Agent `painted-animator` | Fable: builds or fixes a whole film from the brief |
| Agent `painted-qa` | Haiku: cheap checklist review of contact sheets and strips |
| `skills/painted-studio/scripts/score.py` | Original shot-aware film score in code (pads, drones, strings, bells, gamelan, wind) |
| `skills/painted-studio/references/` | Example briefs (Proklamasi 1945, the crucifixion), a QA checklist, score and SFX cue examples |

## Requirements
- The `painted-animation` engine (tuzhechen2005/opus-video-skills) with Node.js, Chrome and ffmpeg; `--soft-gl` on machines without a GPU.
- For sound mixing: `claude-animation` (buildwithhanif/claude-animation-skill) `scripts/sound.mjs`; Python 3 with numpy for `score.py`.
- The `painted-animator` agent uses the Fable model; switch its `model` to `opus` or `inherit` if Fable is not available on the account.

## Typical cost (40 s film, 1920×1080, 12 fps)
One Fable agent ≈ 220–300k tokens and ~30 min; Haiku QA ≈ 70k tokens; render 30–50 min in software GL, minutes with a GPU.

## Content rules built in
No text in the picture; real historical people never drawn as a likeness; religious and violent events reverent and non-graphic; national flags in exact colours.
