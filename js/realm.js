// The "realm" look (owner idea, 9 Dec 2026): ultra minimal, like a puzzle world. The field is a floating stone island
// in mist, opponents are plain blocks, the target is a thin glowing frame in the air that bursts when you hit it and
// goes dull when you miss. The ball is one glowing orb whose shape follows the sport. 
// Everything that happens after the kick is worked out from t alone, so replays and scrubbing show it exactly.
(function () {
  "use strict";
  const W = () => EO.W, B = () => EO.BALL;
  const PAL = {
    soccer: { skyTop: "#1E2548", skyMid: "#8E79A8", skyLow: "#F0B49A", sun: "#FFE3C4", sea: "#8D7BAA", haze: "#E4D6EA", top: "#F4EEE3", lip: "#D9CDE2", rock: "#5C4E84", deep: "#3B315C", inlay: "#E6DACA", block: "#3A3358", target: "#6FF2CF", deco: "#B7A6CC", decoRock: "#6E5F95" },
    chip: { skyTop: "#2E1B3A", skyMid: "#B9789A", skyLow: "#FFD3A6", sun: "#FFF0D8", sea: "#B48AA8", haze: "#F2DDE8", top: "#F7F1EA", lip: "#EBD5DE", rock: "#7A4F73", deep: "#4E2F4C", inlay: "#EADFD5", block: "#3E2A47", target: "#7FD8FF", deco: "#D5B3C8", decoRock: "#8A6283" },
    bank: { skyTop: "#1B2240", skyMid: "#4E6F8F", skyLow: "#E7C79B", sun: "#FFF1D6", sea: "#6E8299", haze: "#E3DCCF", top: "#F1EEE6", lip: "#DCD5C6", rock: "#5B5F7A", deep: "#363A55", inlay: "#E2DCCD", block: "#2A2D45", target: "#7CF0C9", glass: "#9FD8F0", glassEdge: "#D8F6FF", deco: "#B9B4C4", decoRock: "#6B6E8A" },
    hoop: { skyTop: "#0E1A2E", skyMid: "#2E5A7A", skyLow: "#9BD3D0", sun: "#F2F7FF", sea: "#4F7F93", haze: "#CFE8EA", top: "#EEF3F2", lip: "#CFE0E3", rock: "#3E5D73", deep: "#233A4D", inlay: "#DDE6E6", block: "#1D2E3D", target: "#FFB86B", deco: "#8FB2BF", decoRock: "#4E7286" },
    fg: { skyTop: "#123B55", skyMid: "#6FA6B4", skyLow: "#F5CFA0", sun: "#FFF0CF", sea: "#7FA9A6", haze: "#DCEBE5", top: "#F3F4EC", lip: "#CFE0D8", rock: "#4F7770", deep: "#2F4C48", inlay: "#E0E3D6", block: "#26393F", target: "#FF8E78", deco: "#A9C6BE", decoRock: "#5D857D" }
  };
  const ORB = { fill: "#FFE7A3", band: "#D08A2A", glow: "rgba(255,231,163,0.55)" };
  const LIGHT = [-0.35, -0.55, 0.76];
  const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const mixc = (a, b, u) => { const p = hex(a), q = hex(b); u = Math.max(0, Math.min(1, u)); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * u).toString(16).padStart(2, "0")).join(""); };
  const shade = (c, k) => k >= 0 ? mixc(c, "#FFFFFF", Math.min(1, k)) : mixc(c, "#000000", Math.min(1, -k));
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // A convex solid's faces: back faces skipped, the rest shaded by how they face the light
  function solid(faces, mid, base, alpha) {
    const w = W(), eye = w.V.E.pos, g = w.V.ctx; if (alpha !== undefined) g.globalAlpha = alpha;
    for (const f of faces) {
      const c = f.pts.reduce((s, p) => [s[0] + p[0] / f.pts.length, s[1] + p[1] / f.pts.length, s[2] + p[2] / f.pts.length], [0, 0, 0]);
      let n = norm(cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0]))); if (dot(n, sub(c, mid)) < 0) n = [-n[0], -n[1], -n[2]];
      if (dot(n, sub(eye, c)) <= 0) continue;
      w.poly(f.pts, f.col || shade(base, dot(n, LIGHT) * 0.32 - 0.06));
    }
    g.globalAlpha = 1;
  }
  // A plain block standing at p: sx wide, sy deep, h tall, rolled (radians) about its forward axis, lifted z,
  // and leaned back (pitch, radians: the top tips away from the kicker) about its middle
  function block(p, sx, sy, h, roll, col, alpha, pitch) {
    const c = Math.cos(roll || 0), s = Math.sin(roll || 0), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cz = h / 2;
    const at = (x, y, z) => { const dz = z - cz, rx = x * c - dz * s, rz = x * s + dz * c; return [p[0] + rx, p[1] + y * cp + rz * sp, p[2] + cz - y * sp + rz * cp]; };
    const v = []; for (const z of [0, h]) for (const [x, y] of [[-sx / 2, -sy / 2], [sx / 2, -sy / 2], [sx / 2, sy / 2], [-sx / 2, sy / 2]]) v.push(at(x, y, z));
    const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].map(ix => ({ pts: ix.map(i => v[i]) }));
    F[1].col = shade(col, 0.22); // the lit top
    solid(F, at(0, 0, cz), col, alpha);
  }
  // A floating island: a pale lip, a thick rock body, then rock tapering to a point. Returns the top and the parts to draw.
  function island(x0, x1, y0, y1, z, cols, scale) {
    const k = scale || 1, ch = Math.min(3, (x1 - x0) * 0.2, (y1 - y0) * 0.2), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const top = [[x0 + ch, y0], [x1 - ch, y0], [x1, y0 + ch], [x1, y1 - ch], [x1 - ch, y1], [x0 + ch, y1], [x0, y1 - ch], [x0, y0 + ch]];
    const ring = (inset, dz, wob) => top.map(([x, y], i) => [cx + (x - cx) * inset * (1 + (wob ? (Math.sin(i * 2.3 + x0) * wob) : 0)), cy + (y - cy) * inset * (1 + (wob ? Math.cos(i * 1.7 + y0) * wob : 0)), z - dz * k]);
    const T = ring(1, 0), A = ring(1, 0.45), Bd = ring(0.94, 3.2, 0.02), C = ring(0.62, 6.5, 0.05), tip = [cx + (x1 - x0) * 0.05, cy - (y1 - y0) * 0.04, z - Math.max(11, (x1 - x0) * 0.45) * k];
    const band = (P, Q, col) => Array.from({ length: 8 }, (_, i) => ({ pts: [P[i], P[(i + 1) % 8], Q[(i + 1) % 8], Q[i]], col }));
    const lower = [...band(Bd, C, cols.deep), ...Array.from({ length: 8 }, (_, i) => ({ pts: [C[i], C[(i + 1) % 8], tip], col: cols.deep }))];
    return { T, lip: band(T, A, cols.lip), body: band(A, Bd, cols.rock), lower, mid: [cx, cy, z - 4 * k], foot: [x0, x1, y0, y1] };
  }
  // shade each face by its own color
  function faces(list, mid) { for (const f of list) { const c = f.col; f.col = null; solid([f], mid, c); f.col = c; } }

  function sky(P, T) {
    const w = W(), g = w.V.ctx, E = w.V.E, h = norm([E.f[0], E.f[1], 0]), vz = dot(h, E.f), hy = vz > 0.05 ? E.cy - dot(h, E.u) / vz * E.F : -1e4;
    const gr = g.createLinearGradient(0, Math.min(0, hy - w.V.H), 0, Math.max(hy, 10)); gr.addColorStop(0, P.skyTop); gr.addColorStop(0.6, P.skyMid); gr.addColorStop(1, P.skyLow);
    g.fillStyle = gr; g.fillRect(0, 0, w.V.W, w.V.H);
    const s = w.project([E.pos[0] + 300, E.pos[1] + 900, E.pos[2] + 120]); if (s) { g.globalAlpha = 0.85; g.fillStyle = P.sun; g.beginPath(); g.arc(s.x, s.y, Math.max(18, w.V.H * 0.06), 0, 7); g.fill(); g.globalAlpha = 1; }
    // the sea of mist, then a few far islands drifting in it
    w.poly([[-600, -600, -14], [600, -600, -14], [600, 900, -14], [-600, 900, -14]], P.sea);
    // darker toward the edges of the screen, so the island stands out from the space around it
    const R = Math.hypot(w.V.W, w.V.H) * 0.62, vg = g.createRadialGradient(w.V.W / 2, w.V.H * 0.55, R * 0.25, w.V.W / 2, w.V.H * 0.55, R);
    vg.addColorStop(0, "rgba(12,10,32,0)"); vg.addColorStop(1, "rgba(12,10,32,0.42)"); g.fillStyle = vg; g.fillRect(0, 0, w.V.W, w.V.H);
    void T;
  }
  function decor(P, L, T) {
    const spots = [[-46, L.dist * 0.4, -1.5, 9], [52, L.dist * 0.75, -0.5, 7], [-30, L.dist + 48, 1, 12], [34, -38, -2.5, 8], [-70, L.dist + 10, 2, 6]];
    const w = W(); spots.sort((a, b) => w.depth(b) - w.depth(a));
    for (const [x, y, z, r] of spots) {
      const bob = Math.sin(T * 0.35 + x) * 0.4, I = island(x - r, x + r, y - r * 0.7, y + r * 0.7, z + bob, { lip: P.deco, rock: P.decoRock, deep: shade(P.decoRock, -0.2) }, 0.6);
      faces(I.lower, I.mid); faces(I.body, I.mid); faces(I.lip, I.mid); w.poly(I.T, shade(P.deco, 0.3));
    }
  }
  function mist(P) { const w = W(); w.V.ctx.globalAlpha = 0.3; w.poly([[-600, -600, -5], [600, -600, -5], [600, 900, -5], [-600, 900, -5]], P.haze); w.V.ctx.globalAlpha = 1; }
  // Drifting motes. With wind they stream as streaks across the field, so it's obvious which way and how hard.
  function motes(P, L, T) {
    const w = W(), g = w.V.ctx, span = L.dist + 16, wind = L.wind || 0, sp = 0.4 + Math.abs(wind) * 0.55, dir = Math.sign(wind) || 1, len = Math.min(3.5, Math.abs(wind) * 0.14);
    g.strokeStyle = "#FFFFFF"; g.fillStyle = "#FFFFFF"; g.lineCap = "round";
    for (let i = 0; i < (wind ? 70 : 34); i++) {
      const x = ((hash(i) * 44 + T * sp * dir) % 44 + 44) % 44 - 22 + L.gx * 0.5, y = hash(i + 50) * span - 6, z = 0.4 + hash(i + 90) * 7 + Math.sin(T * 0.8 + i) * 0.2, q = w.project([x, y, z]); if (!q) continue;
      g.globalAlpha = wind ? 0.7 : 0.5;
      if (!len) { g.beginPath(); g.arc(q.x, q.y, Math.max(1, q.k * 0.03), 0, 7); g.fill(); continue; }
      const e = w.project([x - dir * len, y, z]); if (!e) continue; g.lineWidth = Math.max(1.5, q.k * 0.05); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(q.x, q.y); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // Wind chevrons floating above the target: they point and flow with the wind, one per 6 mph or so
  function windSign(P, L, T, gx, z) {
    const wind = L.wind || 0; if (!wind) return; const w = W(), d = Math.sign(wind), n = Math.min(5, 1 + Math.floor(Math.abs(wind) / 6)), Y = L.dist, s = 0.75, flow = (T * (0.8 + Math.abs(wind) * 0.05)) % 1;
    for (let i = 0; i < n; i++) {
      const x = gx + d * ((i - (n - 1) / 2) * 1.3 + flow * 1.3), fade = i === n - 1 ? 1 - flow : i === 0 ? Math.min(1, flow * 2 + 0.3) : 1;
      w.V.ctx.globalAlpha = 0.9 * fade;
      w.poly([[x - d * s, Y, z + s], [x, Y, z], [x - d * s, Y, z - s], [x - d * s * 0.55, Y, z - s], [x + d * s * 0.45, Y, z], [x - d * s * 0.55, Y, z + s]], P.target);
    }
    w.V.ctx.globalAlpha = 1;
  }
  function field(P, L, T, wide) {
    const w = W(), x0 = Math.min(-wide, L.gx - wide), x1 = Math.max(wide, L.gx + wide), y0 = -9, y1 = L.dist + 7;
    sky(P, T);
    const I = island(x0, x1, y0, y1, 0, P, 1);
    // the island's shadow on the sea of mist, far below
    w.V.ctx.globalAlpha = 0.16; w.poly(I.T.map(p => [p[0] + 6, p[1] + 9, -13.9]), "#140F28"); w.V.ctx.globalAlpha = 1;
    decor(P, L, T);
    faces(I.lower, I.mid); mist(P); faces(I.body, I.mid); faces(I.lip, I.mid);
    w.poly(I.T, P.top);
    // a bright rim round the edge, faint inlaid tiles and a lane toward the target
    const g = w.V.ctx; for (let i = 0; i < 8; i++) w.line(I.T[i], I.T[(i + 1) % 8], 0.08, "rgba(255,255,255,0.8)");
    for (let y = -6; y < y1 - 1; y += 3) w.chalk([x0 + 1.5, y, 0], [x1 - 1.5, y, 0], 0.05, "rgba(0,0,0,0.05)");
    for (let x = Math.ceil(x0 / 3) * 3; x < x1 - 1; x += 3) w.chalk([x, y0 + 1.5, 0], [x, y1 - 1.5, 0], 0.05, "rgba(0,0,0,0.05)");
    w.chalk([0, 0, 0], [L.gx, L.dist, 0], 0.9, P.inlay);
    w.poly(Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * 6.283) * 0.55, Math.sin(i / 16 * 6.283) * 0.55, 0.003]), shade(P.inlay, -0.06));
    void g;
  }

  // ---------- The target: a thin frame in the air ----------
  // corners in the plane y = Y; x from a to b, z from lo to hi
  // open: no top edge; the sides fade out upward instead (the field goal's uprights, which go on forever)
  function frame(a, b, Y, lo, hi, col, lw, alpha, fill, open) {
    const w = W(), g = w.V.ctx, C = [[a, Y, lo], [b, Y, lo], [b, Y, hi], [a, Y, hi]], A = alpha === undefined ? 1 : alpha, E = open ? [0, 1, 3] : [0, 1, 2, 3];
    if (fill) { g.globalAlpha = fill; w.poly(C, col); if (open) for (let k = 0; k < 4; k++) { g.globalAlpha = fill * (1 - (k + 1) / 5); w.poly([[a, Y, hi + k * 1.2], [b, Y, hi + k * 1.2], [b, Y, hi + (k + 1) * 1.2], [a, Y, hi + (k + 1) * 1.2]], col); } }
    g.globalAlpha = A;
    for (const i of E) w.line(C[i], C[(i + 1) % 4], lw * 1.9, "rgba(20,20,40,0.55)");
    for (const i of E) w.line(C[i], C[(i + 1) % 4], lw, col);
    if (open) for (let k = 0; k < 6; k++) { g.globalAlpha = A * (1 - (k + 1) / 7); for (const x of [a, b]) w.line([x, Y, hi + k * 0.8], [x, Y, hi + (k + 1) * 0.8], lw, col); }
    g.globalAlpha = 1;
  }
  function pennants(a, b, Y, hi, wind, col, T) {
    const w = W(), d = Math.sign(wind), len = 0.5 + Math.abs(wind) * 0.07, flap = Math.sin(T * 8) * 0.1 * Math.min(1, Math.abs(wind) / 8);
    if (!wind) return; // no wind, no pennants (owner, 9 Dec 2026: the limp ones read as glitches)
    for (const x of [a, b]) { w.poly([[x, Y, hi + 0.02], [x + d * len, Y + flap, hi + 0.32], [x, Y, hi + 0.62]], col); }
  }
  function target(P, L, o, t, T, gx, lo, hi, ok, hitAt) {
    const w = W(), Y = L.dist, a = gx - L.w, b = gx + L.w, done = o && t > o.when - 0.02;
    w.V.ctx.globalAlpha = 0.1; w.poly([[a, Y - 0.25, 0.004], [b, Y - 0.25, 0.004], [b, Y + 0.25, 0.004], [a, Y + 0.25, 0.004]], "#000"); w.V.ctx.globalAlpha = 1;
    windSign(P, L, T, gx, lo > 1 ? lo - 1.25 : hi + 1.1);
    const open = L.sport === "fg";
    if (!done) { const pulse = 0.08 + 0.04 * Math.sin(T * 2.4); frame(a, b, Y, lo, hi, P.target, 0.07, 1, pulse, open); pennants(a, b, Y, hi, L.wind, P.target, T); return; }
    if (ok) {
      // it bursts: a bright flash, rings racing outward in the frame's plane, then the frame settles back glowing
      const u = Math.max(0, t - hitAt), cz = (lo + hi) / 2;
      frame(a, b, Y, lo, hi, mixc("#FFFFFF", P.target, Math.min(1, u * 2.5)), 0.07 + 0.08 * Math.exp(-u * 5), 1, 0.55 * Math.exp(-u * 3) + 0.1, open);
      for (const k of [0, 0.18]) { const v = u - k; if (v <= 0 || v > 1.1) continue; const s = 1 + v * 1.6; frame(gx - L.w * s, gx + L.w * s, Y, cz - (cz - lo) * s, cz + (hi - cz) * s, P.target, 0.05, 1 - v / 1.1, 0, open); }
      pennants(a, b, Y, hi, L.wind, P.target, T); return;
    }
    // a miss: the frame shivers, goes dull and sags a little
    const u = Math.max(0, t - o.when + 0.02), dull = mixc(P.target, "#8C8A9E", Math.min(1, u * 2.2)), sh = 0.18 * Math.sin(u * 22) * Math.exp(-u * 3.5), sag = 0.25 * (1 - Math.exp(-u * 2.5));
    frame(a + sh, b + sh, Y, lo - sag, hi - sag * 1.2, dull, 0.06, 1 - 0.35 * Math.min(1, u), 0.05, open);
    pennants(a + sh, b + sh, Y, hi - sag * 1.2, L.wind, dull, T);
  }
  // A burst of square motes when the orb goes through (deterministic, so replays match)
  function burst(c, u, cols) {
    if (u < 0 || u > 1.4) return; const w = W(), g = w.V.ctx;
    for (let i = 0; i < 64; i++) {
      const th = hash(i) * 6.283, ph = Math.acos(2 * hash(i + 7) - 1), sp = 3 + hash(i + 13) * 7, d = [Math.sin(ph) * Math.cos(th), Math.abs(Math.cos(ph)) * 0.6 + 0.2, Math.sin(ph) * Math.sin(th)];
      const k = sp * u * (1 - u * 0.35), p = [c[0] + d[0] * k, c[1] + d[1] * k, c[2] + d[2] * k - 1.6 * u * u], q = w.project(p); if (!q) continue;
      const s = Math.max(1.5, q.k * 0.15 * (1 - u / 1.4)), r = u * 9 + i; g.globalAlpha = Math.min(1, 1.6 - u * 1.15); g.fillStyle = cols[i % cols.length];
      g.save(); g.translate(q.x, q.y); g.rotate(r); g.fillRect(-s, -s, s * 2, s * 2); g.restore();
    }
    g.globalAlpha = 1;
  }
  // A dull puff where a miss ends
  function puff(c, u) {
    if (u < 0 || u > 1.6) return; const w = W(), g = w.V.ctx;
    for (let i = 0; i < 14; i++) { const a = hash(i + 3) * 6.283, k = 0.3 + u * (0.6 + hash(i) * 0.8), q = w.project([c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k * 0.4, c[2] + u * 0.5 * hash(i + 9)]); if (!q) continue; g.globalAlpha = 0.45 * (1 - u / 1.6); g.fillStyle = "#9A97AC"; g.beginPath(); g.arc(q.x, q.y, Math.max(1.5, q.k * 0.08 * (1 + u)), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }

  // Struck by the orb: the block is shoved back a little, leans and springs upright, and lights up in the orb's color
  function struck(u, dir) {
    if (u < 0) return { dx: 0, dy: 0, pitch: 0, glow: 0 };
    const push = 0.38 * (1 - Math.exp(-u * 7)), lean = 0.32 * Math.exp(-u * 3.2) * Math.sin(Math.min(u * 9, Math.PI / 2 + u * 6));
    return { dx: dir[0] * push, dy: dir[1] * push, pitch: lean, glow: Math.exp(-u * 3) };
  }
  const lit = (col, k) => k > 0.01 ? mixc(col, ORB.fill, 0.75 * k) : col;
  // An energy splash where the orb strikes: a bright core, a ring racing out and short sparks (deterministic for replays)
  function zap(c, u) {
    if (u < 0 || u > 0.9) return; const w = W(), g = w.V.ctx, q = w.project(c); if (!q) return; const f = 1 - u / 0.9;
    g.save(); g.globalCompositeOperation = "lighter";
    const r = q.k * (0.25 + 0.9 * Math.sqrt(u)), gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    gr.addColorStop(0, "rgba(255,248,220," + (0.95 * f) + ")"); gr.addColorStop(0.35, "rgba(255,231,163," + (0.6 * f) + ")"); gr.addColorStop(1, "rgba(255,231,163,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,240,200," + f + ")"; g.lineWidth = Math.max(1.5, q.k * 0.05 * f); g.beginPath(); g.arc(q.x, q.y, q.k * (0.15 + 1.5 * u), 0, 7); g.stroke();
    g.lineCap = "round";
    for (let i = 0; i < 12; i++) { const a = hash(i + 21) * 6.283, d0 = q.k * (0.15 + 1.2 * u), d1 = d0 + q.k * 0.3 * f * (0.5 + hash(i + 4)); g.beginPath(); g.moveTo(q.x + Math.cos(a) * d0, q.y + Math.sin(a) * d0); g.lineTo(q.x + Math.cos(a) * d1, q.y + Math.sin(a) * d1); g.stroke(); }
    g.restore();
  }

  // The orb: hidden once it's gone through the frame; after a miss it dims and shrinks
  function orb(o, t, b, R, ok, hitAt, oval) {
    const w = W(), g = w.V.ctx; if (o && ok && t > hitAt + 0.02) return;
    const miss = o && !ok && t > o.when, u = miss ? Math.min(1, (t - o.when) * 1.5) : 0;
    // a soft trail
    if (o && t > 0) for (let i = 8; i > 0; i--) { const v = t - i * 0.03; if (v < 0) continue; const q = w.project(EO.BALL.at(o, v, b)); if (!q) continue; g.globalAlpha = 0.22 * (1 - i / 9) * (1 - u); g.fillStyle = ORB.fill; g.beginPath(); g.arc(q.x, q.y, R * q.k * (1 - i / 12), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const look = { fill: miss ? mixc(ORB.fill, "#A9A6B8", u) : ORB.fill, band: miss ? mixc(ORB.band, "#77748A", u) : ORB.band, glow: miss ? null : ORB.glow, scale: 1 - 0.3 * u };
    if (oval) B().ovoid(b, R, o, t, look); else B().sphere(b, R, o, t, look);
  }
  const at = (o, t) => EO.BALL.at(o, t, null);

  // ---------- Free kick ----------
  function soccer(st) {
    const { L, o, t, T, sp } = st, w = W(), P = PAL.soccer, start = [0, 0, sp.R], b = EO.BALL.at(o, t, start), gx = o ? o.gX(t) : L.gx + EO.slide(L, T), Y = L.dist;
    field(P, L, T, 16); motes(P, L, T);
    const ok = o && o.result === "goal", hitAt = ok && o.cross ? o.cross.t : 99, done = o && t > o.when;
    const dir = o && o.dir ? o.dir : [0, 1], hitOf = m => { const i = o ? o.hits.indexOf(m) : -1; return i < 0 ? null : o.hitAt[i]; };
    for (const m of L.wall) { const h = hitOf(m), r = struck(h ? t - h.t : -1, dir); w.shadow([m.x + r.dx, m.y + r.dy], 0.4, 0.16 / (1 + sp.jumpZ(L, m, o ? t : 0) * 2)); }
    const KY = Y - 0.25, kp = keepPose(o, t, gx, L), kx = kp.x; w.shadow([kx, KY + kp.dy], 0.5 + 0.4 * kp.u, 0.16); w.shadow([b[0], b[1]], sp.R * (1.2 - Math.min(0.6, b[2] * 0.12)), 0.2);
    const items = [];
    items.push({ d: w.depth([gx, Y + 0.3, 1]), f: () => target(P, L, o, t, T, gx, 0, L.h, ok, hitAt) });
    const [ww, wd, wh] = sp.BOX.wall;
    for (const m of L.wall) {
      const z = o ? sp.jumpZ(L, m, t) : 0, h = hitOf(m), r = struck(h ? t - h.t : -1, dir), bow = ok && done ? ease((t - o.when) * 2.5) : 0;
      items.push({ d: w.depth([m.x, m.y, 1]), f: () => block([m.x + r.dx, m.y + r.dy, z], ww, wd, wh - 0.35 * bow, 0, lit(P.block, r.glow), undefined, r.pitch) });
      if (h) items.push({ d: w.depth(h.p) - 0.1, f: () => zap(h.p, t - h.t) });
    }
    items.push({ d: w.depth([kx, KY, 1]), f: () => block([kx, KY + kp.dy, kp.z - sp.BOX.keep[2] / 2], sp.BOX.keep[0], sp.BOX.keep[1], sp.BOX.keep[2], kp.roll, lit(P.block, kp.glow), undefined, kp.pitch) });
    if (o && o.save) items.push({ d: w.depth(o.save.p) - 0.1, f: () => zap(o.save.p, t - o.save.t) });
    items.push({ d: w.depth(b) - 0.05, f: () => orb(o, t, b, sp.R, ok, hitAt, false) });
    items.sort((p, q) => q.d - p.d).forEach(i => i.f());
    if (ok && o.cross) burst([o.cross.x, Y, o.cross.z], t - hitAt, [P.target, ORB.fill, "#FFFFFF"]);
    if (o && !ok && !o.save && !o.hits.length) puff(at(o, Math.min(o.when, o.spin ? Math.min(o.spin.stop + 0.05, o.when) : o.when)), t - o.when);
    return b;
  }
  // The keeper as the physics has him (the same box the ball is tested against); after a save he's shoved back and lit up
  function keepPose(o, t, gx, L) {
    if (!o) return { x: gx + L.keep.off, z: EO.SPORTS.soccer.BOX.keep[2] / 2, roll: 0, u: 0, dy: 0, pitch: 0, glow: 0 };
    const q = o.keeperPose(o.save ? Math.min(t, o.save.t) : t), r = struck(o.save ? t - o.save.t : -1, o.dir || [0, 1]);
    return { x: q.x + r.dx, z: q.z, roll: q.roll, u: q.u, dy: r.dy, pitch: r.pitch, glow: r.glow };
  }
  const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

  // ---------- Field goal ----------
  function fg(st) {
    const { L, o, t, T, sp } = st, w = W(), P = PAL.fg, FGc = sp.FG, start = [0, 0, FGc.start], b = EO.BALL.at(o, t, start), gx = o ? o.gX(t) : L.gx + EO.slide(L, T), Y = L.dist;
    field(P, L, T, 20); motes(P, L, T);
    const ok = o && o.result === "good", hitAt = ok && o.cross ? o.cross.t : 99;
    const dir = o && o.dir ? o.dir : [0, 1], hitOf = m => { const i = o ? o.hits.indexOf(m) : -1; return i < 0 ? null : o.hitAt[i]; };
    for (const m of L.rush) { const h = hitOf(m), r = struck(h ? t - h.t : -1, dir); w.shadow([m.x + r.dx, m.y + r.dy], 0.42, 0.16); }
    w.shadow([b[0], b[1]], sp.R * (1.3 - Math.min(0.6, b[2] * 0.1)), 0.2);
    const items = [];
    items.push({ d: w.depth([gx, Y, 6]), f: () => target(P, L, o, t, T, gx, FGc.bar, FGc.top9, ok, hitAt) });
    const [rw, rd] = sp.BOX.rush;
    for (const m of L.rush) {
      const z = o ? sp.rushZ(L, m, t) : 0, bh = sp.rushH(o ? t : 0), h = hitOf(m), r = struck(h ? t - h.t : -1, dir);
      items.push({ d: w.depth([m.x, m.y, 1]), f: () => block([m.x + r.dx, m.y + r.dy, z], rw, rd, bh, 0, lit(P.block, r.glow), undefined, r.pitch) });
      if (h) items.push({ d: w.depth(h.p) - 0.1, f: () => zap(h.p, t - h.t) });
    }
    if (!o) items.push({ d: w.depth([0, 0, 0]) + 0.01, f: () => { block([0, 0, 0], 0.12, 0.12, 0.14, 0, P.block); } });
    items.push({ d: w.depth(b) - 0.05, f: () => orb(o, t, b, sp.R, ok, hitAt, true) });
    items.sort((p, q) => q.d - p.d).forEach(i => i.f());
    if (ok && o.cross) burst([o.gX(o.cross.t) + o.cross.dx, Y, o.cross.z], t - hitAt, [P.target, ORB.fill, "#FFFFFF"]);
    if (o && !ok && !o.hits.length) puff(at(o, o.spin ? Math.min(o.spin.stop + 0.05, o.when) : o.when), t - o.when);
    return b;
  }

  // ---------- Two islands: the tee and a small one ahead (chip shot, hoop) ----------
  // Draws sky, both islands (decorating the small one's top with padTop), wind, motes and the orb's shadow.
  // Returns the depth-sorted items list with the floating blocks and the orb already in it.
  function isles(st, P, gx, padTop, windZ, ok) {
    const { L, o, t, T, sp } = st, w = W(), g = w.V.ctx, b = B().at(o, t, [0, 0, sp.R]), Y = L.dist, Hh = L.h, A = L.a;
    sky(P, T);
    const home = island(L.home.x0, L.home.x1, L.home.y0, L.home.y1, 0, P, 1), pad = island(gx - A, gx + A, Y - A, Y + A, Hh, P, 0.45);
    g.globalAlpha = 0.16; for (const I of [home, pad]) w.poly(I.T.map(p => [p[0] + 6, p[1] + 9, -13.9]), "#140F28"); g.globalAlpha = 1;
    decor(P, L, T);
    const both = [home, pad].sort((p, q) => w.depth(q.mid) - w.depth(p.mid));
    for (const I of both) faces(I.lower, I.mid);
    mist(P);
    for (const I of both) {
      faces(I.body, I.mid); faces(I.lip, I.mid); w.poly(I.T, P.top);
      for (let i = 0; i < 8; i++) w.line(I.T[i], I.T[(i + 1) % 8], 0.08, "rgba(255,255,255,0.8)");
      if (I === home) { w.chalk([0, 0, 0], [gx * L.home.y1 / Y, L.home.y1, 0], 0.9, P.inlay); w.poly(Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * 6.283) * 0.55, Math.sin(i / 16 * 6.283) * 0.55, 0.003]), shade(P.inlay, -0.06)); }
      else if (padTop) padTop();
    }
    windSign(P, L, T, gx, windZ);
    motes(P, L, T);
    // the orb's shadow on whichever stone is under it
    const on = EO.SPORTS.chip.onOct, under = on(b[0], b[1], { x0: gx - A, x1: gx + A, y0: Y - A, y1: Y + A }) ? Hh : on(b[0], b[1], L.home) ? 0 : null;
    if (under !== null && b[2] > under - 0.1) w.shadow([b[0], b[1], under + 0.005], sp.R * (1.2 - Math.min(0.6, (b[2] - under) * 0.12)), 0.2);
    const items = [], dir = o && o.dir ? o.dir : [0, 1];
    for (const m of L.float) {
      const i = o ? o.hits.indexOf(m) : -1, h = i < 0 ? null : o.hitAt[i], r = struck(h ? t - h.t : -1, dir), z = EO.SPORTS.chip.floatZ(m, T);
      items.push({ d: w.depth([m.x, m.y, z]), f: () => block([m.x + r.dx, m.y + r.dy, z - 0.45], 0.9, 0.9, 0.9, 0, lit(P.block, r.glow), undefined, r.pitch) });
      if (h) items.push({ d: w.depth(h.p) - 0.1, f: () => zap(h.p, t - h.t) });
    }
    // Once the orb drops below an island's top on the far side of it, the rock hides it (owner: disappearing is fine)
    const dB = w.depth(b), behindPad = b[2] < Hh - 0.05 && b[1] > Y - A && dB > w.depth([gx, Y, Hh]);
    const behindHome = b[2] < -0.05 && b[1] < L.home.y1 + 0.5 && dB > w.depth([0, (L.home.y0 + L.home.y1) / 2, 0]);
    if (!behindPad && !behindHome) items.push({ d: dB - 0.05, f: () => orb(o, t, b, sp.R, ok, 99, false) });
    return { items, b };
  }

  // ---------- Chip shot ----------
  // The tee island and a small target island floating ahead; land the orb on it and keep it there
  function chip(st) {
    const { L, o, t, T } = st, P = PAL.chip, gx = o ? o.gX(t) : L.gx + EO.slide(L, T);
    const ok = o && o.result === "on", done = o && t > o.when, miss = o && !ok && done;
    const { items, b } = isles(st, P, gx, () => padMarks(P, L, o, t, T, gx, ok && done, miss), L.h + 2.4, ok);
    items.sort((p, q) => q.d - p.d).forEach(i => i.f());
    if (ok) burst(at(o, o.when), t - o.when, [P.target, ORB.fill, "#FFFFFF"]);
    if (miss && !o.hits.length) puff(at(o, o.when), t - o.when);
    return b;
  }

  // ---------- Hoop ----------
  // A flat glowing ring floating over a small island: drop the orb down through it. The ring is the physics' circle.
  function hoop(st) {
    const { L, o, t, T, sp } = st, w = W(), g = w.V.ctx, P = PAL.hoop, gx = o ? o.gX(t) : L.gx + EO.slide(L, T), Y = L.dist, Z = L.z, rr = L.rr;
    const ok = o && o.result === "in", done = o && t > o.when, miss = o && !ok && done, u = done ? t - o.when : -1;
    const ringPts = (r, z, n) => Array.from({ length: n }, (_, i) => [gx + Math.cos(i / n * 6.283) * r, Y + Math.sin(i / n * 6.283) * r, z]);
    // a soft shadow of the ring on the island below, so you can judge where it is
    const { items, b } = isles(st, P, gx, () => { g.globalAlpha = 0.14; w.poly(ringPts(rr + 0.07, L.h + 0.005, 32), "#0A1420"); w.poly(ringPts(rr - 0.07, L.h + 0.006, 32), P.top); g.globalAlpha = 1; }, Z + 1.6, ok);
    let col = P.target, lw = sp.TUBE * 2, glow = 0.1 + 0.04 * Math.sin(T * 2.4);
    if (ok && done) { col = mixc("#FFFFFF", P.target, Math.min(1, u * 2.5)); lw += 0.1 * Math.exp(-u * 5); glow = 0.45 * Math.exp(-u * 3) + 0.12; }
    if (miss) { col = mixc(P.target, "#8C8A9E", Math.min(1, u * 2.2)); glow = 0.04; }
    const C = ringPts(rr, Z, 40), dc = w.depth([gx, Y, Z]);
    const half = (far) => () => { for (let i = 0; i < 40; i++) { const a = C[i], c = C[(i + 1) % 40], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Z]; if ((w.depth(m) > dc) !== far) continue; w.line(a, c, lw * 1.8, "rgba(10,20,32,0.5)"); w.line(a, c, lw, col); } };
    items.push({ d: dc + rr * 0.5, f: () => { g.globalAlpha = glow; w.poly(C, P.target); g.globalAlpha = 1; half(true)(); } });
    items.push({ d: dc - rr * 0.5, f: half(false) });
    if (ok && done) for (const k of [0, 0.18]) { const v = u - k; if (v <= 0 || v > 1.1) continue; const Q = ringPts(rr * (1 + v * 1.6), Z, 40); items.push({ d: dc - rr, f: () => { g.globalAlpha = 1 - v / 1.1; for (let i = 0; i < 40; i++) w.line(Q[i], Q[(i + 1) % 40], 0.06, P.target); g.globalAlpha = 1; } }); }
    items.sort((p, q) => q.d - p.d).forEach(i => i.f());
    if (ok && o.cross) burst([o.cross.x, o.cross.y, Z], t - o.cross.t, [P.target, ORB.fill, "#FFFFFF"]);
    if (miss && !o.hits.length) puff(at(o, o.when), u);
    return b;
  }
  // ---------- Bank shot ----------
  // A tall monolith blocks the straight line; bounce the orb off the floating glass panel into the frame
  function bank(st) {
    const { L, o, t, T, sp } = st, w = W(), g = w.V.ctx, P = PAL.bank, b = EO.BALL.at(o, t, [0, 0, sp.R]), gx = o ? o.gX(t) : L.gx + EO.slide(L, T), Y = L.dist, B = L.block;
    field(P, L, T, Math.max(16, Math.abs(L.panel.x) + 6)); motes(P, L, T);
    const ok = o && o.result === "goal", hitAt = ok && o.cross ? o.cross.t : 99, dir = o && o.dir ? o.dir : [0, 1];
    const q = sp.panelAt(L, o ? o.T0 + t : T), PW = L.panel.w / 2, PH = L.panel.h / 2;
    const hB = o && o.hits.length ? o.hitAt[0] : null, rB = struck(hB ? t - hB.t : -1, dir);
    w.shadow([B.x, B.y], B.hw * 1.1, 0.14); w.shadow([q.c[0], q.c[1]], PW * 0.8, 0.1 / (1 + q.c[2] * 0.3)); w.shadow([b[0], b[1]], sp.R * (1.2 - Math.min(0.6, b[2] * 0.12)), 0.2);
    const items = [];
    items.push({ d: w.depth([gx, Y + 0.3, 1]), f: () => target(P, L, o, t, T, gx, L.z0, L.z0 + L.h, ok, hitAt) });
    items.push({ d: w.depth([B.x, B.y, B.h / 2]), f: () => block([B.x + rB.dx * 0.4, B.y + rB.dy * 0.4, 0], B.hw * 2, B.hd * 2, B.h, 0, lit(P.block, rB.glow), undefined, rB.pitch * 0.3) });
    if (hB) items.push({ d: w.depth(hB.p) - 0.1, f: () => zap(hB.p, t - hB.t) });
    // the panel: tinted glass with a bright edge; it flashes when the orb banks off it
    const u = o && o.bank && t > o.bank.t ? t - o.bank.t : -1, flash = u >= 0 ? Math.exp(-u * 4) : 0;
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [q.c[0] + q.t[0] * PW * i, q.c[1] + q.t[1] * PW * i, q.c[2] + PH * j]);
    items.push({ d: w.depth(q.c), f: () => {
      g.globalAlpha = 0.28 + 0.4 * flash; w.poly(C, flash > 0.05 ? mixc(P.target, "#FFFFFF", flash) : P.glass); g.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { w.line(C[i], C[(i + 1) % 4], 0.12, "rgba(10,20,40,0.45)"); w.line(C[i], C[(i + 1) % 4], 0.06, mixc(P.glassEdge, "#FFFFFF", flash)); }
      w.line([q.c[0] - q.t[0] * PW * 0.6, q.c[1] - q.t[1] * PW * 0.6, q.c[2] + PH * 0.55], [q.c[0] - q.t[0] * PW * 0.2, q.c[1] - q.t[1] * PW * 0.2, q.c[2] + PH * 0.85], 0.05, "rgba(255,255,255,0.6)");
      if (u >= 0 && u < 0.6) zap(o.bank.p, u);
    } });
    items.push({ d: w.depth(b) - 0.05, f: () => orb(o, t, b, sp.R, ok, hitAt, false) });
    items.sort((p, q2) => q2.d - p.d).forEach(i => i.f());
    // the frame shows faintly through the monolith, so you always know where it is
    if (!(o && t > o.when)) frame(gx - L.w, gx + L.w, Y, L.z0, L.z0 + L.h, P.target, 0.05, 0.35);
    if (ok && o.cross) burst([o.cross.x, Y, o.cross.z], t - hitAt, [P.target, ORB.fill, "#FFFFFF"]);
    if (o && !ok && !o.hits.length && t > o.when) puff(at(o, o.when), t - o.when);
    return b;
  }
  // The target marks on the small island: a glowing ring just inside its edge and a small center spot (+1).
  // Idle it breathes; when the orb settles it flashes and rings race out; on a miss it goes dull.
  function padMarks(P, L, o, t, T, gx, ok, miss) {
    const w = W(), A = L.a, Y = L.dist, z = L.h + 0.01, ring = (r, n) => Array.from({ length: n }, (_, i) => [gx + Math.cos(i / n * 6.283) * r, Y + Math.sin(i / n * 6.283) * r, z]);
    const oct = (k) => { const ch = Math.min(3, A * 0.4), q = [[-A + ch, -A], [A - ch, -A], [A, -A + ch], [A, A - ch], [A - ch, A], [-A + ch, A], [-A, A - ch], [-A, -A + ch]]; return q.map(([x, y]) => [gx + x * k, Y + y * k, z]); };
    const u = ok ? t - o.when : miss ? t - o.when : -1;
    let col = P.target, lw = 0.08, glow = 0.1 + 0.05 * Math.sin(T * 2.4);
    if (ok) { col = mixc("#FFFFFF", P.target, Math.min(1, u * 2.5)); lw = 0.08 + 0.1 * Math.exp(-u * 5); glow = 0.4 * Math.exp(-u * 3) + 0.12; }
    if (miss) { col = mixc(P.target, "#8C8A9E", Math.min(1, u * 2.2)); glow = 0.04; }
    const O = oct(0.86), g = w.V.ctx;
    g.globalAlpha = glow; w.poly(O, P.target); g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) w.line(O[i], O[(i + 1) % 8], lw, col);
    w.poly(ring(A * 0.3, 20), col); w.poly(ring(A * 0.3 - 0.07, 20), shade(P.top, -0.02)); w.poly(ring(0.12, 10), col);
    if (ok) for (const k of [0, 0.18]) { const v = u - k; if (v <= 0 || v > 1.1) continue; const Q = oct(0.86 + v * 1.4); g.globalAlpha = 1 - v / 1.1; for (let i = 0; i < 8; i++) w.line(Q[i], Q[(i + 1) % 8], 0.06, P.target); g.globalAlpha = 1; }
  }

  EO.REALM = { soccer, fg, chip, hoop, bank, PAL };
})();
