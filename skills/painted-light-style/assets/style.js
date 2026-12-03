// style.js: the optional no-outline, light-shaped painterly style. Load after timeline.js, before kit.js and hands.js.
// STYLE.outline = true  -> everything renders exactly as before (ink outlines, every helper below is a no-op).
// STYLE.outline = false -> paint() and inkLine() are restyled: no ink outline; each outlined shape instead gets a soft
//   cast/contact shadow behind it, a cooler shadow side, and a thin rim of light on the side facing the key light.
//   Ink-coloured lines and dots (eyes, writing, clock hands) become a dark tone of the colour they sit on.
// Per shot: STYLE.set('lamp' | 'day' | 'morning', { pos: [x, y] or dir: [dx, dy], ... }).   pos = point light (world px),
//   dir = unit vector pointing TOWARD the light. Extra paint options (ignored by the outlined style):
//   flat: 1 (no shading, e.g. a window pane), form: 1 | 2 | 3 (shade a shape that never had an outline; 2 = lite,
//   3 = a finger: only a soft dark sliver on its far side),
//   shade: false (flat thing: cast shadow only), split / shadeK (how deep / how strong the shadow side is),
//   Shadow masses, rims, cast shadows and sky gradients are drawn straight into p5.brush's 2D wash mask (fine steps, clip,
//   gradient), so they are smooth at full resolution: see HOOK below.
//   cast: false (no cast shadow), castOnly: 1 (only the shadow of this silhouette), rim: false, local: colour for details.
window.STYLE = (() => {
  const PRESETS = {
    // warm oil lamp at night: deep warm-violet shadows, amber rim
    lamp: { pos: null, dir: [0, -1], shade: '#40264E', shadeK: .46, rim: '#FFB347', rimK: .62, rimW: 1.15, cast: '#2A1B30', castOp: 72, castD: 1, split: .6 },
    // open daylight: cool blue-violet shadows, pale warm rim
    day: { pos: null, dir: [.62, -.78], shade: '#4F5FBE', shadeK: .4, rim: '#FFD98A', rimK: .62, rimW: 1.25, cast: '#3A4272', castOp: 62, castD: 1, split: .6 },
    // before sunrise: deep blue-violet shadows, a faint warm rim from the glowing horizon
    dawn: { pos: null, dir: [.8, -.6], shade: '#1E2460', shadeK: .34, rim: '#FFB98A', rimK: .4, rimW: 1.2, cast: '#141A44', castOp: 60, castD: 1, split: .6 },
    // morning light through a window
    morning: { pos: null, dir: [-.8, -.6], shade: '#6A5CB0', shadeK: .36, rim: '#FFD890', rimK: .62, rimW: 1.25, cast: '#4A4268', castOp: 58, castD: 1.1, split: .58 }
  };
  const ST = { outline: false, light: { ...PRESETS.day }, PRESETS, paints: 0 };
  const LT = () => ST.light;
  ST.set = (name, over = {}) => { ST.light = { ...PRESETS[name] || PRESETS.day, ...over }; const d = ST.light.dir, l = Math.hypot(d[0], d[1]) || 1; ST.light.dir = [d[0] / l, d[1] / l]; };
  ST.nocast = (on, fn) => { if (!on) return fn(); const op = ST.light.castOp; ST.light.castOp = 0; try { return fn(); } finally { ST.light.castOp = op; } };

  // ---- colour
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const luma = c => .299 * c[0] + .587 * c[1] + .114 * c[2];
  const isHex = c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const isInk = c => { if (!isHex(c)) return false; const q = rgb(c); return luma(q) < 60 && Math.max(...q) - Math.min(...q) < 46; };
  // a dark tone of a local colour (never black); on an already dark ground, a paler tone so the mark still reads
  function darkTone(local, k = 1) {
    if (!isHex(local)) local = '#8A6A5A';
    const c = rgb(local), l = luma(c) || 1;
    if (l < 62) return mixCol(local, '#CDB9C6', .42);
    const tl = clamp(l * .34, 40, 68) / k, s = tl / l;
    return mixCol(hex(c.map(v => v * s)), '#3A1E3C', .28);
  }
  ST.dark = darkTone;

  // ---- what was painted where (so a detail knows its local colour); cleared every frame
  let REG = [], regT = null;
  const fresh = () => { if (regT !== T) { regT = T; REG = []; } };
  const bbox = pts => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
  const reg = (b, col) => { if (isHex(col)) { REG.push([b.x0, b.y0, b.x1, b.y1, col]); if (REG.length > 400) REG.shift(); } };
  const localAt = (x, y) => { for (let i = REG.length - 1; i >= 0; i--) { const r = REG[i]; if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return r[4]; } return null; };

  // ---- geometry
  const toLight = b => { const L = LT(); if (!L.pos) return L.dir; const dx = L.pos[0] - b.cx, dy = L.pos[1] - b.cy, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  function densify(pts, maxLen) {
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], k = Math.min(8, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / maxLen)); for (let j = 0; j < k; j++) { const q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]; if (!j) q.o = 1; out.push(q); } }
    return out;
  }
  function normals(pts) {
    const n = pts.length; let A = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
    const s = A >= 0 ? 1 : -1, N = [];
    for (let i = 0; i < n; i++) { const w = n > 24 ? 2 : 1, a = pts[(i + n - w) % n], b = pts[(i + w) % n], tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1; N.push([s * ty / d, -s * tx / d]); }
    return N;
  }
  // how far a ray from p along d travels inside the polygon before it leaves
  function depth(pts, p, d) {
    let best = Infinity; const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-9) continue;
      const wx = a[0] - p[0], wy = a[1] - p[1], t = (wx * ey - wy * ex) / den, u = (wx * d[1] - wy * d[0]) / den;
      if (t > .5 && u >= -.001 && u <= 1.001 && t < best) best = t;
    }
    return best === Infinity ? 0 : best;
  }
  const ringSmooth = (a, passes) => { const n = a.length; for (let q = 0; q < passes; q++) a = a.map((v, i) => (a[(i + n - 1) % n] + 2 * v + a[(i + 1) % n]) / 4); return a; };
  // the shadow side: the lit edge pushed away from the light, part of the way through the form. Worked out on a finely
  // divided outline and smoothed, so the terminator is one curved line whatever the shape's own vertex count.
  // Returns split => polygon.
  function shadeMaker(pts, L) {
    const D = densify(pts, Math.max(4, bbox(pts).w / 26, bbox(pts).h / 26)), N = normals(D), back = [-L[0], -L[1]];
    const lit = ringSmooth(D.map((p, i) => N[i][0] * L[0] + N[i][1] * L[1]), 2);
    const T = ringSmooth(D.map((p, i) => { const k = sm(-.2, .7, lit[i]); return k < .01 ? 0 : depth(D, p, back) * k; }), Math.max(3, Math.round(D.length / 14)));
    const kk = lit.map(v => sm(-.2, .7, v));
    return (split, pad) => D.map((p, i) => { const q = pad * (1 - kk[i]); return [p[0] + back[0] * T[i] * split + N[i][0] * q, p[1] + back[1] * T[i] * split + N[i][1] * q]; });
  }
  // ---- the restyled paint
  const _paint = paint, _inkLine = inkLine;
  const P = (pts, o) => { ST.paints++; _paint(pts, o); };
  // p5.brush draws every wash into a 2D-canvas mask (red = amount of pigment). A hook, set for exactly one wash, gets
  // that context just before the fill (c, scale, the form's flattened vertices in local coords) and may clip,
  // set a gradient or draw the mask itself (return false). Only ever installed by the no-outline style.
  let HOOK = null, VERTS = null, patched = false;
  function patch() {
    patched = true;
    for (const C of [window.OffscreenCanvasRenderingContext2D, window.CanvasRenderingContext2D]) {
      if (!C) continue; const f = C.prototype.fill;
      C.prototype.fill = function (...a) { if (!HOOK) return f.apply(this, a); const h = HOOK, m = this.getTransform(); HOOK = null; if (h(this, Math.hypot(m.a, m.b), VERTS) === false) this.beginPath(); return f.call(this); };
    }
    const B = brush.Polygon.prototype, w = B.wash;
    B.wash = function (...a) {
      if (!HOOK) return w.apply(this, a);
      const v = VERTS = this.vertices, pad = HOOK.pad; if (!pad) return w.apply(this, a);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of v) { if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; }
      this.vertices = [{ x: x0 - pad, y: y0 - pad }, { x: x1 + pad, y: y0 - pad }, { x: x1 + pad, y: y1 + pad }, { x: x0 - pad, y: y1 + pad }];   // so the dirty rect covers the soft edge
      try { return w.apply(this, a); } finally { this.vertices = v; }
    };
  }
  const PH = (pts, o, h) => { if (!patched) patch(); HOOK = h; try { P(pts, o); } finally { HOOK = null; } };
  const trace = (c, V, dx = 0, dy = 0, k = 1) => { c.beginPath(); c.moveTo(V[0].x * k + dx, V[0].y * k + dy); for (let i = 1; i < V.length; i++) c.lineTo(V[i].x * k + dx, V[i].y * k + dy); c.closePath(); };
  const fillA = (c, a) => { c.fillStyle = `rgba(255,0,0,${clamp(a).toFixed(4)})`; c.fill(); };
  // the whole silhouette with a soft edge (cast and contact shadows): n faint copies, slid from -(dx, dy) to +(dx, dy)
  // and growing by -grow..+grow about the centre; A = opacity where they all overlap
  const softHook = (A, n, dx, dy, grow, pad) => { const a = 1 - Math.pow(1 - clamp(A, 0, .98), 1 / n), h = (c, s, V) => { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; trace(c, V, dx * u, dy * u, 1 + grow * u); fillA(c, a); } return false; }; h.pad = pad; return h; };
  // the shadow mass with a smooth terminator: n fine nested steps of ONE tone in ONE wash, clipped to the form
  const massHook = (mk, b, s0, r, n, pad, A) => c => {
    c.clip(); let done = 0;
    for (let k = 1; k <= n; k++) { const x = k / n, C = A * x * x * (3 - 2 * x); trace(c, mk(clamp(s0 - r + 2 * r * (k - .5) / n, .05, .97), pad).map(p => ({ x: p[0] - b.cx, y: p[1] - b.cy }))); fillA(c, (C - done) / (1 - done + 1e-6)); done = C; }
    return false;
  };
  // the form minus a smoothed copy of itself slid w away from L: one continuous band on the edge that faces L, thickest
  // where the edge faces L squarely, nothing where it turns away, always inside the form whatever its bends
  const bandHook = (L, w) => (c, s, V) => {
    if (!V || V.length < 3) return false;
    let S = V; if (V.length > 10) { const n = V.length; S = V.map((v, i) => { const a = V[(i + n - 1) % n], d = V[(i + 1) % n]; return { x: (a.x + 2 * v.x + d.x) / 4, y: (a.y + 2 * v.y + d.y) / 4 }; }); }
    c.clip(); c.fill(); c.globalCompositeOperation = 'destination-out';
    trace(c, V, -L[0] * w * .7, -L[1] * w * .7); fillA(c, 1);
    [[1.3, .25], [1.1, .3333], [.9, .5], [.7, 1]].forEach(([q, a]) => { trace(c, S, -L[0] * w * q, -L[1] * w * q); fillA(c, a); });   // soft inner edge
    return false;
  };
  const gradHook = (ya, yb, stops) => c => { const g = c.createLinearGradient(0, ya, 0, yb); for (const [k, a] of stops) g.addColorStop(clamp(k), `rgba(255,0,0,${clamp(a).toFixed(4)})`); c.fillStyle = g; };
  function castShadow(pts, b, L, size, o, layers) {
    const lt = LT(); if (lt.castOp <= 0 || o.cast === false) return;
    const one = layers === 1, d = clamp(size * .1, 2.5, 15) * lt.castD, k = one ? .68 : .78, ox = -L[0] * d * k, oy = -L[1] * d * k + d * .25 * k;
    const sp = d * (one ? .3 : .5), R = Math.max(b.w, b.h) / 2, grow = Math.min(.12, sp / R);
    PH(pts.map(p => [p[0] + ox, p[1] + oy]), { wash: lt.cast, ink: null, curv: o.curv }, softHook(lt.castOp * (one ? 1.1 : 1.35) / 255, one ? 4 : 8, -L[0] * sp, -L[1] * sp, grow, sp + grow * R + 2));
  }
  function styled(pts, o) {
    fresh();
    const b = bbox(pts), size = Math.min(b.w, b.h), col = o.wash || o.fill, lt = LT();
    if (!col) {
      if (o.castOnly) { if (size >= 7) castShadow(pts, b, toLight(b), size, o, 1); return; }
      if (o.ink === null) return _paint(pts, o);
      return P(pts, { ...o, ink: isInk(o.ink || PAL.ink) ? darkTone(o.local || localAt(b.cx, b.cy)) : o.ink, sw: (o.sw ?? 1) * .85 });   // a drawn ring or loop: a detail
    }
    const obj = (o.ink !== null || o.form) && !o.flat, op = o.washOp ?? 255;
    if (!obj) {
      const c2 = o.ink === null && !o.fill && !o.flat && isInk(col) && size < 60 ? darkTone(o.local || localAt(b.cx, b.cy)) : null;   // eyes and other ink dots
      P(pts, c2 ? { ...o, wash: c2, ink: null } : { ...o, ink: null }); if (op > 200 && !c2 && o.wash) reg(b, col); return;
    }
    if (op < 130) {   // glass and other see-through things: keep them clear, give them a soft edge of their own colour and a glint
      P(pts, { ...o, ink: null }); P(pts, { ink: mixCol(isHex(col) ? col : '#FFF0C8', localAt(b.cx, b.cy) || '#6A5060', .3), sw: (o.sw ?? 1) * .5, curv: o.curv, br: 'inkfine' }); return;
    }
    const lite = o.form === 2 || size < 22, L = toLight(b), edge = o.form === 3;
    if (size >= 7 && !(edge && o.ink === null)) castShadow(pts, b, L, size, o, lite || edge ? 1 : 2);
    P(pts, { ...o, ink: null }); reg(b, col);
    if (size < 8 || !isHex(col) || o.shade === false) return;
    const K = lt.shadeK * (o.shadeK ?? 1), rc = o.curv || 0, base = { ink: null, curv: rc };
    if (edge) {   // a finger: a soft darker sliver along the side away from the light keeps it apart from its neighbour
      const w = clamp(size * .22, 2, 10), rw = clamp(size * .05, 1.2, 3) * lt.rimW;
      PH(pts, { ...base, wash: mixCol(col, lt.shade, K * .8) }, bandHook([-L[0], -L[1]], w));
      PH(pts, { ...base, wash: mixCol(col, lt.rim, lt.rimK * .7) }, bandHook(L, rw));
      return;
    }
    // one shadow mass with a smooth terminator: a single wash of the shadow tone (mixed from the local colour, so it
    // stays clean on white), its edge feathered in fine steps inside the brush mask and clipped to the form
    PH(pts, { ...base, wash: mixCol(col, lt.shade, K) }, massHook(shadeMaker(pts, L), b, o.split ?? lt.split, lite ? .06 : .13, lite ? 4 : 16, 1.5 + (rc ? size * .15 : 0), op / 255));
    if (!lite && o.rim !== false) PH(pts, { ...base, wash: mixCol(col, lt.rim, lt.rimK), washOp: op }, bandHook(L, clamp(size * .06, 1.8, 6) * lt.rimW * 1.15));
  }
  paint = function (pts, o = {}) { if (ST.outline) return _paint(pts, o); if (pts.length) styled(pts, o); };
  inkLine = function (pts, sw = 1, col = PAL.ink, br = 'ink', curv = .5) {
    if (ST.outline) return _inkLine(pts, sw, col, br, curv);
    fresh();
    if (isInk(col)) { const m = pts[Math.floor(pts.length / 2)]; col = darkTone(ST.local || localAt(m[0], m[1])); sw *= 1.12; }
    _inkLine(pts, sw, col, br, curv);
  };

  // ---- helpers for scenes and the kit (all no-ops in the outlined style)
  // soft contact / ambient-occlusion shadow: two stacked ellipses
  ST.contact = (x, y, rx, ry, op = 1) => { if (ST.outline) return; const lt = LT(); PH(ellPts(x, y, rx * .8, ry * .8, 14), { wash: lt.cast, ink: null }, softHook(lt.castOp * 1.25 * op / 255, 6, 0, 0, .28, Math.max(rx, ry) * .25 + 2)); };
  // smooth vertical gradient of one colour: opacity a0 (at y0) to a1 (at y1). One wash, no bands.
  ST.grad = (x0, y0, x1, y1, col, a0, a1) => { if (ST.outline) return; const h = (y1 - y0) / 2; PH([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { wash: col, washOp: 255, ink: null }, gradHook(-h, h, [[0, a0 / 255], [1, a1 / 255]])); };
  // smooth sky: cols = [top, ..., bottom], laid as K.sky lays its bands (same o { y0, y1, x0, x1, bands }) but as one
  // continuous gradient: each colour is a wash that fades in over the one above it.
  ST.sky = (cols, o = {}) => {
    const { y0 = -300, y1 = H + 300, x0 = -500, x1 = W + 500, bands = 8 } = o, m = cols.length - 1, yb = y1 + 40;
    const Y = k => lerp(y0, y1, (k / Math.max(1, m) * (bands - 1) + .5) / bands);
    const R = (ya, yz) => [[x0, ya], [x1, ya], [x1, yz], [x0, yz]];
    P(R(y0, m ? Y(1) : yb), { wash: cols[0], ink: null });
    for (let i = 1; i <= m; i++) { const ya = Y(i - 1), yz = i < m ? Y(i + 1) : yb, c = (ya + yz) / 2; PH(R(ya, yz), { wash: cols[i], washOp: 255, ink: null }, gradHook(ya - c, Y(i) - c, [[0, 0], [.5, .5], [1, 1]])); }
  };
  // atmospheric haze: a pale veil over what has been painted so far
  ST.haze = (x0, y0, x1, y1, col = '#CFE2EE', op = 60) => { if (!ST.outline) P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { wash: col, washOp: op, ink: null }); };
  // cloth fold: a gentle band (k = 0..1, at most ~8% toward the shadow colour) over a piece of the cloth
  ST.fold = (pts, col, k = 1) => { if (!ST.outline && k > .05) { const light = isHex(col) && luma(rgb(col)) > 190; P(pts, { wash: light ? mixCol(col, '#C9A76A', .09 * clamp(k)) : mixCol(col, LT().shade, .08 * clamp(k)), ink: null }); } };
  // a crease or seam on cloth: a soft tone close to the cloth colour
  ST.seam = (cloth, dark) => ST.outline ? dark : mixCol(cloth, dark, .4);
  // gentle bloom around a bright light
  ST.bloom = (x, y, r, col = '#FFE9B8', a = .5) => { if (!ST.outline) glow(x, y, r, col, a); };
  // run fn with details forced to a local colour
  ST.on = (local, fn) => { const p = ST.local; ST.local = local; try { return fn(); } finally { ST.local = p; } };
  return ST;
})();
