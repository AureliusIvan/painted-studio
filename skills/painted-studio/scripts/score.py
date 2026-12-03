"""score.py — an original, shot-aware film score synthesised in code (no samples, nothing to license).

python3 score.py spec.json out.wav

spec = {
  "dur": 40,
  "sections": [ {"t0": 0, "t1": 6, "chord": [45, 52, 57, 60, 64], "level": .5, "bright": .3}, ... ],
      # slow detuned pads; consecutive sections crossfade over "xf" seconds (default 1.2); level 0..1; bright 0..1
  "drone": [[t0, t1, midi, level], ...],             # low sustained note
  "bells": [[t, midi, vol], ...],                     # soft sine bells (harmonic)
  "gamelan": [[t, midi, vol], ...],                   # metallophone with inharmonic partials (saron/bonang-like)
  "strings": [[t0, t1, midi, vol], ...],              # a bowed melody note with vibrato
  "wind": [[t, level], ...],                          # breakpoints for filtered wind noise
  "swell": [[t, gain], ...],                          # master gain breakpoints (default 1)
  "end": 39.0                                         # fade out from here to dur
}
"""
import sys, json, wave
import numpy as np

SR = 44100
spec = json.load(open(sys.argv[1])); out = sys.argv[2]
DUR = float(spec['dur']); N = int(SR * DUR); t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
rng = np.random.default_rng(7)

def curve(points, default):
    if not points: return np.full(N, default)
    p = sorted(points); xs = [a for a, _ in p]; ys = [b for _, b in p]
    return np.interp(t, xs, ys)

def add(sig, s0, pan=0.0):
    s0 = int(s0); n = min(len(sig), N - s0)
    if n <= 0: return
    L[s0:s0 + n] += sig[:n] * (1 - pan) * .5 * 2 ** .5
    R[s0:s0 + n] += sig[:n] * (1 + pan) * .5 * 2 ** .5

# ---- pads
secs = spec.get('sections', [])
for k, s in enumerate(secs):
    xf = s.get('xf', 1.2); a = max(0, s['t0'] - xf / 2); b = min(DUR, s['t1'] + xf / 2)
    n = int((b - a) * SR); tt = np.arange(n) / SR
    env = np.minimum(1, tt / xf) * np.minimum(1, (b - a - tt) / xf)
    lvl = s.get('level', .5); br = s.get('bright', .3)
    for j, m in enumerate(s['chord']):
        f = hz(m); v = np.zeros(n)
        for d in (1.0, 1.0035, .9967):
            ph = 2 * np.pi * f * d * tt + j * 1.3 + d * 5
            v += np.sin(ph) + br * .45 * np.sin(2 * ph) + br * .2 * np.sin(3 * ph)
        v *= env * lvl * (.07 if j == 0 else .045) * (1 + .08 * np.sin(2 * np.pi * (.13 + .05 * j) * tt))
        add(v, a * SR, (j - (len(s['chord']) - 1) / 2) * .22)

# ---- drone
for t0, t1, m, lvl in spec.get('drone', []):
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR; f = hz(m)
    env = np.minimum(1, tt / 2) * np.minimum(1, (t1 - t0 - tt) / 2)
    v = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 2.003 * tt) + .25 * np.sin(2 * np.pi * f * 3 * tt)) * env * lvl * .09
    add(v, t0 * SR)

# ---- bells and gamelan
def strike(tm, m, vol, partials, decay, length=3.0, pan=0.0):
    n = int(length * SR); tt = np.arange(n) / SR; f = hz(m); v = np.zeros(n)
    for ratio, amp, dk in partials: v += amp * np.sin(2 * np.pi * f * ratio * tt) * np.exp(-tt * decay * dk)
    v *= np.minimum(1, tt / .004) * vol
    add(v, tm * SR, pan)
for i, (tm, m, vol) in enumerate(spec.get('bells', [])):
    strike(tm, m, vol * .12, [(1, 1, 1), (2, .3, 1.6), (3.01, .12, 2.4)], 1.6, 3.2, ((i * 37) % 9 - 4) / 10)
for i, (tm, m, vol) in enumerate(spec.get('gamelan', [])):
    strike(tm, m, vol * .11, [(1, 1, 1), (2.76, .45, 1.8), (5.4, .2, 3), (8.93, .08, 4)], 1.1, 2.6, ((i * 53) % 9 - 4) / 12)

# ---- bowed strings melody
for t0, t1, m, vol in spec.get('strings', []):
    n = int((t1 - t0 + .6) * SR); tt = np.arange(n) / SR; f = hz(m)
    vib = 1 + .004 * np.sin(2 * np.pi * 5.2 * tt) * np.minimum(1, tt / .5)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    env = np.minimum(1, tt / .35) * np.clip((t1 - t0 + .6 - tt) / .6, 0, 1)
    v = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph) + .15 * np.sin(4 * ph)) * env * vol * .05
    add(v, t0 * SR, .1)

# ---- wind
wl = curve(spec.get('wind', []), 0.0)
if wl.max() > 0:
    w = rng.standard_normal(N); lp = np.zeros(N); a1 = .02; acc = 0.0; acc2 = 0.0
    cut = .008 + .012 * (1 + np.sin(t * .7) * np.sin(t * .23)) / 2
    out_ = np.zeros(N)
    for i in range(N):
        acc += cut[i] * (w[i] - acc); acc2 += cut[i] * (acc - acc2); out_[i] = acc2
    v = out_ * 6 * wl
    L += v; R += v * .92

# ---- master: swell, end fade, normalise, soft clip
g = curve(spec.get('swell', []), 1.0)
end = spec.get('end', DUR - 1.0)
g *= np.clip((DUR - t) / max(.05, DUR - end), 0, 1)
L *= g; R *= g
pk = max(np.abs(L).max(), np.abs(R).max(), 1e-9)
L = np.tanh(L / pk * .9); R = np.tanh(R / pk * .9)
data = (np.stack([L, R], 1) * 32767 * .85).astype('<i2')
with wave.open(out, 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(data.tobytes())
print(out, DUR, 's')
