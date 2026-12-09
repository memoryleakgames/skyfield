// Balls drawn in code, with their spin showing: a band on the ball turns about the real spin axis,
// so curl and backspin read from any camera (owner, 9 Dec 2026). Shared by both looks.
(function () {
  "use strict";
  const W = () => EO.W;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const perp = a => norm(Math.abs(a[2]) < 0.9 ? cross(a, [0, 0, 1]) : cross(a, [1, 0, 0]));
  // rotate v about unit axis k by angle a
  const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), d = dot(k, v); return [0, 1, 2].map(i => v[i] * c + kv[i] * s + k[i] * d * (1 - c)); };

  // Spin axis and how far the ball has turned by time t. Football: it always tumbles end over end, plus any side spin.
  function spin(o, t, football) {
    const d = o && o.dir ? o.dir : [0, 1], back = [d[1], -d[0], 0];
    if (!o || !o.spin) return { axis: football ? back : back, phase: 0, dir: d };
    const s = o.spin, w = add([0, 0, -s.side * 22], mul(back, football ? 15 + s.back * 6 : s.back * 18)), rate = Math.hypot(w[0], w[1], w[2]);
    const axis = rate > 0.01 ? mul(w, 1 / rate) : back, k = 0.2, tt = Math.min(t, s.stop);
    let phase = rate * (1 - Math.exp(-k * tt)) / k;
    if (t > s.stop) { const r2 = rate * Math.exp(-k * s.stop) * 0.35; phase += r2 * (1 - Math.exp(-2 * (t - s.stop))) / 2; }
    return { axis, phase, dir: d };
  }
  // the visible part of a circle on the ball's surface: points c + r(cos a·A + sin a·B)
  function ring(c, r, A, B, lw, col, rr) {
    const w = W(), g = w.V.ctx, eye = w.V.E.pos; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); let on = false;
    for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, n = add(mul(A, Math.cos(a)), mul(B, Math.sin(a))), p = add(c, mul(n, r)), vis = dot(n, [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]]) > 0, q = vis && w.project(p); if (!q) { on = false; continue; } if (on) g.lineTo(q.x, q.y); else { g.moveTo(q.x, q.y); on = true; } }
    g.stroke(); void rr;
  }
  function glow(q, rr, col) { const g = W().V.ctx, gr = g.createRadialGradient(q.x, q.y, rr * 0.6, q.x, q.y, rr * 2.6); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, rr * 2.6, 0, 7); g.fill(); }

  // A round ball. look: { fill, band, edge, glow, alpha, scale }
  function sphere(c, R, o, t, look) {
    const w = W(), q = w.project(c); if (!q) return; const g = w.V.ctx, r = R * (look.scale || 1), rr = r * q.k; g.globalAlpha = look.alpha === undefined ? 1 : look.alpha;
    if (look.glow) glow(q, rr, look.glow);
    g.fillStyle = look.fill; g.beginPath(); g.arc(q.x, q.y, rr, 0, 7); g.fill();
    const s = spin(o, t, false), A = s.axis, U = perp(A), V = cross(A, U);
    for (const m of [0, Math.PI / 2]) { const B = add(mul(U, Math.cos(s.phase + m)), mul(V, Math.sin(s.phase + m))); ring(c, r * 1.001, A, B, Math.max(1.2, rr * (m ? 0.1 : 0.17)), look.band, rr); }
    if (look.edge) { g.strokeStyle = look.edge; g.lineWidth = Math.max(1.5, rr * 0.16); g.beginPath(); g.arc(q.x, q.y, rr, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
  }
  // A football (or the realm's stretched orb): long axis tumbles about the spin axis. Standing on its tee before the kick.
  function ovoid(c, R, o, t, look) {
    const w = W(), q = w.project(c); if (!q) return; const g = w.V.ctx, sc = look.scale || 1, hl = R * 1.45 * sc, r = R * 0.88 * sc, rr = r * q.k;
    const s = spin(o, t, true), long = norm(rot([0, 0, 1], s.axis, o ? s.phase : 0)), tip = w.project(add(c, mul(long, hl)));
    g.globalAlpha = look.alpha === undefined ? 1 : look.alpha; if (look.glow) glow(q, rr * 1.2, look.glow);
    const sx = tip ? tip.x - q.x : 0, sy = tip ? tip.y - q.y : 0, maj = Math.max(rr, Math.hypot(sx, sy)), ang = Math.atan2(sy, sx);
    g.fillStyle = look.fill; g.beginPath(); g.ellipse(q.x, q.y, maj, rr, ang, 0, 7); g.fill();
    // a band round its middle and one near each end: they turn with the ball
    const U = perp(long), V = cross(long, U);
    ring(c, r * 1.01, U, V, Math.max(1.2, rr * 0.18), look.band, rr);
    if (look.ends) for (const e of [-0.62, 0.62]) ring(add(c, mul(long, hl * e)), r * 0.72, U, V, Math.max(1, rr * 0.1), look.ends, rr);
    if (look.edge) { g.strokeStyle = look.edge; g.lineWidth = Math.max(1.5, rr * 0.15); g.beginPath(); g.ellipse(q.x, q.y, maj, rr, ang, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
  }
  // Where the ball is t seconds after the kick (60 points a second); before the kick, at start
  function ballAt(o, t, start) { if (!o) return start; const f = Math.max(0, Math.min(o.pts.length - 1.001, t * 60)), i = Math.floor(f), u = f - i, a = o.pts[i], b = o.pts[Math.min(o.pts.length - 1, i + 1)]; return a.map((v, j) => v + (b[j] - v) * u); }
  EO.BALL = { at: ballAt, spin, sphere, ovoid, rot, norm, cross, add, mul, dot };
})();
