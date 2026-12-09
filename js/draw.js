// Drawing each sport's world: the field, the target, the players and the ball. Everything sorted far to near.
(function () {
  "use strict";
  const INK = "#1E2328", PAPER = "#FAF7F0", SUN = "#FFC845";
  const W = () => EO.W, F = () => EO.FIG;

  // Where the ball is t seconds after the kick (60 points a second)
  function ballAt(o, t, start) { if (!o) return start; const f = Math.max(0, Math.min(o.pts.length - 1.001, t * 60)), i = Math.floor(f), u = f - i, a = o.pts[i], b = o.pts[Math.min(o.pts.length - 1, i + 1)]; return a.map((v, j) => v + (b[j] - v) * u); }

  function ghosts(o, t, start, r) { // a faint trail behind the ball in flight
    if (!o || t <= 0) return; const g = W().V.ctx;
    for (let i = 10; i > 0; i--) { const v = t - i * 0.025; if (v < 0) continue; const q = W().project(ballAt(o, v, start)); if (!q) continue; g.globalAlpha = 0.18 * (1 - i / 11); g.fillStyle = PAPER; g.beginPath(); g.arc(q.x, q.y, r * q.k * (1 - i / 14), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  function soccerBall(b, t, r) {
    const q = W().project(b); if (!q) return; const g = W().V.ctx, rr = r * q.k; g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = Math.max(1.5, rr * 0.2); g.beginPath(); g.arc(q.x, q.y, rr, 0, 7); g.fill(); g.stroke();
    const a = t * 14; g.fillStyle = INK; g.beginPath(); g.arc(q.x + Math.cos(a) * rr * 0.35, q.y + Math.sin(a) * rr * 0.2, rr * 0.32, 0, 7); g.fill();
  }
  function football(b, t, r, flying) {
    const q = W().project(b); if (!q) return; const g = W().V.ctx, rr = r * q.k, turn = flying ? t * 11 : 0, squash = 0.62 + 0.38 * Math.abs(Math.cos(turn));
    g.save(); g.translate(q.x, q.y); g.rotate(flying ? 0.35 * Math.sin(t * 3) : -0.15); g.fillStyle = "#8A4B2A"; g.strokeStyle = INK; g.lineWidth = Math.max(1.5, rr * 0.18);
    g.beginPath(); g.ellipse(0, 0, rr * 0.8, rr * 1.25 * squash, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = PAPER; g.lineWidth = Math.max(1, rr * 0.12); g.beginPath(); g.moveTo(0, -rr * 0.5 * squash); g.lineTo(0, rr * 0.5 * squash); g.stroke(); g.restore();
  }

  // ---------- Free kick ----------
  function soccer(st) {
    const { L, o, t, T, sp } = st, w = W(), b = ballAt(o, t, [0, 0, sp.R]), gx = o ? o.gX(t) : L.gx + EO.slide(L, T), line = sp.line;
    w.ground(sp.sky, sp.turf, sp.stripe);
    const c = L.gx, Y = L.dist;
    for (const [a, z] of [[[c - 40, Y], [c + 40, Y]], [[c - 20.16, Y], [c - 20.16, Y - 16.5]], [[c + 20.16, Y], [c + 20.16, Y - 16.5]], [[c - 20.16, Y - 16.5], [c + 20.16, Y - 16.5]], [[c - 9.16, Y], [c - 9.16, Y - 5.5]], [[c + 9.16, Y], [c + 9.16, Y - 5.5]], [[c - 9.16, Y - 5.5], [c + 9.16, Y - 5.5]]]) w.chalk([a[0], a[1], 0], [z[0], z[1], 0], 0.12, line);
    w.poly(Array.from({ length: 12 }, (_, i) => [c + Math.cos(i / 1.91) * 0.15, Y - 11 + Math.sin(i / 1.91) * 0.15, 0.003]), line);
    // shadows on the grass
    for (const m of L.wall) w.shadow([m.x, m.y], 0.36, 0.18 / (1 + sp.jumpZ(L, m, o ? t : 0) * 2));
    const K = o ? o.K : null, kx = o ? o.keeperX(Math.min(t, o.save ? o.save.t : 99)) : gx + L.keep.off, KY = Y - 0.25; w.shadow([kx, KY], 0.4, 0.18); w.shadow([b[0], b[1]], sp.R * (1.3 - Math.min(0.6, b[2] * 0.12)), 0.22);
    const items = [];
    items.push({ d: w.depth([gx, Y + 0.6, 1]), f: () => goal(gx, L, line) });
    const done = o && t > o.when, scored = done && o.result === "goal";
    for (const m of L.wall) { const z = o ? sp.jumpZ(L, m, t) : 0, hit = o && o.hits.includes(m) && t > 0.2; items.push({ d: w.depth([m.x, m.y, 1]), f: () => F().figure([m.x, m.y, 0], { key: m, pose: scored ? "hips" : z > 0.04 ? "jump" : "wall", lift: z, gap: sp.turf, tilt: hit && !scored && t < 1.2 ? Math.sin(t * 9) * 0.12 : 0 }) }); }
    items.push({ d: w.depth([kx, KY, 1]), f: () => keeper(o, t, kx, KY, sp, L) });
    items.push({ d: w.depth(b) - 0.05, f: () => { ghosts(o, t, b, sp.R); soccerBall(b, t, sp.R); } });
    items.sort((p, q) => q.d - p.d).forEach(i => i.f());
    return b;
  }
  function goal(gx, L, line) {
    const w = W(), Y = L.dist, back = Y + 1.2, H = L.h, X = L.w, g = w.V.ctx; g.globalAlpha = 0.5;
    for (let x = -X; x <= X + 0.01; x += 0.4) { w.line([gx + x, back, 0], [gx + x, back, H * 0.8], 0.025, line); w.line([gx + x, Y, H], [gx + x, back, H * 0.8], 0.025, line); }
    for (let z = 0; z <= H * 0.8 + 0.01; z += 0.4) w.line([gx - X, back, z], [gx + X, back, z], 0.025, line);
    for (const s of [-1, 1]) for (let z = 0; z <= H + 0.01; z += 0.4) w.line([gx + s * X, Y, z], [gx + s * X, back, Math.min(z, H * 0.8)], 0.025, line);
    g.globalAlpha = 1; for (const s of [-1, 1]) w.line([gx + s * X, Y, 0], [gx + s * X, Y, H], 0.12, line); w.line([gx - X - 0.06, Y, H], [gx + X + 0.06, Y, H], 0.12, line);
    if (L.move) for (const s of [-1, 1]) { const q = w.project([gx + s * X, Y, 0.12]); if (q) { g.fillStyle = INK; g.beginPath(); g.arc(q.x, q.y, Math.max(3, 0.12 * q.k), 0, 7); g.fill(); } } // it's on wheels
  }
  function keeper(o, t, kx, KY, sp, L) {
    let pose = "keep", tilt = 0, lift = 0;
    if (o) {
      const K = o.K, base = o.gX(K.tc) + K.off, gap = K.pred - base, dive = Math.abs(gap) > 0.55, s = Math.sign(gap), from = K.tc - 0.45;
      if (dive && t > from) { const u = Math.min(1, (t - from) / 0.35); tilt = s * 1.25 * u; lift = 0.35 * Math.sin(Math.min(1, u) * Math.PI * 0.6); pose = "jump"; if (t > K.tc + 0.6) { tilt = s * 1.5; lift = 0.05; } }
      if (t > o.when + 0.2 && o.result === "keeper") { pose = "jump"; tilt = 0; lift = 0.2 * Math.abs(Math.sin(t * 8)); }
      if (t > o.when + 0.3 && o.result === "goal" && !(dive && t > from)) pose = "hips";
    }
    F().figure([kx, KY, 0], { key: L.keep, pose, tilt, lift, gap: sp.turf });
  }

  // ---------- Field goal ----------
  function fg(st) {
    const { L, o, t, T, sp } = st, w = W(), start = [0, 0, sp.FG.start], b = ballAt(o, t, start), gx = o ? o.gX(t) : L.gx + EO.slide(L, T), line = sp.line, FGc = sp.FG;
    w.ground(sp.sky, sp.turf, sp.stripe);
    const c = L.gx, Y = L.dist, gl = Y - 9.144;
    w.poly([[c - 24.4, gl, 0.0015], [c + 24.4, gl, 0.0015], [c + 24.4, Y, 0.0015], [c - 24.4, Y, 0.0015]], "rgba(0,0,0,0.1)");
    for (let i = 0; i < 16; i++) { const y = gl - 4.572 * i; if (y < -12) break; w.chalk([c - 24.4, y, 0], [c + 24.4, y, 0], i ? 0.12 : 0.2, line); for (const s of [-1, 1]) w.chalk([c + s * 2.82, y - 0.4, 0], [c + s * 2.82, y + 0.4, 0], 0.1, line); }
    for (const s of [-1, 1]) w.chalk([c + s * 24.4, -14, 0], [c + s * 24.4, Y, 0], 0.15, line); w.chalk([c - 24.4, Y, 0], [c + 24.4, Y, 0], 0.15, line);
    for (const m of L.rush) w.shadow([m.x, m.y], 0.36, 0.18);
    w.shadow([b[0], b[1]], sp.R * (1.4 - Math.min(0.6, b[2] * 0.1)), 0.22); w.shadow([gx, Y + 1], 0.25, 0.2);
    const items = [], good = o && t > o.when && o.result === "good";
    items.push({ d: w.depth([gx, Y, 4]), f: () => posts(gx, L, FGc) });
    for (const m of L.rush) { const z = o ? sp.rushZ(L, m, t) : 0, up = o && t > 0.05; items.push({ d: w.depth([m.x, m.y, 1]), f: () => F().figure([m.x, m.y, 0], { key: m, pose: good ? "hips" : up ? "jump" : "set", lift: z, gap: sp.turf }) }); }
    if (!o) items.push({ d: w.depth([0, 0, 0]) + 0.01, f: () => tee() });
    items.push({ d: w.depth(b) - 0.05, f: () => { ghosts(o, t, start, sp.R); football(b, t, sp.R, !!o); } });
    items.sort((p, q) => q.d - p.d).forEach(i => i.f());
    return b;
  }
  function tee() { const w = W(), q = w.project([0, 0, 0]), r = w.project([0, 0, 0.14]); if (!q || !r) return; const g = w.V.ctx, s = 0.08 * q.k; g.fillStyle = "#FF6B57"; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q.x - s * 1.4, q.y); g.lineTo(q.x + s * 1.4, q.y); g.lineTo(r.x + s * 0.4, r.y); g.lineTo(r.x - s * 0.4, r.y); g.closePath(); g.fill(); g.stroke(); }
  function posts(gx, L, FGc) {
    const w = W(), Y = L.dist, bar = FGc.bar, top = FGc.top9, X = L.w, seg = (a, b) => { w.line(a, b, 0.24, INK); w.line(a, b, 0.15, SUN); };
    seg([gx, Y + 1.2, 0], [gx, Y + 1.2, bar - 0.4]); seg([gx, Y + 1.2, bar - 0.4], [gx, Y, bar]);
    seg([gx - X, Y, bar], [gx + X, Y, bar]); for (const s of [-1, 1]) seg([gx + s * X, Y, bar], [gx + s * X, Y, top]);
    // pennants on top show the wind
    const wd = Math.sign(L.wind), len = 0.35 + Math.abs(L.wind) * 0.05, flap = Math.sin(performance.now() / 120) * 0.08 * Math.min(1, Math.abs(L.wind) / 8);
    for (const s of [-1, 1]) { const x = gx + s * X; if (!L.wind) { w.poly([[x, Y, top], [x, Y, top - 0.7], [x + 0.06, Y, top - 0.7]], PAPER); continue; } w.poly([[x, Y, top], [x + wd * len, Y + flap, top - 0.22], [x, Y, top - 0.45]], PAPER); }
  }

  EO.DRAW = { soccer, fg, ballAt };
})();
