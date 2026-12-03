// figure.js: FIGURE, the portable painted character. The same views / turning, walk cycle, expressions and head as the
// cast of kit.js (the code is the kit's, generalised), but the costume is a description, not a fixed cast: a robe, a shirt
// and trousers, a sarung, a kebaya, a soldier's tunic, a suit, a dress; drapes, head gear, hair, beard, skin, build, age.
// Needs core.js + timeline.js; uses STYLE (outline on / off) and HANDS (painted hands on big figures) when they are loaded.
// It does not need kit.js. API reference: FIGURE.md. Model sheets: LOOPS.figviews, LOOPS.figwalk, LOOPS.figfaces.
// Every call is a pure function of its arguments (pass o.t for motion) and seeds its own boil from o.key.
(() => {
  const F = {}, sin = Math.sin, cos = Math.cos, PI = Math.PI, INK = '#2B2233';
  const dk = (c, k = .25) => mixCol(c, INK, k), lt = (c, k = .3) => mixCol(c, '#FBF3E0', k);
  const NOOUT = () => typeof STYLE !== 'undefined' && !STYLE.outline;   // the no-outline, light-shaped style is active
  const closed = (P, n = 4) => {   // closed smooth curve through the points
    const m = P.length, out = [];
    for (let i = 0; i < m; i++) {
      const p0 = P[(i - 1 + m) % m], p1 = P[i], p2 = P[(i + 1) % m], p3 = P[(i + 2) % m];
      for (let k = 0; k < n; k++) { const v = k / n, v2 = v * v, v3 = v2 * v; out.push([0, 1].map(d => .5 * (2 * p1[d] + (p2[d] - p0[d]) * v + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * v2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * v3))); }
    }
    return out;
  };
  const rotEll = (cx, cy, rx, ry, n, r) => { const c = cos(r), sn = sin(r); return ellPts(0, 0, rx, ry, n).map(p => [cx + p[0] * c - p[1] * sn, cy + p[0] * sn + p[1] * c]); };
  // A limb: widths (px) along P, round at the far end. Shoulder wide, elbow full, wrist narrow — not a box.
  function limb(P, widths) {
    const C = through(P, 4), n = C.length, L = [], Rgt = [];
    const wAt = i => { const t = i / Math.max(1, n - 1) * (widths.length - 1), i0 = Math.min(widths.length - 1, Math.floor(t)), i1 = Math.min(widths.length - 1, i0 + 1); return lerp(widths[i0], widths[i1], t - i0) / 2; };
    let ang = 0;
    for (let i = 0; i < n; i++) {
      const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = wAt(i);
      L.push([C[i][0] - dy / d * w, C[i][1] + dx / d * w]); Rgt.push([C[i][0] + dy / d * w, C[i][1] - dx / d * w]); ang = Math.atan2(dy, dx);
    }
    const e = C[n - 1], wr = wAt(n - 1), cap = [];
    for (let k = 1; k < 5; k++) { const a = ang + PI / 2 - k * PI / 5; cap.push([e[0] + Math.cos(a) * wr, e[1] + Math.sin(a) * wr]); }
    return L.concat(cap, Rgt.reverse());
  }
  const SKIN = F.SKIN = typeof HANDS !== 'undefined' ? HANDS.SKIN : { langsat: '#E8C39A', kuning: '#D9A878', sawo: '#C68B5E', sawoTua: '#A9704A', coklat: '#8A5636', gelap: '#62402E' };

  // ---------- views, expressions, gait ----------
  // Headings are in turns: 0 = front, .125 = three-quarter right, .25 = profile right, .5 = back; negative = to the left.
  const VIEWS = F.VIEWS = { front: 0, 'three-quarter': .125, 'three-quarter-right': .125, 'three-quarter-left': -.125, profile: .25, 'profile-right': .25, 'profile-left': -.25,
    'back-three-quarter': .375, 'back-three-quarter-left': -.375, back: .5 };
  const yawOf = o => ((typeof o.view === 'string' ? VIEWS[o.view] || 0 : 0) + (o.turn || 0)) * TAU;
  // a turn where the head leads the body: spread the result into the options. a0, a1 = headings in turns
  F.turnTo = (t, t0, t1, a0, a1, lead = .3) => {
    const d = (t1 - t0) * lead, turn = lerp(a0, a1, ease(seg(t, t0 + d, t1))), hd = lerp(a0, a1, ease(seg(t, t0, t1 - d)));
    return { turn, headTurn: clamp(hd - turn, -.2, .2) };
  };
  const EXPR = F.EXPR = {
    neutral: { browIn: 0, browOut: 0, browY: 0, knit: 0, lid: 0, eye: 1, curve: .012, open: 0, mw: 1, tear: 0 },
    sorrow: { browIn: .12, browOut: -.03, lid: .3, curve: .06, mw: .95 },
    weep: { browIn: .17, browOut: -.05, lid: 1, curve: .08, open: .5, mw: .9, tear: 1 },
    pain: { browIn: -.08, browOut: .04, browY: -.05, knit: 1, lid: .55, curve: .06, open: .3, mw: .85 },
    peace: { browIn: .03, browOut: 0, browY: .02, lid: 1, curve: 0, mw: .8 },
    surprise: { browIn: .13, browOut: .13, browY: .05, eye: 1.3, open: .85, mw: .7, curve: 0 },
    awe: { browIn: .16, browOut: .07, browY: .02, eye: 1.2, open: .45, mw: .75, curve: .01 },
    resolve: { browIn: -.05, browOut: .03, browY: -.03, knit: .4, lid: .15, curve: .02, mw: 1.15 }
  };
  const expr1 = e => typeof e === 'string' ? { ...EXPR.neutral, ...EXPR[e] } : { ...EXPR.neutral, ...e };
  const exprOf = F.expr = e => {
    if (!e) return expr1('neutral');
    if (!Array.isArray(e)) return expr1(e);
    const a = exprOf(e[0]), b = exprOf(e[1]), k = clamp(e[2] ?? 0), out = {};
    for (const n in a) out[n] = lerp(a[n], b[n], k);
    return out;
  };
  // walk: o.walk = true | { phase (cycles; 1 = two steps) or speed (cycles per second, with o.t), amp 0..1, weight 0..1 }; o.weight is the default weight
  const stepLen = wt => lerp(1.9, 1.2, wt);   // half a step in figure units (h / 10)
  function gait(o) {
    let w = o.walk; if (!w) return null; if (typeof w !== 'object') w = {};
    const amp = clamp(w.amp ?? 1), wt = clamp(w.weight ?? o.weight ?? 0), p = w.phase ?? (o.t || 0) * (w.speed ?? 1), duty = lerp(.5, .62, wt);
    // a foot: [fore-aft 1..-1, lift, heel up 0..1 (end of the stance, start of the swing), toe up 0..1 (reaching for the heel strike)]
    const foot = ph => {
      ph = frac(ph); if (ph < duty) { const g = 1 - 2 * ph / duty; return [g, 0, clamp((-g - .3) / .7), clamp((g - .7) / .3)]; }
      const q = (ph - duty) / (1 - duty); return [-1 + 2 * ease(q), sin(q * PI) * lerp(.42, .2, wt), (1 - q) * (1 - q), clamp((q - .7) / .3)];
    };
    return { amp, wt, SL: stepLen(wt), pos: { R: foot(p), L: foot(p + .5) }, bob: cos(p * 2 * TAU) * (.16 + .08 * wt) * amp + .12 * wt * amp };
  }
  // px one walk cycle carries a figure of height h: drive phase by distance / stride and the feet do not slide
  F.stride = (h, weight = 0) => { const w = clamp(weight); return 2 * stepLen(w) / lerp(.5, .62, w) * h / 10; };
  // walk from x0 to x1 between t0 and t1: returns { x, walk } (spread walk into the options). o { weight, phase }
  F.walkTo = (t, t0, t1, x0, x1, h, o = {}) => {
    const k = seg(t, t0, t1), x = lerp(x0, x1, lerp(k, ease(k), .35));
    return { x, walk: { phase: Math.abs(x - x0) / F.stride(h, o.weight) + (o.phase || 0), amp: clamp((t - t0) / .2) * clamp((t1 - t) / .25), weight: o.weight || 0 } };
  };

  // ---------- costume: a spec becomes the internal description the drawing reads ----------
  const BODY = {
    robe: { kind: 'robe' }, tunicLegs: { kind: 'robe', short: 3.3 }, dress: { kind: 'robe', short: 2.5 },
    shirtTrousers: { kind: 'two', low: 'legs', topLen: -4.3, fit: 1 }, suit: { kind: 'two', low: 'legs', topLen: -3.9, fit: 1.03 },
    shirtSarung: { kind: 'two', low: 'skirt', wf: .8, hem: .5, topLen: -4.4, fit: 1 }, kebaya: { kind: 'two', low: 'skirt', wf: .72, hem: .45, topLen: -4.0, fit: .9 }
  };
  const BUILD = { slim: .9, average: 1, sturdy: 1.14 }, GEARCOL = { peci: '#1E1A22', helmet: '#C29A4A', caping: '#C9A85C', cap: '#4A4E5A' };
  const CACHE = new Map();
  const norm = spec => {
    if (typeof spec === 'string') { const p = PRESETS[spec]; if (!p) throw new Error('FIGURE: no preset "' + spec + '"'); spec = p; }
    let n = CACHE.get(spec); if (n) return n;
    const s = { body: 'robe', drape: 'none', head: 'none', hairStyle: 'short', hair: '#2E2320', skin: SKIN.sawo, build: 'average', age: 'adult', ...spec };
    const b = BODY[s.body] || BODY.robe, top = s.top || '#F1E6D0', two = b.kind === 'two', long = s.drape === 'veil' || s.drape === 'cloak';
    const veiled = s.head === 'veil' || s.head === 'hood' || s.drape === 'veil', dc = s.drapeCol || s.headCol || '#8A3E5A', vc = s.headCol || dc;
    const short = two ? 0 : s.hem ?? b.short ?? 0;
    n = { ...b, id: s.body + top + s.skin, body: s.body, robe: top, bottom: s.bottom || (s.body === 'suit' ? top : '#4A4E5A'), shirt: s.shirt || '#F6EFDF', band: s.band,
      mantle: dc, veilCol: vc, cloakCol: long ? dc : vc, mstyle: s.drape === 'sash' || s.drape === 'shawl' ? s.drape : null, cloak: long ? 'long' : veiled ? 'short' : null, veiled,
      cape: s.drape === 'cape' ? dc : null, short, hemUp: two ? s.hem ?? b.hem ?? 0 : 0, ragged: s.ragged ? 1 : 0, belt: s.belt, armor: s.armor,
      helmet: s.head === 'helmet' ? s.headCol || GEARCOL.helmet : null, crest: s.crest, gear: veiled || s.head === 'helmet' ? null : s.head === 'none' ? null : s.head, gearCol: s.headCol || GEARCOL[s.head] || INK,
      hair: s.hair, hstyle: veiled ? 'veiled' : s.hairStyle, bun: s.bun, beard: s.beard === true ? s.hair : s.beard, beardLen: s.beardLen, skin: s.skin, blush: s.blush,
      sleeveL: s.sleeveL || top, sleeveR: s.sleeveR || top, shortSleeve: s.sleeve === 'short', slw: two ? [1.02, .78] : [1.25, .9],
      shoes: s.shoes === 'none' ? null : s.shoes || (short ? null : two && b.low === 'legs' ? '#3A2A22' : '#5C3D28'),
      wide: BUILD[s.build] || 1, hk: s.age === 'child' ? 1.22 : 1, stoop: s.age === 'elder' ? 1 : 0, faceless: !!s.faceless, o: s.pose };
    CACHE.set(spec, n); return n;
  };
  // a new spec from a preset (or spec) with changes: FIGURE.spec('youth', { top: '#586F8E', head: 'none' })
  F.spec = (base, over = {}) => ({ ...(typeof base === 'string' ? PRESETS[base] : base), ...over });

  // ---------- the head (shared by draw and FIGURE.head) ----------
  // Hm maps head units (origin = middle of the skull, y down, skull about .88 x 1.02) to the world; r = px per unit.
  function drawHelmet(hp, sp, v, S, L) {
    const px = v.px || 0, s = v.s || 0, c = v.c ?? 1, as = Math.abs(s), sg = s < 0 ? -1 : 1, cw = .3 + .7 * Math.abs(c), cut = .5 * clamp(-c / .4);
    if (sp.crest) S(closed([[-1.34, -9.5], [-.88, -10.5], [0, -10.88], [.88, -10.5], [1.34, -9.5], [.82, -10.0], [0, -10.22], [-.82, -10.0]].map(p => hp([p[0] * cw, p[1]])), 3), sp.crest);
    S([[-1.08, -8.62], [-1.04, -9.5], [-.55, -10.06], [.1, -10.16], [.72, -9.96], [1.06, -9.4], [1.1, -8.62], [.82, -9.02 + cut * .8], [.3 + px, -9.16 + cut], [-.3 + px, -9.14 + cut], [-.82, -9.0 + cut * .8]].map(hp), sp.helmet);
    for (const e of [-1, 1]) {
      const gk = (e === sg ? clamp((.62 - as) / .24) : 1) * clamp(1 + c / .3), gy = v2 => -8.9 + (v2 + 8.9) * gk;
      if (gk < .06) continue;
      const dx = e === -sg ? sg * as * .9 : 0;
      S([[e * 1.06 + dx, -8.9], [e * 1.0 + dx, gy(-7.95)], [e * .68 + dx, gy(-7.82)], [e * .76 + dx, gy(-8.7)]].map(hp), sp.helmet, .7);
    }
    L([[-.98, -9.36], [0, -9.62], [1.0, -9.34]].map(hp), dk(sp.helmet, .3), 1.2, .5);
  }
  const PLONG = [[-1.2, -.52], [-.9, -1.3], [0, -1.54], [.9, -1.3], [1.2, -.52], [1.32, .48], [1.3, 1.53], [.65, 1.73], [0, 1.38], [-.65, 1.73], [-1.3, 1.53], [-1.32, .48]];
  function drawHead(Hm, r, sp, q) {
    const { yaw = 0, pitch = 0, S, F: Fl, det, look = [0, 0], X = EXPR.neutral, hs2 = 0 } = q;
    const s = sin(yaw), c = cos(yaw), as = Math.abs(s), ac = Math.abs(c), sg = s < 0 ? -1 : 1, front = c > -.2, fk = clamp(1 + c / .2), Hm0 = Hm, r0 = r;
    const px = s * .42, ny = pitch * .27, hs = sp.hstyle, veiled = sp.veiled, g = sp.gear, gc = sp.gearCol;
    const rxo = .95 * clamp((1 - c) * .55), xo = -s * (.93 - rxo);
    const bun = () => S(ellPts(...Hm([-s * 1.02, .34]), r * .5, r * .44, 12), sp.hair);
    // hair behind the head
    if (sp.bun && c >= 0) bun();
    if (hs === 'long') S(closed(PLONG.map((p, i) => [p[0] * (1 - .12 * as) - s * .3 + (i > 5 && i < 11 && i !== 8 ? hs2 : 0), p[1]]).map(Hm), 3), sp.hair);
    else if (hs === 'short') S(ellPts(-s * .12, -.24, 1.04, 1.14, 16).map(Hm), sp.hair);
    else if (hs === 'bald') S(closed([[-1.0, -.32], [-.98, .38], [-.6, .68], [.6, .68], [.98, .38], [1.0, -.32], [.7, -.02], [-.7, -.02]].map(p => Hm([p[0] - s * .15, p[1]])), 2), sp.hair);
    else if (hs === 'wild') { const P = []; for (let i = 0; i < 18; i++) { const an = i / 18 * TAU, rr = 1 + (i % 2 ? .13 : 0) + .08 * hash(i * 3.3 + 1); P.push([cos(an) * 1.34 * rr - s * .15, .06 + sin(an) * 1.5 * rr]); } S(P.map(Hm), sp.hair); }
    // skull, nose in profile
    S(ellPts(px * .3, ny * .3, .88 + .05 * as, 1.02 - .05 * Math.abs(pitch), 16).map(Hm), sp.skin);
    if (front && as > .15) { const nk = fk * clamp((as - .15) / .2), xe = px * .3 + sg * (.84 + .05 * as); Fl([[xe - sg * .12, -.2 + ny], [xe + sg * .2 * as * nk, .2 + ny], [xe + sg * .03 * nk, .31 + ny], [xe - sg * .14, .4 + ny]].map(Hm), sp.skin); }
    // hair over the brow and round the back of the head
    if (hs && hs !== 'bald' && c > -.6) { const cap = [[-.92, -.04], [-.86, -.62], [-.42, -1.04], [.14, -1.1], [.7, -.82], [.94, -.04], [.72, -.46 + ny * .5], [.28 + px, -.66 + ny], [-.3 + px, -.62 + ny], [-.72, -.4 + ny * .5]].map(Hm); S(r > 20 ? closed(cap, 3) : cap, sp.hair, .8); }
    if (rxo > .12 && hs && hs !== 'bald' && hs !== 'veiled') S(ellPts(xo, -.06, rxo, 1.05, 14).map(Hm), sp.hair);
    if (sp.bun && c < 0) bun();
    if (sp.beard && c > -.3) {
      const bl = sp.beardLen || 1, by = v => .18 + (v - .18) * bl + ny * .6, bx = v => v * (.55 + .45 * ac) + s * .36, p2 = px * .5, bk = clamp(1 + c / .3), bm = p => Hm([s * .45 + (p[0] - s * .45) * bk, .2 + ny + (p[1] - .2 - ny) * bk]);
      S(closed([[bx(-.88), .13 + ny * .3], [bx(-.82), by(.68)], [bx(-.46), by(1.13)], [bx(0) + px * .4, by(1.32)], [bx(.46), by(1.13)], [bx(.82), by(.68)], [bx(.88), .13 + ny * .3],
        [bx(.5) + p2, .4 + ny], [bx(0) + p2, .48 + ny], [bx(-.5) + p2, .4 + ny]].map(bm), 3), sp.beard, .8);
    }
    // the face: eyes, brows, nose, mouth as small painted marks; past profile it shrinks away
    if (det && front && fk > .05) {
      const fa = [px + sg * .45 * as, ny], Hm = p => Hm0([fa[0] + (p[0] - fa[0]) * fk, fa[1] + (p[1] - fa[1]) * fk]), r = r0 * fk;
      const lx = clamp(look[0], -1, 1), ly = clamp(look[1], -1, 1), fx = px + lx * .27 * ac, ey = -.06 + ny + ly * .13;
      const fc = dk(hs === 'veiled' || !sp.hair ? '#4A3020' : sp.hair, .42), lid = Math.max(X.lid, q.lid || 0), sk = dk(sp.skin, .34);
      for (const e of [-1, 1]) {
        const fq = e === sg ? clamp((as - .12) / .16) : 0, kh = fq ? lerp(1, clamp((c - .2) / .25), fq) : 1; if (kh < .05) continue;   // the far eye narrows, then shrinks away
        const k = (1 - .2 * fq) * kh, ex = fx + e * .34 * c * (1 - .15 * fq), kx = k * (.7 + .3 * ac);
        if (lid > .8) Fl(ribbon([[ex - .14 * kx, ey - .01], [ex, ey + .07], [ex + .14 * kx, ey - .01]].map(Hm), r * .05 * kh, r * .03 * kh), fc);
        else {
          Fl(ellPts(...Hm([ex, ey + .05 * lid]), r * .1 * kx, r * .115 * X.eye * (1 - .62 * lid) * kh, 8), fc);
          if (lid > .2 && r > 9) Fl(ribbon([[ex - .15 * kx, ey - .03 + .05 * lid], [ex, ey - .1 + .09 * lid], [ex + .15 * kx, ey - .03 + .05 * lid]].map(Hm), r * .04 * kh, r * .025 * kh), fc);
        }
        if (r > 8) {
          const b0 = ey - .29 - X.browY - .05 * (X.eye - 1) * 4, xi = ex - e * (.2 - .06 * X.knit) * kx, xo2 = ex + e * .24 * kx;
          Fl(ribbon([[xi, b0 - X.browIn], [ex + e * .03, b0 - (X.browIn + X.browOut) * .5 - .035], [xo2, b0 - X.browOut + .05]].map(Hm), r * .055 * kh, r * .028 * kh), fc);
        }
        if (sp.blush && kh > .5) paint(ellPts(ex + e * .15, ey + .4, .2, .13, 8).map(Hm), { wash: '#D9806E', washOp: 80, ink: null });
        if (X.tear > .3 && r > 9 && kh > .5) Fl(ribbon([[ex + e * .04, ey + .14], [ex + e * .08, ey + .32], [ex + e * .06, ey + .5]].map(Hm), r * .03, r * .075), '#E4F0F6');
      }
      const nf = clamp((.6 - as) / .2); if (nf > .05) Fl(ribbon([[fx + .04, ey + .12], [fx + .13, ey + .34], [fx + .02, ey + .38]].map(Hm), r * .035 * nf, r * .025 * nf), sk);
      if (!sp.beard || r > 13) {
        const my = ey + .62, mx = fx + s * .24, mw = .15 * X.mw * (.45 + .55 * ac), mc = sp.beard ? dk(sp.beard, .5) : dk(sp.skin, .5);
        Fl(ribbon([[mx - mw, my + X.curve], [mx, my], [mx + mw, my + X.curve]].map(Hm), r * .035, r * .03), mc);
        if (X.open > .08) Fl(ellPts(...Hm([mx, my + .03 + .04 * X.open]), r * mw * .62, r * .085 * X.open, 8), mc);
      }
    }
    // veil or head cloth
    if (veiled) {
      if (rxo > .12) S(ellPts(xo, -.02, rxo + .08, 1.14, 14).map(Hm), sp.veilCol);
      if (c > -.6) S([[-1.02, -.12], [-.94, -.82], [-.46, -1.28], [.1, -1.36], [.66, -1.14], [1.0, -.57], [1.04, -.02], [.84, -.44], [.42 + px * .7, -.82], [-.1 + px, -.92], [-.56 + px * .7, -.74], [-.84, -.38]].map(Hm), sp.veilCol);
    }
    if (sp.helmet && q.helmet !== false) {
      if (rxo > .12) S(ellPts(xo, -.3, rxo + .1, .86, 12).map(Hm), sp.helmet);   // the helmet's back, over the nape
      drawHelmet(p => Hm([p[0], p[1] + 8.68]), sp, { px: px * .9 + clamp(look[0], -1, 1) * .13 * ac, s, c }, S, q.L || (() => 0));
    }
    // hats (the same from every side, so they turn without a seam)
    const x0 = px * .25 - s * .05;
    if (g === 'peci') { const w = .87 + .1 * as; S([[x0 - w, -.46], [x0 - w * .93, -1.3], [x0 - w * .55, -1.42], [x0 + w * .55, -1.42], [x0 + w * .93, -1.3], [x0 + w, -.46], [x0 + w * .5, -.4 + ny * .3], [x0 - w * .5, -.4 + ny * .3]].map(Hm), gc); }
    else if (g === 'cap') {
      const vk = clamp(1 + c / .3), vx = x0 + s * .8 + px * .3, vr = (.72 * ac + .5 * as) * vk;
      S(closed([[x0 - .93, -.42], [x0 - .9, -1.0], [x0 - .45, -1.28], [x0 + .45, -1.28], [x0 + .9, -1.0], [x0 + .93, -.42], [x0, -.36 + ny * .3]].map(Hm), 3), gc);
      if (vr > .08) S(ellPts(vx, -.36 + ny * .4, vr, .1 + .05 * ac, 10).map(Hm), dk(gc, .3), .8);
    } else if (g === 'caping') {
      S([[x0 - 2.15, -.52], [x0 - .3, -1.86], [x0, -1.96], [x0 + .3, -1.86], [x0 + 2.15, -.52], [x0 + 1.1, -.4], [x0, -.36], [x0 - 1.1, -.4]].map(Hm), gc);
      (q.L || (() => 0))([[x0 - 1.1, -1.2], [x0, -1.1], [x0 + 1.1, -1.2]].map(Hm), dk(gc, .3), .6, .4);
    }
  }

  // drapes lie on the body as on a column: a shape given as seen from the front (or, back = 1, from behind) is carried round with the
  // heading and squeezed against the silhouette edge as it turns away, so nothing flips at profile. null = turned out of sight.
  const bodyR = y => y < -7.45 ? lerp(1.56, .58, clamp((-7.45 - y) / .42)) : y < -6.9 ? lerp(1.56, 1.7, ease((y + 7.45) / .55)) : y < -5.2 ? lerp(1.7, 1.82, (y + 6.9) / 1.7) :   // follows the shoulder line, so a drape hugs it
    y < -2.6 ? lerp(1.82, 2.0, (y + 5.2) / 2.6) : lerp(2.0, 2.2, clamp((y + 2.6) / 2.35));
  const surf = (pts, yaw, back, k = 1) => {
    let d = yaw + (back ? PI : 0), lo = 99, hi = -99; d -= TAU * Math.round(d / TAU);
    if (k > 1) k = lerp(.94, k, clamp((PI - Math.abs(d)) / (PI / 2)));   // a cloak that has almost turned away hugs the body
    const sq = lerp(1, .6, clamp(Math.abs(d) / (PI / 2) - 1));   // past the edge a shape gathers itself, so it leaves (and arrives) quickly instead of as a long sliver
    const out = pts.map(p => { const r = bodyR(p[1]) * k, sn = sin(clamp(Math.asin(clamp(p[0] / r, -1, 1)) * sq + d, -PI / 2, PI / 2)); lo = Math.min(lo, sn); hi = Math.max(hi, sn); return [r * sn, p[1]]; });
    return hi - lo < .13 ? null : out;   // (measured round the body, so a sliver along the edge counts as nothing)
  };

  // the skeleton, in figure units (u = h / 10, y up is negative, feet at 0)
  function rig(x, y, h, sp, o) {
    const u = h / 10, t = o.t || 0, sd = o.seed || 0, idle = o.idle ?? 1, pz = o.pose || 'stand';
    const kn = pz === 'sit' ? 0 : clamp(o.kneel ?? (pz === 'kneel' ? 1 : 0)), wd = o.wide ?? sp.wide;
    const yaw = yawOf(o), sy = sin(yaw), cy = cos(yaw), bw = 1 - .26 * sy * sy, hyaw = yaw + clamp(o.headTurn || 0, -.22, .22) * TAU;
    const G = gait(o), bob = G ? G.bob * (1 - kn) : 0;
    const sh = pz === 'sit' ? 3.6 : lerp(7.5, 5.6, kn), br = idle * .05 * sin(t * 1.9 + sd * 2.1);
    const off = 7.5 - sh - br, f = o.flip ? -1 : 1, lean = (o.lean || 0) + sp.stoop * .05 * sy;
    const mk = w => p => [x + f * (p[0] * w - lean * p[1]) * u, y + (p[1] + bob * clamp(-p[1])) * u];
    const tp = mk(wd * bw), ta = mk(wd);
    const tl = (o.tilt || 0) + sp.stoop * .07 * sy + idle * .015 * sin(t * .9 + sd * 3.3), ct = cos(tl), st = sin(tl), ny = -7.7 + off, hk = sp.hk;
    const hp = p => { const dx = (p[0] + sy * .14) * hk, dy = (p[1] + 7.68) * hk - 7.68 + off - ny; return ta([dx * ct - dy * st, ny + dx * st + dy * ct]); };   // head parts (standing coords; a child's head is bigger)
    const up = p => tp([p[0], Math.min(p[1] + off, 0)]);
    const hxOf = s => clamp(s * cy + sy, -1, 1);
    const arm = side => {
      const s = side === 'R' ? 1 : -1, sw = idle * .03 * sin(t * 1.1 + sd + (s > 0 ? 0 : 1.7)), hx = o['hx' + side] ?? hxOf(s);   // o.hxR / o.hxL: force which way the arm folds (-1..1), e.g. the near arm across the chest at three-quarter
      const free = o['a' + side] === undefined, swing = G && free ? -G.pos[side][0] * .36 * G.amp * (1 - .5 * G.wt) * Math.abs(sy) * (1 - kn) : 0;
      const a = (o['a' + side] ?? (s > 0 ? -1.28 : -1.38) - (G && free ? .2 * Math.abs(sy) : 0)) + sw + swing, b = o['b' + side] ?? (s > 0 ? .3 : .12);
      const S = [s * 1.28 * cy, -7.15 + off], E = [S[0] + hx * 2.05 * cos(a), S[1] - 2.05 * sin(a)], Hd = [E[0] + hx * 1.95 * cos(a + b), E[1] - 1.95 * sin(a + b)];
      return { S, E, H: Hd, hx };
    };
    const wa = G ? G.amp * (1 - kn) : 0, ay = Math.abs(sy), sg = sy < 0 ? -1 : 1;
    // a foot of the walk: where it is, how far the heel has peeled off (ha) and the toe lifted (tu)
    const foot = side => {
      const e = side === 'R' ? 1 : -1, g = G ? G.pos[side] : [0, 0, 0, 0], fx = e * .78 * cy + sy * (.3 + (G ? G.SL * g[0] * wa : 0)) + .12 * cy * cy, fy = -.06 - g[1] * wa + (G ? cy * g[0] * wa * G.SL * .12 : 0);
      const ha = G ? g[2] * wa * ay * (.8 - .3 * G.wt) : 0, tu = G ? g[3] * wa * ay * .4 : 0, hs = sin(ha);
      return { e, g, fx, fy, ha, tu, hs, fp: [fx + sg * .5 * (1 - cos(ha)), fy - .5 * hs - .5 * sin(tu)] };
    };
    const wind = (o.wind || 0) * f, sway = idle * .1 * sin(t * 1.3 + sd * 1.7) + wind * (.5 + .22 * sin(t * 5 + sd));
    return { u, t, sd, pz, off, br, f, tp, ta, hp, up, arm, foot, sway, kn, sy, cy, ay, sg, bw, yaw, hyaw, G, wa, hxOf };
  }
  const poseOf = (R, feet) => {
    const aR = R.arm('R'), aL = R.arm('L'), fR = feet ? feet.R : R.foot('R').fp, fL = feet ? feet.L : R.foot('L').fp;
    return { u: R.u, head: R.hp([0, -8.7]), top: R.hp([0, -10.1]), chest: R.up([0, -6]), handR: R.ta(aR.H), handL: R.ta(aL.H), shoulderR: R.ta(aR.S), shoulderL: R.ta(aL.S),
      elbowR: R.ta(aR.E), elbowL: R.ta(aL.E), footR: R.ta(fR), footL: R.ta(fL) };
  };
  const opts = (sp, o) => sp.o ? { ...sp.o, ...o } : o;
  // where things are for a pose, without drawing: the same object FIGURE.draw returns
  F.pose = (x, y, h, spec, o = {}) => { const sp = norm(spec); return poseOf(rig(x, y, h, sp, opts(sp, o))); };
  // arm angles that put a hand on a world point T: { a, b } for o['a' + side], o['b' + side]. bend -1 = elbow low, +1 = elbow high
  F.reach = (x, y, h, spec, o, side, T, bend = -1) => {
    const sp = norm(spec), R = rig(x, y, h, sp, opts(sp, o)), A = R.arm(side), S = R.ta(A.S), wd = o.wide ?? sp.wide, hx = (A.hx < 0 ? -1 : 1) * Math.max(Math.abs(A.hx), .3);
    const dy = (T[1] - S[1]) / R.u, dx = (R.f * (T[0] - S[0]) / R.u + (o.lean || 0) * dy) / wd, l1 = 2.05, l2 = 1.95;
    const vx = dx / hx, vy = -dy, d = clamp(Math.hypot(vx, vy), .6, l1 + l2 - .03), phi = Math.atan2(vy, vx);
    const a = phi + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    return { a, b: Math.atan2(d * sin(phi) - l1 * sin(a), d * cos(phi) - l1 * cos(a)) - a };
  };

  // FIGURE.draw(x, y, h, spec, o): (x, y) = ground between the feet (pose 'sit': the seat / table line at the waist), h = standing height in px.
  F.draw = (x, y, h, spec, o = {}) => {
    const sp = norm(spec); o = opts(sp, o);
    const R = rig(x, y, h, sp, o), { u, t, sd, pz, br, tp, ta, hp, up, sway, kn, sy, cy, ay, sg, G, wa } = R, standing = pz !== 'sit' && kn < .5;
    const two = sp.kind === 'two', legs = sp.low === 'legs', bare = !two && sp.short > 0, limbs = bare || legs;
    const flat = NOOUT() && (o.lite ?? u < 8.5);   // small figures: flat shapes, no per-shape light (cheap)
    const sil = o.silhouette === true ? INK : o.silhouette || o.sil, kk = o.key || 'fig_' + sp.id, sw = o.sw ?? clamp(u / 30, .3, 1.15), inkC = o.ink || INK;
    const col = c => sil ? sil : o.tint ? mixCol(c, o.tint[0], o.tint[1]) : c;
    const S = (pts, c, w = 1, ink = true) => paint(pts, { wash: col(c), ink: sil || !ink || flat ? null : inkC, sw: sw * w, flat: sil ? 1 : undefined });
    const Fl = (pts, c) => paint(pts, { wash: col(c), ink: null, flat: 1 });
    const L = (pts, c, w = 1, cv = .5) => { if (!sil && u > 7) inkLine(pts, sw * w, col(c), 'ink', cv); };
    const B = -br, feet = {};
    boilSeed(kk);
    if (!sil && o.shadow !== false && pz !== 'sit') { if (NOOUT()) STYLE.contact(x, y + u * .1, u * (2.3 + .9 * kn) * sp.wide, u * .3, o.shadowK ?? 1); else paint(ellPts(x, y + u * .08, u * (2.3 + .9 * kn), u * .28, 14), { wash: INK, washOp: o.shadowOp ?? 46, ink: null }); }

    // 1. cloak behind the body (veil, hood, cloak) and the cape, in every view; their backs are carried round over the body in step 4
    if (sp.cloak) {
      const s2 = sway * .8, body = (sp.cloak === 'long' ? [[2.0, -7.2], [2.3, -4.5], [2.5, -1.6], [2.3 + s2, -.85], [0 + s2, -.7], [-2.3 + s2, -.85], [-2.5, -1.6], [-2.3, -4.5], [-2.0, -7.2]] : [[1.7, -7.25], [1.2, -6.9], [-1.2, -6.9], [-1.7, -7.25]]).map(up);
      if (sp.veiled) { const hsx = p => hp([p[0] * (p[0] * sg > 0 ? 1 - .42 * ay : 1), p[1]]); S(closed([[0, -10.25], [1.0, -9.92], [1.36, -9.0], [1.46, -7.9]].map(hsx).concat(body, [[-1.46, -7.9], [-1.36, -9.0], [-1.0, -9.92]].map(hsx)), 3), sp.cloakCol); }
      else S(closed([up([0, -7.95])].concat(body), 3), sp.cloakCol);
    }
    if (sp.cape) { const cx = -sy * .55, s3 = sway * .8, ck = lerp(1, .85, clamp(-cy * 2)); S(closed([[-1.5 + cx * .3, -7.5], [1.5 + cx * .3, -7.5], [2.0 + cx, -5.6], [2.2 + cx + s3, -3.3], [1.2 + cx + s3, -2.75], [cx + s3, -3.0], [-1.2 + cx + s3, -2.75], [-2.2 + cx + s3, -3.3], [-2.0 + cx, -5.6]].map(p => up([p[0], -7.5 + (p[1] + 7.5) * ck])), 3), dk(sp.cape, .12)); }
    // 2. feet and legs: the far one first; a walk steps them (planted on the ground, lifted on the swing)
    if (standing || (limbs && pz !== 'sit')) {
      const near = sy >= 0 ? 'L' : 'R', d = ay > .2 ? sg : 1, ek = ease(kn), mix2 = (a, b) => [lerp(a[0], b[0], ek), lerp(a[1], b[1], kn)];
      for (const side of sy >= 0 ? ['R', 'L'] : ['L', 'R']) {
        const { e, g, fx, fy, ha, tu, hs } = R.foot(side); let fp = R.foot(side).fp;
        if (limbs) {   // bare or trousered legs: they step with the walk, and fold into a genuflection (near knee up, far knee on the ground)
          const hx = e * .6 * cy, hy = bare ? -sp.short - .4 : -4.5, c2 = e * .3 * cy;
          const P0 = [[hx, hy], [(hx + fx) / 2 + sy * (.12 + .7 * g[1]) * wa, (hy + fy) / 2 - .1], [fx - sy * .3, fy - .1 - .8 * hs]];
          const P1 = side === near ? [[hx, hy + 1.9], [d * 2.0 + c2, -2.05], [d * 1.9 + c2, -.2]] : [[hx, hy + 1.9], [d * .9 + c2, -.3], [-d * 1.5 + c2, -.2]];
          const P = kn > 0 ? P0.map((q, i) => mix2(q, P1[i])) : P0;
          S(ribbon(P.map(ta), u * (bare ? .62 : 1.04), u * (bare ? .46 : .78)), bare ? sp.skin : sp.bottom, .8);
          if (kn > 0) fp = mix2(fp, side === near ? [d * 2.15 + c2, -.08] : [-d * 1.85 + c2, -.1]);
        } else if (wa > .02) S(ribbon([[fx * .45 + sy * (.3 + .5 * g[1] * wa), -2.7], [fx - sy * .22 + sg * .3 * hs, fy - .34 - .85 * hs]].map(ta), u * .74, u * .46), sp.skin, .8);   // the shin a stride brings out of the hem
        S(rotEll(...ta(fp), u * (.52 + .2 * ay), u * .21, 9, (sy * g[1] * .6 * wa + sg * (ha - tu)) * R.f), sp.shoes || sp.skin, .7);
        feet[side] = fp;
      }
    }
    const handDetail = o.handDetail || (typeof o.hands === 'string' ? o.hands : null);
    const useHands = !sil && typeof HANDS !== 'undefined' && o.hands !== false;
    const lightDir = () => (typeof STYLE !== 'undefined' && STYLE.light && STYLE.light.dir) || [0, -1];
    const lit = NOOUT() && !flat && u >= 32;   // form shading on a short limb reads as a bead; small figures get one flat shade
    const paintLimb = (pts, widths, color) => {
      const px = widths.map(w => w * u), shape = limb(pts, px);
      if (!lit) {
        paint(shape, { wash: col(color), ink: NOOUT() || flat ? null : inkC, sw: sw * .7, flat: NOOUT() || flat ? 1 : undefined });
        if (NOOUT() && !flat && u >= 14) { const d = lightDir(), ox = -d[0] * u * .05, oy = -d[1] * u * .05; paint(limb(pts.map(p => [p[0] + ox, p[1] + oy]), px.map(w => w * .28)), { wash: dk(color, .18), ink: null, flat: 1 }); }
        return;
      }
      paint(shape, { wash: col(color), ink: null, form: 1, shadeK: .42, split: .64, cast: false });
      const d = lightDir(), ox = -d[0] * u * .06, oy = -d[1] * u * .06;
      paint(limb(pts.map(p => [p[0] + ox, p[1] + oy]), px.map(w => w * .34)), { wash: dk(color, .2), ink: null, flat: 1 });
    };
    const drawArm = side => {
      const A = R.arm(side), sc = sp['sleeve' + side], ho = o['hand' + side];
      const Sh = ta(A.S), El = ta(A.E), Hd = ta(A.H);
      const along = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
      const cuff = along(El, Hd, .86);
      const bow = u * (lit ? .045 : .02);
      const bend = (a, b, k, out) => { const m = along(a, b, k), dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, n = (side === 'R' ? 1 : -1) * out; return [m[0] - dy / dl * n, m[1] + dx / dl * n]; };
      const ePast = along(Sh, El, 1.1), eBack = along(El, cuff, -.08);   // the two segments overlap at the elbow, so no extra joint disc
      if (sp.shortSleeve) {
        paintLimb([Sh, bend(Sh, El, .5, bow), ePast], [.78, .62, .5], sc);
        paintLimb([eBack, bend(El, cuff, .5, bow * .8), cuff], [.46, .36, .26], sp.skin);
      } else {
        paintLimb([Sh, bend(Sh, El, .5, bow), ePast], [.86, .66, .5], sc);
        paintLimb([eBack, bend(El, cuff, .5, bow * .7), cuff], [.48, .36, .24], sc);
        if (lit) { const ang = Math.atan2(cuff[1] - El[1], cuff[0] - El[0]); paint(rotEll(cuff[0], cuff[1], u * .22, u * .1, 8, ang), { wash: dk(sc, .16), ink: null, flat: 1 }); }
      }
      if (useHands && ho !== false) {
        const hopt = typeof ho === 'object' ? ho : { pose: ho || 'rest' };
        HANDS.draw(lerp(El[0], Hd[0], .8), lerp(El[1], Hd[1], .8), u * .85, { rot: Math.atan2(Hd[0] - El[0], -(Hd[1] - El[1])), arm: 0, t: o.t, skin: sp.skin, tint: o.tint, flip: side === 'L', key: kk + 'hand' + side, detail: hopt.detail || handDetail || undefined, ...hopt });
        boilSeed(kk + 'a' + side);
      } else if (ho !== false) S(ellPts(...ta(A.H), u * .34, u * .28, 10), sp.skin, .7);
    };
    const behind = o.backArm ? 'L' : ay > .35 ? (sy > 0 ? 'R' : 'L') : null;   // the far arm goes behind the body
    if (behind) { boilSeed(kk + 'a' + behind); drawArm(behind); boilSeed(kk + 'r'); }
    // 3. the body: a robe (or tunic, dress), or a lower garment (sarung, kain, trousers) under a top. A walk swings the hem with the stride
    let kL = 0, kT = 0; const hy = two ? -sp.hemUp : -sp.short, wf = two ? sp.wf || 1 : 1, lowC = two ? sp.bottom : sp.robe;
    if (pz === 'sit') S(closed([[-1.5, -3.55 + B], [-.55, -3.95 + B], [0, -3.82 + B], [.55, -3.95 + B], [1.5, -3.55 + B], [1.72, -1.6], [1.78, -.3], [1.75, 0], [-1.75, 0], [-1.78, -.3], [-1.72, -1.6]].map(tp), 3), sp.robe);
    else if (!legs) {
      const rg = sp.ragged ? .3 : 0, sy2 = sway * sg, lf = bare ? 0 : .44 * wa;
      if (wa) { const sn = G.SL / 1.9 * ay * wa * (bare ? .4 : 1); kL = sn * Math.max(G.pos.R[0], G.pos.L[0], 0); kT = -sn * Math.min(G.pos.R[0], G.pos.L[0], 0); }
      const ib = 1 / R.bw / wf, yk = bare ? .3 : 1, a = kL * ib, b = kT * ib, uL = kL * yk, uT = kT * yk, fs2 = sg > 0 ? 'R' : 'L', bs2 = sg > 0 ? 'L' : 'R';
      const cF = wa ? Math.abs(cy) * wa * yk * .4 * Math.max(G.pos[fs2][0], 0) : 0, cB = wa ? Math.abs(cy) * wa * yk * .4 * Math.max(G.pos[bs2][0], 0) : 0;
      const st = [[-1.5, -7.45 + B], [-.55, -7.85 + B], [0, -7.72 + B], [.55, -7.85 + B], [1.5, -7.45 + B], [1.72, -5.2], [1.9 + .15 * a, -2.6 + hy * .4], [2.1 + .15 * a + sy2 * .7, -.25 + hy - lf - 1.1 * uL - cF],
        [1.3 + .3 * a + sy2, .08 + hy - rg - lf - .75 * uL - cF], [.6 + .2 * a + sy2 * .9, -.02 + hy + rg * .4 - lf - .4 * uL - .5 * cF], [sy2 * .8, -.08 + hy - rg - lf - .1 * (uL + uT)], [-.6 - .15 * b + sy2 * .9, .04 + hy + rg * .4 - lf - .15 * uT - .5 * cB],
        [-1.3 - .35 * b + sy2 * .9, .1 + hy - rg - lf - .3 * uT - cB], [-2.1 - .45 * b + sy2 * .7, -.2 + hy - lf - .5 * uT - cB], [-1.9 - .2 * b, -2.6 + hy * .4], [-1.72, -5.2]];
      const kl = [[-1.45, -5.55 + B], [-.55, -5.95 + B], [0, -5.82 + B], [.55, -5.95 + B], [1.45, -5.55 + B], [1.72, -3.6], [2.5, -1.75], [2.95, -.55],
        [2.6, .05], [.5, .1], [-.6, .08], [-1.8, .05], [-3.3 + sy2, .1], [-3.45 + sy2, -.5], [-2.3, -1.35], [-1.7, -3.4]];
      if (bare) for (const p of kl) { p[0] *= .74; p[1] = Math.min(p[1], -sp.short + 2.05); }   // a tunic does not pool on the ground
      if (wf < 1) for (const P of [st, kl]) P.forEach((p, i) => { if (i > 4) p[0] *= i === 5 || i === 15 ? (1 + wf) / 2 : wf; });   // a sarung or kain is a narrow tube
      const e = ease(kn); let robe = kn <= 0 ? st : kn >= 1 ? kl : st.map((p, i) => [lerp(p[0], kl[i][0], e), lerp(p[1], kl[i][1], kn)]);
      if (sg < 0) robe = robe.map(p => [-p[0], p[1]]);
      S(closed(robe.map(tp), 3), lowC);
      if (sp.band && two && kn < .05) { const w = 1.84 * wf; S([[-w, -3.2], [w, -3.2], [w * 1.03, -2.5], [-w * 1.03, -2.5]].map(tp), sp.band, .6, false); }   // the sarung's band
    } else S(closed([[-1.5, -5.4], [1.5, -5.4], [1.5, -4.2], [.75, -3.5], [0, -3.75], [-.75, -3.5], [-1.5, -4.2]].map(up), 2), sp.bottom);   // the seat of the trousers
    const tl = sp.topLen, ft = sp.fit || 1;
    if (two && pz !== 'sit') S(closed([[-1.5, -7.45], [-.55, -7.85], [0, -7.72], [.55, -7.85], [1.5, -7.45], [1.7 * ft, -5.6], [1.76 * ft, tl], [.6, tl + .1], [-.6, tl + .1], [-1.76 * ft, tl], [-1.7 * ft, -5.6]].map(up), 3), sp.robe);
    if (!sil && u > 5) {
      const d = pz === 'sit' ? 3.9 : 1.9 * kn, wk = .4 * Math.abs(cy) * wa, lo = two && pz !== 'sit' ? tl + .2 + d : standing ? -.35 + hy - .44 * wa - (bare ? 0 : sg < 0 ? 1.15 * kL + wk : .5 * kT + wk) : -.2, xs = two ? ft * .96 : 1;
      paint([[-1.42, -7.25 + d], [-.85, -7.4 + d], [-.95, -5 + d], [-1.1 * xs, Math.min(-2.6 + d, lo)], [-1.25 * xs, lo], [-1.74 * xs, lo], [-1.74 * xs, Math.min(-2.6 + d, lo)], [-1.64, -5.2 + d]].map(tp), { wash: col(dk(sp.robe, .28)), washOp: 105, ink: null });
      if (pz !== 'sit' && kn < .3 && !legs) {
        const fs = wa ? sy * G.SL * .3 * wa * (G.pos.R[0] + G.pos.L[0]) : 0, y0 = two ? tl + .5 : -4.6, y1 = two ? tl + .9 : -3.8;
        L([[.55 * wf, y0], [(.7 + fs * .5) * wf, -2.6 + hy * .5], [(.95 + sway * .6 + fs) * wf, -.9 + hy]].map(tp), dk(lowC, .32), .6);
        L([[-.35 * wf, y1], [(-.3 + fs * .5) * wf, -2.2 + hy * .5], [(-.5 + sway * .6 + fs) * wf, -.8 + hy]].map(tp), dk(lowC, .32), .6);
      } else if (kn > .7 && !legs) L([[1.2 * sg, -3.4], [1.7 * sg, -1.9], [1.5 * sg, -.5]].map(tp), dk(lowC, .32), .6);
      if (sp.belt && pz !== 'sit') L([[-1.74, -4.75], [0, -4.6], [1.74, -4.75]].map(up), sp.belt, 2.2, .4);
    }
    // 4. what lies on the body: neckline, collar, drapes, armour. Each goes round the body with the heading (surf)
    const W = (pts, bk, k) => { const q = surf(pts, R.yaw, bk, k); return q && q.map(up); }, vis = bk => clamp((bk ? -cy : cy) * 2.5 + .3);
    const WS = (pts, c, bk = 0, k = 1, w = .7, sm = 0) => { const P = W(sm ? closed(pts, 3) : pts, bk, k); if (P) S(P, c, w); return P; };   // smooth first, then carry round
    const WL = (pts, c, bk = 0, k = 1, w = .6) => { const v = vis(bk), P = v > .15 && W(pts, bk, k); if (P) L(P, c, w * v); };
    if (sp.body === 'suit') { WS([[-.55, -7.88], [.55, -7.88], [.05, -5.7]], sp.shirt, 0, .5); WS([[-.5, -8.0], [.5, -8.0], [.46, -7.78], [-.46, -7.78]], sp.shirt, 1, .5); }
    WS(sp.body === 'kebaya' ? [[-.5, -7.9], [.5, -7.9], [.05, -6.6]] : [[-.42, -7.9], [.42, -7.9], [.04, -7.2]], sp.skin, 0, .45);   // neckline
    if (two && pz !== 'sit' && !sil) {
      const sm = dk(sp.robe, .3);
      if (sp.body === 'suit') { for (const m of [-1, 1]) WL([[m * .55, -7.88], [m * .8, -6.9], [.05, -5.7]], sm); WL([[.05, -5.7], [.08, tl + .1]], sm); WL([[0, -5.6], [0, tl + .1]], sm, 1); }
      else if (sp.body === 'kebaya') { WL([[.05, -6.6], [.08, tl + .1]], sm); WL([[.5 * wf, tl + .3], [.75 * wf, -2.4], [.95 * wf, -.7 + hy]], dk(sp.bottom, .35)); }
      else { for (const m of [-1, 1]) WS([[m * .1, -7.5], [m * .78, -7.84], [m * .5, -7.1]], lt(sp.robe, .35), 0, .6); WL([[.04, -7.2], [.06, tl + .15]], sm); }
    }
    if (sp.mstyle === 'sash') {
      for (const bk of [0, 1]) {   // over one shoulder, down across the chest to the other hip, and back up across the back
        const m = bk ? -1 : 1, P = W(closed([[-1.6, -7.42], [-.5, -7.9], [.2, -7.66], [1.0, -5.7], [1.82, -4.3], [2.02, -2.4], [1.75 + sway, -1.25], [.95 + sway * .5, -2.3], [-.2, -3.95], [-1.3, -5.2], [-1.8, -5.6], [-1.76, -6.6]].map(p => [p[0] * m, p[1]]), 3), bk);
        if (!P) continue;
        S(P, sp.mantle);
        for (const l of [[[-.9, -7.2], [.1, -5.6], [1.2, -3.6], [1.6 + sway * .6, -2.0]], [[-1.4, -6.3], [-.3, -4.8], [.6, -3.4]]]) WL(l.map(p => [p[0] * m, p[1]]), dk(sp.mantle, .3), bk);
      }
    } else if (sp.mstyle === 'shawl') {
      for (const bk of [0, 1]) WS([[-1.68, -7.4], [-.5, -7.92], [0, bk ? -7.95 : -7.3], [.5, -7.92], [1.68, -7.4], [1.98, -5.3], [1.3, -5.2], [.5, -5.9], [0, -6.6], [-.5, -5.9], [-1.3, -5.2], [-1.98, -5.3]], sp.mantle, bk, 1.1, 1, 1);
      WS([[-.36, -7.86], [.36, -7.86], [.02, -7.25]], sp.skin, 0, .45);
    }
    if (sp.armor) {   // soldier: leather cuirass over the tunic, a belt and hanging straps
      S(closed([[-1.56, -7.42], [-.5, -7.86], [0, -7.7], [.5, -7.86], [1.56, -7.42], [1.74, -5.6], [1.66, -4.3], [0, -4.12], [-1.66, -4.3], [-1.74, -5.6]].map(up), 3), sp.armor);
      L([[-1.68, -4.7], [0, -4.5], [1.68, -4.7]].map(up), dk(sp.armor, .4), 2.4, .4);
      for (let i = 0; i < 5; i++) { const sx = -1.3 + i * .65; L([[sx, -4.2], [sx + .03, -3.5 + .15 * (i % 2)]].map(up), dk(sp.armor, .15), 3.2, 0); }
    }
    if (sp.cape) {   // the cape's back comes round over the body; a fold lies over the near shoulder (the second one grows in as the figure turns left)
      WS([[-1.62, -7.4], [0, -7.78], [1.62, -7.4], [1.95, -5], [1.75 + sway, -2.5], [sway, -2.25], [-1.75 + sway, -2.5], [-1.95, -5]], sp.cape, 1, 1.12, 1, 1);
      const FO = [[-1.72, -7.38], [-1.1, -7.72], [-.45, -7.84], [-.3, -7.45], [-.75, -6.95], [-1.3, -6.6], [-1.8, -6.75]], kR = clamp((-sy - .1) / .3);
      WS(FO, sp.cape, 0, 1.1, 1, 1);
      if (kR > .05) WS(FO.map(p => [1.72 + (-p[0] - 1.72) * kR, -7.38 + (p[1] + 7.38) * kR]), sp.cape, 0, 1.1, 1, 1);
    }
    if (sp.cloak) {   // the back of the cloak (or the head cloth's shoulder piece), carried round
      const s2 = sway * .8;
      WS(sp.cloak === 'long' ? [[1.5, -7.9], [2.0, -7.2], [2.3, -4.5], [2.5, -1.6], [2.3 + s2, -.85], [s2, -.7], [-2.3 + s2, -.85], [-2.5, -1.6], [-2.3, -4.5], [-2.0, -7.2], [-1.5, -7.9], [0, -8.2]]
        : [[1.7, -7.25], [1.2, -6.9], [-1.2, -6.9], [-1.7, -7.25], [-1.4, -7.9], [0, -8.2], [1.4, -7.9]], sp.cloakCol, 1, 1.2, 1, 1);
    }
    // 5. the head: hair, face, veil, hat
    boilSeed(kk + 'h');
    const lk = o.look || [.35, 0], blink = o.blink !== false && frac((t + sd * 1.7 + 1.1) / 3.7) < .035;
    drawHead(p => hp([p[0], p[1] - 8.68]), u * sp.hk, sp, { yaw: R.hyaw, pitch: o.nod || 0, S, F: Fl, L, det: !sil && !sp.faceless && u * sp.hk > 5, look: lk, X: exprOf(o.expr), lid: o.eyes === 'closed' || blink ? 1 : 0,
      hs2: sway * .35, helmet: o.helmet !== false });
    // 6. arms last, so raised hands pass in front
    for (const side of ['L', 'R']) if (side !== behind) { boilSeed(kk + 'a' + side); drawArm(side); }
    boilSeed(kk + 'z');
    return poseOf(R, feet.R ? feet : null);
  };
  // just a head and neck (model sheets, close-ups): (cx, cy) = middle of the skull, r = px per head unit (the head is about 2 r tall).
  // o { view, turn, nod, tilt, expr, look, eyes, blink, helmet, tint, t, key }
  F.head = (spec, cx, cy, r, o = {}) => {
    const sp = norm(spec), t = o.t || 0, sw = o.sw ?? clamp(r / 30, .3, 1.15), yaw = yawOf(o), tl = o.tilt || 0, tc = c => o.tint ? mixCol(c, o.tint[0], o.tint[1]) : c;
    const Hm = p => [cx + (p[0] * cos(tl) - p[1] * sin(tl)) * r, cy + (p[0] * sin(tl) + p[1] * cos(tl)) * r];
    const S = (pts, c, w = 1) => paint(pts, { wash: tc(c), ink: INK, sw: sw * w }), Fl = (pts, c) => paint(pts, { wash: tc(c), ink: null, flat: 1 });
    boilSeed(o.key || 'fighead');
    S([[-.4, .6], [.4, .6], [.5, 1.5], [-.5, 1.5]].map(p => Hm([p[0] - sin(yaw) * .14, p[1]])), dk(sp.skin, .1));
    S(closed([[-1.9, 2.3], [-1.5, 1.45], [-.5, 1.1], [.5, 1.1], [1.5, 1.45], [1.9, 2.3]].map(p => Hm([p[0] * (1 - .26 * sin(yaw) ** 2) - sin(yaw) * .14, p[1]])), 3), sp.armor || (sp.cloak === 'long' || sp.mstyle ? sp.mantle : sp.robe));
    const blink = o.blink !== false && frac((t + (o.seed || 0) * 1.7 + 1.1) / 3.7) < .035;
    drawHead(Hm, r, sp, { yaw, pitch: o.nod || 0, S, F: Fl, L: (pts, c, w = 1, cv = .5) => inkLine(pts, sw * w, tc(c), 'ink', cv), det: !sp.faceless, look: o.look || [0, 0], X: exprOf(o.expr),
      lid: o.eyes === 'closed' || blink ? 1 : 0, helmet: o.helmet !== false });
  };

  // ---------- presets: starting points, not a fixed cast (FIGURE.spec(name, { ...changes })) ----------
  const PRESETS = F.PRESETS = {
    // biblical (the look of the kit's cast)
    jesus: { body: 'robe', top: '#F1E6D0', drape: 'sash', drapeCol: '#B5483E', sleeveL: '#B5483E', hair: '#5B3A26', hairStyle: 'long', beard: true, skin: '#E2B48C' },
    mary: { body: 'robe', top: '#F1E6D0', drape: 'veil', drapeCol: '#3F6FA8', sleeveL: '#3F6FA8', sleeveR: '#3F6FA8', hair: '#4A3020', skin: '#E8BE9A', blush: 1 },
    john: { body: 'robe', top: '#7E9A86', drape: 'sash', drapeCol: '#D8C39A', hair: '#4A3020', skin: '#E4B690' },
    magdalene: { body: 'robe', top: '#F1E6D0', drape: 'veil', drapeCol: '#8A3E5A', sleeveL: '#8A3E5A', sleeveR: '#8A3E5A', hair: '#6B3A22', skin: '#E6B892', blush: 1 },
    soldier: { body: 'tunicLegs', top: '#A8402F', armor: '#8A6A4A', head: 'helmet', hair: '#2E2320', skin: '#D9A77E' },
    centurion: { body: 'tunicLegs', top: '#A8402F', armor: '#8A6A4A', head: 'helmet', crest: '#B5483E', drape: 'cape', drapeCol: '#8E2F2A', hair: '#3A2A22', skin: '#D9A77E' },
    // Java, 1945
    youth: { body: 'shirtTrousers', top: '#F4EEDD', bottom: '#8C7B52', head: 'peci', hair: '#1E1A1E', skin: SKIN.sawo, build: 'slim' },
    sarungMan: { body: 'shirtSarung', top: '#E9DFC6', bottom: '#4A5D7A', band: '#C9A64A', head: 'peci', hair: '#1E1A1E', skin: SKIN.sawoTua, shoes: 'none' },
    kebayaWoman: { body: 'kebaya', top: '#D88C90', bottom: '#6B4A32', hair: '#1E1A1E', bun: true, skin: SKIN.kuning, blush: 1, shoes: '#3A2A22' },
    // a figure in a white suit and peci, seen from behind: for real historical people we never draw a likeness (faceless, back view by default)
    whiteSuit: { body: 'suit', top: '#F3EEE2', shirt: '#FBF6EA', head: 'peci', hair: '#1E1A1E', skin: SKIN.sawo, faceless: true, pose: { view: 'back' } },
    villager: { body: 'shirtTrousers', top: '#5E6E86', bottom: '#3F3A36', sleeve: 'short', head: 'caping', hair: '#1E1A1E', skin: SKIN.sawoTua, shoes: 'none' }
  };

  // ---------- model sheets (labels are fine here: they're reference, not film) ----------
  const PAPER = '#F3EBDC', label = (txt, x, y, size = 16) => letter(txt, x, y, size, INK, { ink: false, alpha: .85 });
  const sheet = () => { if (typeof STYLE !== 'undefined') STYLE.set('day'); paint(rectPts(-60, -60, W + 120, H + 120), { wash: PAPER, ink: null }); };
  LOOPS.figviews = t => {
    sheet();
    const names = Object.keys(PRESETS), views = ['front', 'three-quarter', 'profile', 'back'], h = 212;
    names.forEach((n, i) => views.forEach((v, j) => {
      const x = 92 + i * 173.5, y = 250 + j * 264;
      F.draw(x, y, h, n, { t, view: v, seed: i + j, key: 'fv' + i + '_' + j, look: [0, 0] });
      if (!j) label(n, x, 20, 15); if (!i) label(v.replace('three-quarter', '3/4'), 30, y - h - 6, 12);
    }));
  };
  LOOPS.figviews.len = 4;
  LOOPS.figwalk = t => {
    sheet();
    const h = 380, who = [['jesus', 'robe'], ['sarungMan', 'sarung'], ['kebayaWoman', 'kebaya'], ['youth', 'trousers']];
    who.forEach(([n, name], i) => ['profile', 'three-quarter'].forEach((v, j) => {
      const x = 240 + i * 480, y = 478 + j * 530, k = j ? .7 : 1, d = t * F.stride(h) * k;
      boilSeed('fwl' + i + j); inkLine([[x - 200, y + 6], [x + 200, y + 6]], .8, '#B9AC98', 'ink', 0);
      for (let q = -1; q <= 3; q++) { const tx = x + 200 - ((d % 100) + 100) % 100 - q * 100; if (Math.abs(tx - x) < 198) inkLine([[tx, y + 6], [tx, y + 20]], 1.2, '#9A8C78', 'ink', 0); }
      F.draw(x, y, h, n, { t, view: v, walk: { phase: t + i * .13 }, idle: .4, key: 'fw' + i + j, look: [.2, 0] });
      label(name + ', ' + v.replace('three-quarter', '3/4'), x, y + 34, 15);
    }));
  };
  LOOPS.figwalk.len = 1;
  LOOPS.figfaces = t => {
    sheet();
    const names = Object.keys(EXPR), rows = [['jesus', 'front'], ['kebayaWoman', 'three-quarter'], ['youth', 'three-quarter-left']];
    rows.forEach(([who, view], j) => names.forEach((n, i) => {
      const x = 130 + i * 237, y = 170 + j * 340;
      F.head(who, x, y, 62, { t, view, expr: n, key: 'ff' + i + '_' + j, seed: i + j * 3, look: n === 'awe' ? [0, -.6] : [0, 0] });
      if (!j) label(n, x, 26, 18);
    }));
  };
  LOOPS.figfaces.len = 4;

  window.FIGURE = F;
})();
