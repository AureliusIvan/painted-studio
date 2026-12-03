// hands.js: one standard painted hand for every film. One global: window.HANDS. API and pose format: HANDS.md.
// Local space: unit = palm width, wrist at (0, 0), fingers toward -y, thumb on +x (back view, not flipped).
// Geometry (geom) is pure maths, so tips and grip points are exact and can be asked for without drawing.
(() => {
  const SKIN = { langsat: '#E8C39A', kuning: '#D9A878', sawo: '#C68B5E', sawoTua: '#A9704A', coklat: '#8A5636', gelap: '#62402E' };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mx = (a, b, k) => a + (b - a) * k;
  // fingers index..pinky: knuckle (back view), length, base width, natural fan, spread direction
  const FB = [[.36, -1.0], [.12, -1.07], [-.13, -1.04], [-.36, -.93]], FL = [.74, .82, .76, .6], FW = [.26, .27, .25, .22];
  const NAT = [.05, 0, -.05, -.11], DIRN = [1, .3, -.6, -1], PH = [.44, .31, .25], BEND = [1.45, 1.75, 1.2];
  const SOFF = [[0, 0], [-.03, -.05], [-.04, -.01], [-.04, .06]], SFAN = [0, -.05, .03, .1];   // side view: bases and fan
  const PALM = [[-.36, .04], [-.46, -.3], [-.5, -.68], [-.47, -.9], [-.36, -.99], [-.13, -1.09], [.12, -1.12], [.36, -1.05], [.47, -.93], [.5, -.66], [.46, -.4], [.4, -.14], [.36, .04], [0, .07]];
  const SLAB = [[-.24, .05], [-.26, -.5], [-.22, -.93], [-.1, -1.08], [.08, -1.07], [.2, -.9], [.2, -.56], [.3, -.33], [.28, -.1], [.24, .05]];

  // ---- poses: f = 4 x [spread, bend1, bend2, bend3], th = [spread, bend1, bend2, opposition], touch = thumb tip meets
  // the index tip, g = where a held thing sits (weights over pinch / hold / fist / palm)
  const all = (s, a, b, c) => [[s, a, b, c], [s, a, b, c], [s, a, b, c], [s, a, b, c]];
  const POSES = {
    rest: { f: [[.03, .18, .22, .15], [0, .22, .26, .18], [.03, .26, .3, .2], [.07, .3, .34, .22]], th: [.6, .15, .2, .15], g: { palm: 1 } },
    open: { f: all(.07, 0, .02, 0), th: [.85, .08, .12, 0], g: { palm: 1 } },
    spread: { f: [[.28, 0, 0, 0], [.05, 0, 0, 0], [.24, 0, 0, 0], [.42, 0, 0, 0]], th: [1.25, 0, 0, 0], g: { palm: 1 } },
    point: { f: [[0, 0, .02, 0], [0, 1, 1, .8], [0, 1, 1, .8], [0, 1, 1, .8]], th: [.3, .55, .7, .8], g: { fist: 1 } },
    fist: { f: all(0, 1, 1, .85), th: [.3, .55, .7, .8], g: { fist: 1 } },
    grip: { f: all(0, .86, .9, .6), th: [.45, .4, .5, .62], g: { fist: 1 } },
    pen: { f: [[-.04, .45, .45, .2], [-.03, .55, .55, .35], [0, .8, .85, .6], [0, .85, .9, .6]], th: [.2, .2, .3, .25], touch: 1, g: { pinch: 1 } },
    pinch: { f: [[0, .45, .5, .3], [.06, .25, .3, .2], [.12, .2, .25, .15], [.2, .15, .2, .1]], th: [.25, .2, .35, .25], touch: 1, g: { pinch: 1 } },
    hold: { f: all(-.04, .3, .12, .05), th: [.22, .1, .15, .3], g: { hold: 1 } },
    type: { f: [[.1, .4, .45, .3], [.06, .36, .45, .3], [.1, .4, .45, .3], [.16, .44, .45, .3]], th: [.7, .1, .25, .2], g: { palm: 1 } },
    press: { f: [[.06, .62, .2, .08], [.06, .26, .42, .3], [.1, .3, .42, .3], [.16, .34, .42, .3]], th: [.7, .1, .25, .2], g: { palm: 1 } },
    wave: { f: [[.16, 0, .03, 0], [.04, 0, .03, 0], [.14, 0, .04, 0], [.26, .03, .05, 0]], th: [1.05, 0, 0, 0], g: { palm: 1 } },
    salute: { f: all(-.04, 0, .03, 0), th: [.1, 0, .12, .3], g: { palm: 1 } },
    bless: { f: [[.03, 0, .02, 0], [.02, 0, .02, 0], [0, 1, 1, .8], [0, 1, 1, .8]], th: [.3, .5, .65, .78], g: { fist: 1 } },
    cup: { f: all(.02, .55, .55, .3), th: [.75, .2, .3, .4], g: { palm: 1 } },
    reach: { f: [[.12, .12, .2, .15], [.03, .15, .22, .16], [.1, .18, .24, .18], [.2, .2, .26, .2]], th: [.95, .05, .12, .05], g: { palm: 1 } }
  };
  const GK = ['pinch', 'hold', 'fist', 'palm'];
  const copy = p => ({ f: p.f.map(a => a.slice()), th: p.th.slice(), touch: p.touch || 0, g: { ...p.g } });
  const pose = p => { if (typeof p !== 'string') return copy(p || POSES.rest); if (!POSES[p]) throw new Error('HANDS: no pose "' + p + '"'); return copy(POSES[p]); };
  function mixPose(a, b, k) {
    a = pose(a); b = pose(b); k = cl(k); const g = {};
    for (const n of GK) g[n] = mx(a.g[n] || 0, b.g[n] || 0, k);
    return { f: a.f.map((q, i) => q.map((v, j) => mx(v, b.f[i][j], k))), th: a.th.map((v, j) => mx(v, b.th[j], k)), touch: mx(a.touch, b.touch, k), g };
  }
  const resolve = o => o.mix ? mixPose(o.mix.a, o.mix.b, o.mix.k) : pose(o.pose || 'rest');

  // ---- geometry, in local units
  function geom(o = {}) {
    const P = resolve(o), side = o.view === 'side', t = o.t || 0, idle = o.t == null ? 0 : (o.idle ?? 1), F = [];
    for (let i = 0; i < 4; i++) {
      const [sp, b1, b2, b3] = P.f[i], br = idle * .03 * Math.sin(t * 1.7 + i * 1.3), b = [cl(b1 + br), cl(b2 + br), cl(b3 + br * .5)], L = FL[i];
      let pts, cut = 3, d;
      if (side) {
        let a = SFAN[i]; d = [0, -1]; pts = [[-.02 + SOFF[i][0], -.98 + SOFF[i][1]]];
        for (let k = 0; k < 3; k++) { a += b[k] * BEND[k]; const p = pts[k]; pts.push([p[0] + Math.sin(a) * L * PH[k], p[1] - Math.cos(a) * L * PH[k]]); }
      } else {
        const ang = NAT[i] + DIRN[i] * sp + idle * .008 * Math.sin(t * 1.3 + i * 2); let a = 0; d = [Math.sin(ang), -Math.cos(ang)]; pts = [FB[i].slice()];
        for (let k = 0; k < 3; k++) { a += b[k] * BEND[k]; const c = Math.cos(a), p = pts[k]; if (c < 0 && cut === 3) cut = k; pts.push([p[0] + d[0] * L * PH[k] * c, p[1] + d[1] * L * PH[k] * c]); }
      }
      F.push({ pts, cut, d, w0: FW[i] * (side ? .95 : 1), w1: FW[i] * (side ? .8 : .86) });
    }
    const [ts0, tb1, tb2, opp] = P.th, ts = ts0 + idle * .025 * Math.sin(t * 1.3 + 1), T = { w0: side ? .27 : .32, w1: .225, opp };
    if (side) {
      const a0 = -.15 + .45 * opp + .1 * ts, A = [a0, a0 + .5 * tb1, a0 + .5 * tb1 + .6 * tb2], L = [.28, .31, .27].map(v => v * (1 - .45 * opp)); T.pts = [[.13, -.4]]; T.in = [.07, -.18];
      A.forEach((a, k) => { const p = T.pts[k]; T.pts.push([p[0] + Math.sin(a) * L[k], p[1] - Math.cos(a) * L[k]]); });
    } else {
      const A = [ts, ts - 1.1 * tb1, ts - 1.1 * tb1 - 1.2 * tb2], sc = mx(1, .78, opp), L = [.35, .3, .26]; T.pts = [[.36 - .14 * opp, -.26]]; T.in = [.2 - .1 * opp, -.1];
      A.forEach((a, k) => { const p = T.pts[k]; T.pts.push([p[0] + Math.sin(a) * L[k] * sc, p[1] - Math.cos(a) * L[k] * sc]); });
    }
    if (P.touch > 0) {   // bring the thumb tip to the index tip, spreading the correction along the thumb
      const it = F[0].pts[3], off = side ? [-.05, .13] : [.13, .05], dx = it[0] + off[0] - T.pts[3][0], dy = it[1] + off[1] - T.pts[3][1];
      [0, .2, .6, 1].forEach((w, j) => { T.pts[j] = [T.pts[j][0] + dx * w * P.touch, T.pts[j][1] + dy * w * P.touch]; });
    }
    const tt = T.pts[3], it = F[0].pts[3], ij = F[0].pts[2], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const cand = { pinch: mid(tt, it), hold: mid(tt, ij), fist: side ? [.2, -.82] : [0, -.8], palm: side ? [.4, -.7] : [0, -.55] };
    let gx = 0, gy = 0, gw = 0; for (const n of GK) { const w = P.g[n] || 0; gx += cand[n][0] * w; gy += cand[n][1] * w; gw += w; }
    return { F, T, side, palm: [0, -.55], grip: gw > 0 ? [gx / gw, gy / gw] : cand.palm, tips: [tt, ...F.map(f => f.pts[3])] };
  }
  const frame = (x, y, size, o) => {
    const a = o.rot || 0, f = (o.flip ? -1 : 1) * (o.view === 'palm' ? -1 : 1), ca = Math.cos(a), sa = Math.sin(a);
    return p => [x + (p[0] * f * ca - p[1] * sa) * size, y + (p[0] * f * sa + p[1] * ca) * size];
  };
  const result = (x, y, size, o, G) => { const m = frame(x, y, size, o), tips = G.tips.map(m); return { wrist: [x, y], palm: m(G.palm), tips, thumb: tips[0], index: tips[1], grip: m(G.grip), angle: o.rot || 0, m: (px, py) => m([px, py]) }; };
  const solve = (x, y, size, o = {}) => result(x, y, size, o, geom(o));
  const tip = (x, y, size, o, i) => solve(x, y, size, o).tips[i];
  // the wrist position that puts the grip (or tip i) on a target point
  function place(target, size, o = {}, which = 'grip') { const r = solve(0, 0, size, o), p = which === 'grip' ? r.grip : which === 'palm' ? r.palm : r.tips[which]; return [target[0] - p[0], target[1] - p[1]]; }

  // ---- outlines
  function smooth(Q) {   // corner cutting: rounds the joints and never overshoots
    for (let it = 0; it < 2 && Q.length > 2; it++) {
      const out = [Q[0]];
      for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; out.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
      out.push(Q[Q.length - 1]); Q = out;
    }
    return Q;
  }
  // a finger: a tapered tube along P with a round tip
  function tube(P, w0, w1, fb = [0, -1]) {
    const Q = [P[0]]; for (const p of P.slice(1)) if (Math.hypot(p[0] - Q[Q.length - 1][0], p[1] - Q[Q.length - 1][1]) > .03) Q.push(p);
    if (Q.length < 2) Q.push([Q[0][0] + fb[0] * .03, Q[0][1] + fb[1] * .03]);
    const C = smooth(Q), n = C.length, L = [], R = []; let ta = 0;
    for (let i = 0; i < n; i++) {
      const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, w = mx(w0, w1, i / (n - 1)) / 2;
      L.push([C[i][0] - dy / dl * w, C[i][1] + dx / dl * w]); R.push([C[i][0] + dy / dl * w, C[i][1] - dx / dl * w]); ta = Math.atan2(dy, dx);
    }
    const e = C[n - 1], cap = []; for (let k = 1; k < 6; k++) { const a = ta + Math.PI / 2 - k * Math.PI / 6; cap.push([e[0] + Math.cos(a) * w1 / 2, e[1] + Math.sin(a) * w1 / 2]); }
    return [...L, ...cap, ...R.reverse()];
  }
  const shadeOf = skin => mixCol(skin, '#6B3524', .3), lineOf = skin => mixCol(skin, '#4A2430', .55);
  // How much of the hand to paint. closeup = fingers, creases, nails. general = fingers, creases when large.
  // far = one palm, one finger mass, one thumb. Pass detail, or leave it and the palm size chooses.
  function levelOf(o, size) {
    const d = o.detail || o.level;
    if (d === 'closeup' || d === 'close-up' || d === 'close') return 'closeup';
    if (d === 'general' || d === 'far') return d;
    if (size >= 96) return 'closeup';
    if (size >= 30) return 'general';
    return 'far';
  }

  // ---- drawing
  function drawFar(x, y, size, o, G, R) {
    boilSeed(String(o.key || 'hand'));
    const tn = c => o.tint ? mixCol(c, o.tint[0], o.tint[1]) : c, m0 = frame(x, y, size, o);
    const skin = tn(o.skin || SKIN.sawo), jj = size * .003;
    const W = pts => pts.map(p => { const q = m0(p); return [q[0] + jit(jj), q[1] + jit(jj)]; });
    let n = 0; const P = (pts, opt) => { n++; paint(pts, opt); };
    const tip = G.F[1] ? G.F[1].pts[3] : [0, -1.5], th = G.T.in || [0.4, -0.2];
    const ang = Math.atan2(tip[1], tip[0]);
    // one mitten along the fingers, plus a thumb that sits beside it rather than on top
    P(W(ellPts(tip[0] * .32, tip[1] * .32, .62, .34, 14, 0, ang)), { wash: skin, ink: null, flat: 1, cast: false });
    P(W(ellPts(th[0] * .85, th[1] * .85, .16, .2, 8, 0, ang + .6)), { wash: skin, ink: null, flat: 1, cast: false });
    HANDS.shapes = n;
    return R;
  }
  function draw(x, y, size, o = {}) {
    const G = geom(o), R = result(x, y, size, o, G), detail = levelOf(o, size);
    if (detail === 'far') return drawFar(x, y, size, o, G, R);
    boilSeed(String(o.key || 'hand'));
    const view = o.view || 'back', side = G.side, back = view === 'back', m0 = frame(x, y, size, o);
    const tn = c => o.tint ? mixCol(c, o.tint[0], o.tint[1]) : c, sw = o.sw ?? cl(size / 150, .35, 1.1), jj = size * .004;
    const skin = tn(o.skin || SKIN.sawo), dark = tn(shadeOf(o.skin || SKIN.sawo)), crease = tn(lineOf(o.skin || SKIN.sawo)), ink = o.ink === null ? null : tn(o.ink || '#2B2233');
    const close = detail === 'closeup', big = close || size >= 70;
    const W = pts => pts.map(p => { const q = m0(p); return [q[0] + jit(jj), q[1] + jit(jj)]; });
    let n = 0; const P = (pts, opt) => { n++; paint(pts, opt); }, Ln = (pts, w, c, br = 'inkfine', cv = .5) => { n++; inkLine(pts.map(m0), w, c, br, cv); };
    const solid = pts => P(pts, { wash: skin, ink: ink, sw, form: 3 });
    const sl = o.sleeve && o.sleeve.style && o.sleeve.style !== 'none' ? o.sleeve : null, cu = sl ? (sl.cuff ?? .3) : 0, ws = side ? .68 : 1;
    const sc = sl ? tn(sl.color || '#F6EFDF') : null, sdk = k => mixCol(sc, '#1A1422', k), slt = k => mixCol(sc, '#FFF8E8', k), slen = sl ? Math.max(sl.length ?? 3, cu + .4) : 0;
    if (sl && sl.style === 'robe') P(W(ellPts(0, cu, .75 * ws, .17, 14)), { wash: sdk(.4), ink, sw: sw * .8 });   // the dark mouth of a wide cuff, behind the wrist
    const arm = sl ? cu + .3 : (o.arm ?? .5), F = G.F, T = G.T;
    const stub = W(side ? [[-.24, -.1], [.24, -.1], [.28, arm], [-.28, arm]] : [[-.36, -.1], [.36, -.1], [mx(.36, .45, cl(arm / 3)), arm], [-mx(.36, .45, cl(arm / 3)), arm]]);
    const fvis = F.map((f, i) => { const s = f.pts[0], st = side ? [s[0], s[1] + .16] : [s[0] - f.d[0] * .2, s[1] - f.d[1] * .2], k = side ? 3 : f.cut; return W(tube(side ? [st, ...f.pts] : [st, f.pts[k]], f.w0, mx(f.w0, f.w1, k / 3), f.d)); });
    const thumb = W(tube([T.in, ...T.pts], T.w0, T.w1)), tOver = !side && T.opp > .5, group = [stub];
    const root = (c, r) => P(W(ellPts(c[0], c[1], r, r, 10)), { wash: skin, ink: null });   // melts a digit's cut end into the hand
    if (o.only != null) { const i = o.only - 1; solid(i < 0 ? thumb : fvis[i]); if (i < 0) root(T.in, T.w0 * .56); else { const f = F[i], b = f.pts[0]; root(side ? [b[0], b[1] + .16] : [b[0] - f.d[0] * .2, b[1] - f.d[1] * .2], f.w0 * .56); } HANDS.shapes = n; return R; }   // one digit again, over a held prop
    if (side) { for (const i of [3, 2, 1]) solid(fvis[i]); group.push(W(SLAB), fvis[0]); }
    else { if (back && tOver) solid(thumb); group.push(W(PALM), fvis[3], fvis[2], fvis[1], fvis[0]); if (!tOver) group.push(thumb); }
    // one silhouette: every outline first, then every wash, so no line is left where the parts overlap
    if (ink) for (const g of group) P(g, STYLE.outline ? { ink, sw: sw * 1.35, curv: 0 } : { castOnly: 1 });
    group.forEach((g, gi) => P(g, { wash: skin, ink: null, form: gi < 2 ? 1 : 3, cast: false, split: .74, rim: gi === 1 }));
    // the single darker wash
    if (!STYLE.outline && (side || back)) { /* the light-shaped style shades each form itself */ }
    else if (side) P(W([[.2, -.9], [.2, -.56], [.3, -.33], [.28, -.1], [.24, .05], [.13, .03], [.15, -.5], [.11, -.86]]), { wash: dark, ink: null, curv: .3 });
    else if (back) P(W([[-.455, -.86], [-.47, -.66], [-.44, -.3], [-.35, .03], [-.24, .05], [-.33, -.35], [-.37, -.82]]), { wash: dark, ink: null, curv: .3 });
    else P(W(ellPts(.04, -.52, .27, .3, 12)), { wash: dark, ink: null });
    if (!side && !back) {   // palm view: curled fingers and an opposed thumb lie on top of the palm
      for (const i of [3, 2, 1, 0]) { const f = F[i]; if (f.cut < 3) solid(W(tube([f.pts[f.cut], f.pts[3]], mx(f.w0, f.w1, f.cut / 3), f.w1, [-f.d[0], -f.d[1]]))); }
      if (tOver) solid(thumb);
      if (big) { Ln([[-.4, -.74], [-.1, -.82], [.3, -.73]], sw * .5, crease); Ln([[.3, -.78], [.06, -.52], [.03, -.16]], sw * .5, crease); }
    }
    if (side) { solid(thumb); root(T.in, T.w0 * .56); if (big) Ln([[-.16, -.96], [-.1, -1.03], [-.02, -1.03]], sw * .5, crease); }
    if (back && big && size >= 80) {
      if ((typeof STYLE === 'undefined' || STYLE.outline) || close) F.forEach((f, i) => { const b = f.pts[0], px = -f.d[1], py = f.d[0], r = f.w0 * .3, up = f.cut < 3 ? .05 : .01; Ln([[b[0] - px * r, b[1] - py * r + .03], [b[0] + f.d[0] * up, b[1] + f.d[1] * up - .02], [b[0] + px * r, b[1] + py * r + .03]], sw * (close ? .35 : .5), crease); });
      if (o.nails !== false && size >= 96) {
        const nail = mixCol(skin, '#FFF1E2', .38);
        F.forEach(f => { if (f.cut === 3 && f.pts[3][1] < f.pts[2][1] - .1 * Math.abs(f.d[1])) { const e = f.pts[3]; P(W(ellPts(e[0] - f.d[0] * .03, e[1] - f.d[1] * .03, f.w1 * .29, .075, 7, 0, Math.atan2(f.d[1], f.d[0]) + Math.PI / 2)), { wash: nail, ink: null }); } });
      }
    }
    if (sl) drawSleeve(sl, { P, Ln, W, sc, sdk, slt, ink, sw, cu, ws, slen });
    HANDS.shapes = n;
    return R;
  }
  function drawSleeve(sl, q) {
    const { P, Ln, W, sc, sdk, slt, ink, sw, cu, ws, slen: L } = q, st = sl.style, sws = sw * .85;
    const body = (w0, w1, y0 = cu) => [[-w0 / 2 * ws, y0], [w0 / 2 * ws, y0], [w1 / 2 * ws, L], [-w1 / 2 * ws, L]];
    if (st === 'kebaya') {   // a fitted sleeve ending in a paler scalloped lace band
      const w = .84 * ws, ns = 5, r = w / ns / 2, edge = [];
      for (let i = 0; i < ns; i++) for (let k = 0; k <= 4; k++) { const a = Math.PI - k * Math.PI / 4; edge.push([-w / 2 + r * (2 * i + 1) + Math.cos(a) * r, cu - Math.sin(a) * r * 1.25]); }
      P(W([...edge, [w / 2, cu + .24], [-w / 2, cu + .24]]), { wash: slt(.55), ink, sw: sws * .8 });
      P(W(body(.86, 1.0, cu + .2)), { wash: sc, ink, sw: sws });
      Ln([[-.2 * ws, cu + .5], [-.24 * ws, Math.min(L, cu + 1.5)]], sws * .5, sdk(.3));
    } else if (st === 'robe') {   // loose and wide: the near rim of the cuff curves across the wrist
      const rim = []; for (let k = 0; k <= 8; k++) { const a = Math.PI - k * Math.PI / 8; rim.push([Math.cos(a) * .75 * ws, cu + Math.sin(a) * .17]); }
      P(W([...rim, [.62 * ws, L], [-.62 * ws, L]]), { wash: sc, ink, sw: sws });
      Ln([[.34 * ws, cu + .34], [.26 * ws, Math.min(L, cu + 1.6)]], sws * .5, sdk(.3)); Ln([[-.4 * ws, cu + .3], [-.36 * ws, Math.min(L, cu + 1.1)]], sws * .5, sdk(.3));
    } else if (st === 'uniform') {   // stiff, with a dark turned cuff and a braid line
      P(W(body(.98, 1.16)), { wash: sc, ink, sw: sws });
      P(W([[-.52 * ws, cu - .02], [.52 * ws, cu - .02], [.54 * ws, cu + .32], [-.54 * ws, cu + .32]]), { wash: sdk(.22), ink, sw: sws * .8 });
      Ln([[-.52 * ws, cu + .16], [.52 * ws, cu + .16]], sws * 1.1, '#C49A46', 'ink', 0);
    } else {   // shirt: a soft sleeve gathered into a paler buttoned cuff
      P(W(body(.98, 1.14, cu + .16)), { wash: sc, ink, sw: sws });
      P(W([[-.47 * ws, cu], [.47 * ws, cu], [.49 * ws, cu + .24], [-.49 * ws, cu + .24]]), { wash: slt(.3), ink, sw: sws * .8 });
      Ln([[-.3 * ws, cu + .3], [-.33 * ws, Math.min(L, cu + .8)]], sws * .5, sdk(.3));
    }
  }

  // two hands. pair: palms together (prayer), seen edge-on; (x, y) is the point between the wrists.
  function pair(x, y, size, o = {}) {
    const r = o.rot || 0, ca = Math.cos(r), sa = Math.sin(r), d = .25 * size, k = o.key || 'pair', base = { pose: 'salute', ...o, view: 'side' };
    const a = draw(x - d * ca, y - d * sa, size, { ...base, flip: false, rot: r + .1, key: k + 'a' }), b = draw(x + d * ca, y + d * sa, size, { ...base, flip: true, rot: r - .1, key: k + 'b' });
    return { a, b, grip: [(a.palm[0] + b.palm[0]) / 2, (a.palm[1] + b.palm[1]) / 2], angle: r };
  }
  // clasp: one hand wrapped over the other fist; (x, y) is the centre of the knot of hands.
  function clasp(x, y, size, o = {}) {
    const r = o.rot || 0, k = o.key || 'clasp', q = o.open ?? .95, at = (rot, flip, pose_) => { const oo = { ...o, pose: pose_, rot: r + rot, flip, view: 'back' }, w = place([x, y], size, oo, 'palm'); return [w, oo]; };
    const [wa, oa] = at(q, false, o.under || 'fist'), [wb, ob] = at(-q, true, o.over || 'cup');
    const a = draw(wa[0] - size * .12, wa[1] + size * .05, size, { ...oa, key: k + 'a' }), b = draw(wb[0] + size * .12, wb[1], size, { ...ob, key: k + 'b' });
    return { a, b, grip: [x, y], angle: r };
  }

  const HANDS = { SKIN, POSES, draw, solve, tip, place, pose, mixPose, pair, clasp, shade: shadeOf, geom, level: (size, o) => levelOf(o || {}, size), shapes: 0 };
  if (typeof window !== 'undefined') window.HANDS = HANDS; else module.exports = HANDS;

  // ---- model sheets
  if (typeof LOOPS === 'undefined') return;
  const label = (txt, x, y, size = 18) => letter(txt, x, y, size, PAL.ink, { ink: false, alpha: .8 });
  const dot = (p, r = 4, c = '#B8322E') => paint(ellPts(p[0], p[1], r, r, 8), { wash: c, ink: null });
  const G_ = geom, TONES = Object.values(SKIN), SLV = [['shirt', '#F6EFDF'], ['kebaya', '#D88C90'], ['robe', '#7A2F3A'], ['uniform', '#8C7B52'], ['shirt', '#586F8E'], ['kebaya', '#3F8A86'], ['robe', '#E7DCBE'], ['uniform', '#F6EFDF']];
  // every pose, back view; top: one skin tone per column, bottom: the same pose on the other hand in another tone
  LOOPS.hands = t => {
    const names = Object.keys(POSES), cw = W / 8; let total = 0;
    names.forEach((name, i) => {
      const cx = cw * (i % 8) + cw / 2, y0 = 540 * Math.floor(i / 8), s = 72;
      draw(cx - 8, y0 + 232, s, { key: 'hs' + i, pose: name, t, skin: TONES[i % 6], sleeve: { style: SLV[i % 8][0], color: SLV[i % 8][1], length: .95 } }); total += HANDS.shapes;
      draw(cx + 8, y0 + 462, s, { key: 'ht' + i, pose: name, t, flip: true, skin: TONES[(i + 3) % 6], sleeve: { style: SLV[(i + 5) % 8][0], color: SLV[(i + 5) % 8][1], length: .8 } });
      label(name, cx, y0 + 530);
    });
    LOOPS.hands.shapes = total / names.length;
  };
  LOOPS.hands.len = 4;
  // blends over time (three phases of each side by side), the other views, pairs and small sizes; dots = returned points
  LOOPS.handsmotion = t => {
    const blends = [['rest', 'fist'], ['open', 'pen'], ['hold', 'pinch']];
    blends.forEach(([a, b], bi) => { for (let j = 0; j < 3; j++) {
      const ph = (t / 4 + j / 3 + .04) % 1, k = ease(1 - Math.abs(2 * ph - 1)), x = 130 + (bi * 3 + j) * 207, y = 335, s = 92;
      const o = { key: 'hm' + bi + j, mix: { a, b, k }, t, skin: TONES[(bi + 2) % 6], rot: bi === 1 ? -.3 : 0, sleeve: { style: SLV[bi][0], color: SLV[bi][1], length: .9 } };
      const h = draw(x, y, s, o);
      if (bi === 1) { const g = G_(o).grip, q = u => h.m(g[0] + .2 * u, g[1] + .98 * u); paint(ribbon([q(-.5), q(1.1)], 7, 5), { wash: '#7A2F3A', sw: .5 }); draw(x, y, s, { ...o, only: 1 }); }
      if (bi === 2) inkLine([h.grip, [h.grip[0] + 30, h.grip[1] - 70]], .8, '#8C8892', 'ink', 0);
      h.tips.forEach(p => dot(p, 3, '#2F3C7A')); dot(h.grip, 5);
      label(a + ' > ' + b + ' ' + k.toFixed(2), x, y + 118, 16);
    } });
    const row = [['pen', 'side'], ['pinch', 'side'], ['cup', 'side'], ['point', 'side'], ['grip', 'side'], ['type', 'side'], ['fist', 'side'], ['open', 'palm'], ['fist', 'palm'], ['hold', 'palm'], ['bless', 'palm']];
    row.forEach(([name, view], i) => {
      const x = 95 + i * 173, y = 700, s = 80, o = { key: 'hv' + i, pose: name, view, t, skin: TONES[i % 6], sleeve: { style: SLV[(i + 2) % 8][0], color: SLV[(i + 2) % 8][1], length: .8 } };
      if (name === 'grip') { const g = solve(x, y, s, o).grip; paint(ellPts(g[0], g[1], 13, 13, 12), { wash: '#C9A35A', sw: .6 }); }
      const h = draw(x, y, s, o); dot(h.grip, 4); if (view === 'side') { dot(h.tips[0], 3, '#2F3C7A'); dot(h.tips[1], 3, '#2F3C7A'); }
      label(name + ' / ' + view, x, y + 96, 15);
    });
    pair(170, 1010, 74, { key: 'hp', t, skin: SKIN.sawoTua, sleeve: { style: 'robe', color: '#E7DCBE', length: .7 } }); label('pair', 290, 1040, 15);
    clasp(480, 930, 74, { key: 'hc', t, skin: SKIN.kuning, sleeve: { style: 'shirt', color: '#586F8E', length: 1.2 } }); label('clasp', 480, 1066, 15);
    ['rest', 'open', 'point', 'fist', 'pen', 'pinch', 'hold', 'wave', 'bless', 'cup'].forEach((name, i) => {
      const x = 760 + i * 118; draw(x, 1000, 40, { key: 'hq' + i, pose: name, t, flip: i % 2 > 0, skin: TONES[i % 6], sleeve: { style: SLV[i % 8][0], color: SLV[i % 8][1], length: .8 } }); label(name, x, 1066, 14);
    });
    label('40 px', 690, 960, 15);
  };
  LOOPS.handsmotion.len = 4;
})();
