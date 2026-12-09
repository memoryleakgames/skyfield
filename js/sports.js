// The sports. Each one has: layout(k) for its k-th level (0 = first), simulate(L, shot, T0) which works the whole shot out
// at release, and draw(L, b, t, T). Physics copied from Dad Sports (Kevin's free kick, Marcus's field goal), in meters,
// with simple shapes for players instead of painted pixels. No DOM here, so tests can run the physics in Node.
(function (root) {
  "use strict";
  const EO = root.EO = root.EO || {};
  const DT = 1 / 240, R = 0.2, D2R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sine = u => Math.sin(Math.PI * clamp(u, 0, 1));
  // Distance from p to the segment a-b
  function toSeg(p, a, b) { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1, u = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l, 0, 1); return Math.hypot(p[0] - a[0] - ab[0] * u, p[1] - a[1] - ab[1] * u, p[2] - a[2] - ab[2] * u); }
  // Distance from p to a box centered at c with half sizes hx, hy, hz, rolled (radians) about the forward (y) axis.
  // The same boxes are drawn in the realm look, so what you see is what you hit.
  function toBox(p, c, hx, hy, hz, roll) {
    const r = roll || 0, cs = Math.cos(r), sn = Math.sin(r), dx = p[0] - c[0], dz = p[2] - c[2];
    const lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs, ly = p[1] - c[1];
    return Math.hypot(lx - clamp(lx, -hx, hx), ly - clamp(ly, -hy, hy), lz - clamp(lz, -hz, hz));
  }
  // Blocker sizes (width, depth, height), shared with the drawing
  const BOX = { wall: [0.5, 0.36, 1.8], keep: [0.85, 0.4, 1.95], rush: [0.7, 0.45, 2.1] };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const slide = (L, T) => L.move ? L.move.amp * Math.sin(T * 2 * Math.PI / L.move.per + L.move.ph) : 0;

  // ================= Free kick =================
  const SOC = { vMin: 9, vMax: 25, drag: 0.010, curve: 0.46, mid: 11, low: 26, top: 10, over: 12, wind: 0.035 };
  function socLayout(k, rnd) {
    const dist = Math.min(30, 17 + 1.1 * k), side = rnd() < 0.5 ? -1 : 1, gx = side * Math.min(9, 0.8 * k) * (0.35 + 0.65 * rnd());
    const w = 3.66 * Math.max(0.42, 1 - 0.04 * k), h = 2.44 * Math.max(0.7, 1 - 0.022 * k), n = Math.min(6, 3 + Math.floor(k / 2));
    const d = Math.hypot(gx, dist), dir = [gx / d, dist / d], perp = [dir[1], -dir[0]], c = [dir[0] * 9.15, dir[1] * 9.15], shift = (rnd() - 0.5) * 0.9 - side * 0.25, wall = [];
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.62 + shift; wall.push({ x: c[0] + perp[0] * o, y: c[1] + perp[1] * o, ph: rnd() * 0.08 }); }
    return {
      sport: "soccer", k, dist, gx, w, h, wall, jump: k >= 3 && rnd() < Math.min(0.85, 0.3 + 0.07 * k),
      keep: { off: (rnd() - 0.5) * 0.5, react: Math.max(0.16, 0.42 - 0.016 * k), speed: Math.min(6.5, 2.4 + 0.22 * k), reach: Math.min(1.8, 0.95 + 0.05 * k) },
      move: k >= 8 ? { amp: Math.min(3.4, 0.8 + 0.25 * (k - 8)), per: Math.max(3, 4.6 - 0.1 * (k - 8)), ph: rnd() * 6.28 } : null,
      wind: k >= 6 ? (rnd() < 0.5 ? -1 : 1) * Math.min(20, 2 * (k - 5)) : 0
    };
  }
  const jumpZ = (L, m, t) => L.jump ? 0.42 * sine((t - 0.12 - m.ph) / 0.62) : 0;
  // What the drawing needs to show spin: side spin (curl), back spin (from striking low), when it first touches something
  function spinInfo(o, s, side) { const hit = o.ev.find(e => e.what !== "kick" && e.what !== "punt"); o.spin = { side, back: s.sy, stop: hit ? hit.t : 99 }; o.dir = [Math.sin(s.angle), Math.cos(s.angle)]; }
  function socSim(L, s, T0) {
    const off = Math.min(1, Math.hypot(s.sx, s.sy)); let v = (SOC.vMin + (SOC.vMax - SOC.vMin) * s.p) * (1 - 0.08 * off * off);
    const loft = (SOC.mid + (s.sy > 0 ? SOC.low : SOC.top) * s.sy + (s.over ? SOC.over : 0)) * D2R; let spin = -s.sx * (s.over ? 0.5 : 1);
    if (s.over) { v *= 1.08; spin += (s.wild || 0.6) * 1.4; } const spin0 = spin;
    const gX = t => L.gx + slide(L, T0 + t), KY = L.dist - 0.25;
    // The keeper reads it as if it won't bend or hit anyone
    const dry = s.dry ? null : socSim(L, Object.assign({}, s, { sx: 0, dry: true, wild: 0 }), T0).cross;
    const K = Object.assign({}, L.keep, { tc: dry ? dry.t : 9, pred: dry ? clamp(dry.x, gX(dry.t) - L.w - 0.4, gX(dry.t) + L.w + 0.4) : gX(1) + L.keep.off });
    const keeperX = t => { const base = gX(t) + K.off, go = clamp(K.pred - (gX(K.tc) + K.off), -K.speed * Math.max(0, t - K.react), K.speed * Math.max(0, t - K.react)); return base + go; };
    // If he can't get there on his feet he dives: the block tips over sideways and lunges toward the ball
    { const gap = K.pred - keeperX(K.tc); K.side = Math.sign(gap) || 1; K.dive = Math.abs(gap) > 0.25; K.shift = K.dive ? clamp(Math.abs(gap) - 0.2, 0, K.reach - 0.5) : 0; }
    const keeperPose = t => { const [, , kh] = BOX.keep, u = K.dive ? ease((t - (K.tc - 0.42)) / 0.4) : 0; return { x: keeperX(t) + K.side * K.shift * u, z: kh / 2 + (0.7 - kh / 2) * u + 0.35 * Math.sin(Math.PI * u), roll: -K.side * 1.3 * u, u }; };
    const p = [0, 0, R], u = [v * Math.cos(loft) * Math.sin(s.angle), v * Math.cos(loft) * Math.cos(s.angle), v * Math.sin(loft)];
    const o = { sport: "soccer", pts: [p.slice()], ev: [{ t: 0, what: "kick", v: s.p }], result: "", when: 0, end: 0, hits: [], hitAt: [], save: null, K, keeperX, keeperPose, gX, cross: null, bonus: "" };
    const ev = (t, what, vv) => o.ev.push({ t, what, v: vv }), decide = (r, t) => { if (!o.result) { o.result = r; o.when = t; } };
    let net = false, last = -1;
    const bounce = (n, deep, t) => { for (let j = 0; j < 3; j++) p[j] += n[j] * deep; const d = u[0] * n[0] + u[1] * n[1] + u[2] * n[2]; if (d >= 0) return; for (let j = 0; j < 3; j++) u[j] = (u[j] - 1.6 * d * n[j]) * 0.92; if (t - last > 0.08) { ev(t, "post", -d / 12); last = t; } spin *= 0.3; o.post = o.post || t; };
    for (let i = 1; i <= 6 / DT; i++) {
      const t = i * DT, sp = Math.hypot(u[0], u[1], u[2]), hs = Math.hypot(u[0], u[1]), y0 = p[1], air = p[2] > R + 0.01 || u[2] > 0.2, c = net ? 0 : SOC.curve * spin * (air ? 1 : 0.35);
      let ax = -SOC.drag * sp * u[0] + c * u[1] + (air ? SOC.wind * L.wind : 0), ay = -SOC.drag * sp * u[1] - c * u[0];
      if (!air && hs > 0) { const f = net ? 7 : 3; ax -= f * u[0] / hs; ay -= f * u[1] / hs; }
      u[0] += ax * DT; u[1] += ay * DT; u[2] += (-9.8 - SOC.drag * sp * u[2]) * DT; for (let j = 0; j < 3; j++) p[j] += u[j] * DT; spin *= 1 - 0.2 * DT;
      if (p[2] < R) { p[2] = R; if (u[2] < -1) { ev(t, "ground", -u[2] / 10); u[2] *= -0.5; u[0] *= 0.82; u[1] *= 0.82; spin *= 0.6; } else u[2] = 0; }
      if (s.dry) { if (!o.cross && y0 < KY && p[1] >= KY) { o.cross = { t, x: p[0], z: p[2] }; return o; } continue; }
      // The wall
      if (!net) for (const m of L.wall) {
        if (o.hits.includes(m)) continue; const z = jumpZ(L, m, t), [bw, bd, bh] = BOX.wall;
        if (toBox(p, [m.x, m.y, z + bh / 2], bw / 2, bd / 2, bh / 2, 0) > R) continue;
        o.hits.push(m); o.hitAt.push({ t, p: p.slice() }); ev(t, "thump", sp / 20); const dx = p[0] - m.x; u[0] = u[0] * 0.4 + (dx >= 0 ? 1 : -1) * 1.3; u[1] = -Math.abs(u[1]) * 0.22; u[2] = u[2] * 0.4 + 0.8; spin = 0; p[1] = Math.min(p[1], m.y - R - 0.21); decide("wall", t + 0.25); o.who = m;
      }
      // The keeper: only the block itself, where it is drawn, can stop the ball
      if (!o.save && !net && Math.abs(p[1] - KY) < 0.6) {
        const q = keeperPose(t), [kw, kd, kh] = BOX.keep;
        if (toBox(p, [q.x, KY, q.z], kw / 2, kd / 2, kh / 2, q.roll) < R) { o.save = { t, x: p[0], z: p[2], p: p.slice(), kx: q.x }; ev(t, "glove", sp / 20); u[1] = -Math.abs(u[1]) * 0.25; u[0] = u[0] * 0.3 + (p[0] >= q.x ? 1.6 : -1.6); u[2] = u[2] * 0.3 + 1.2; spin = 0; p[1] = Math.min(p[1], KY - kd / 2 - R - 0.01); decide("keeper", t + 0.3); }
      }
      // Posts and crossbar
      const gx = gX(t);
      for (const sd of [-1, 1]) { const dx = p[0] - (gx + sd * (L.w + 0.06)), dy = p[1] - L.dist, d = Math.hypot(dx, dy); if (d < R + 0.06 && p[2] < L.h + 0.06) bounce([dx / d, dy / d, 0], R + 0.06 - d, t); }
      { const dz = p[2] - L.h - 0.06, dy = p[1] - L.dist, d = Math.hypot(dz, dy); if (Math.abs(p[0] - gx) < L.w + 0.1 && d < R + 0.06) bounce([0, dy / d, dz / d], R + 0.06 - d, t); }
      // Over the line
      for (const bz of L.z0 > 0 ? [L.z0, top] : [top]) { const dz = p[2] - bz, dy = p[1] - L.dist, d = Math.hypot(dz, dy); if (Math.abs(p[0] - gx) < L.w + 0.1 && d < R + 0.06) { const n = [dy / d, dz / d], dn = u[1] * n[0] + u[2] * n[1]; p[1] += n[0] * (R + 0.06 - d); p[2] += n[1] * (R + 0.06 - d); if (dn < 0) { u[1] -= 1.6 * dn * n[0]; u[2] -= 1.6 * dn * n[1]; ev(t, "post", -dn / 12); } } }
      if (!o.cross && y0 < L.dist && p[1] >= L.dist) {
        o.cross = { t, x: p[0], z: p[2] }; const dx = Math.abs(p[0] - gx);
        if (dx < L.w && p[2] < L.h) { net = true; if (!o.result) { decide("goal", t + 0.1); if (dx > L.w * 0.62 && p[2] > L.h * 0.55) o.bonus = "Corner"; } }
        else decide(p[2] >= L.h ? "over" : "wide", t + 0.2);
      }
      if (net) {
        const back = L.dist + 1.2 - R; if (p[1] > back) { if (u[1] > 2) ev(t, "net", u[1] / 20); p[1] = back; u[1] *= -0.08; u[0] *= 0.6; u[2] *= 0.7; }
        if (p[1] < L.dist + R) { p[1] = L.dist + R; u[1] = Math.abs(u[1]) * 0.1; }
        if (Math.abs(p[0] - gx) > L.w - R) { p[0] = gx + Math.sign(p[0] - gx) * (L.w - R); u[0] *= -0.1; }
        if (p[2] > L.h - R) { p[2] = L.h - R; u[2] = -Math.abs(u[2]) * 0.1; }
      }
      if (i % 4 === 0) o.pts.push(p.slice());
      const still = !air && Math.hypot(u[0], u[1]) < 0.35;
      if (still && !o.result) decide("short", t);
      if (o.result && (still || t > o.when + 1.6)) break;
      if (!o.result && (p[1] > L.dist + 40 || p[1] < -30 || Math.abs(p[0]) > 70)) decide("wide", t);
    }
    if (!o.result) decide("short", o.pts.length / 60);
    // End long enough for every reaction to play out; after its last point the ball just rests there
    o.end = o.when + 1.9; spinInfo(o, s, spin0); return o;
  }

  // ================= Field goal =================
  const FGT = 9.5; // top of the field goal frame
  const FG = { vMin: 8, vMax: 31, ease: 1.15, drag: 0.004, curve: 0.13, mid: 18, low: 42, top: 14, over: 10, breeze: 0.06, bar: 3.05, top9: 9.5, start: 0.32 };
  function fgLayout(k, rnd) {
    const yards = Math.min(62, 20 + 3 * k), side = rnd() < 0.5 ? -1 : 1, gx = side * Math.min(4.5, 0.55 * k) * (0.3 + 0.7 * rnd()), dist = yards * 0.9144;
    const n = k >= 2 ? Math.min(5, k - 1) : 0, rush = [], d = Math.hypot(gx, dist);
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.9 + (rnd() - 0.5) * 0.4, y = 6 + (i % 2) * 0.25; rush.push({ x: gx / d * y + o, y, ph: rnd() * 0.08 }); }
    return {
      sport: "fg", k, yards, dist, gx, w: 2.82 * Math.max(0.5, 1 - 0.03 * k), rush, hop: Math.min(0.8, 0.3 + 0.045 * k),
      wind: k === 0 ? 0 : side * (rnd() < 0.5 ? -1 : 1) * Math.round(Math.min(30, 2 + 2.2 * k) * (0.6 + 0.4 * rnd())),
      move: k >= 9 ? { amp: Math.min(3, 0.6 + 0.25 * (k - 9)), per: 5, ph: rnd() * 6.28 } : null
    };
  }
  const rushH = t => BOX.rush[2] - 0.85 * (1 - Math.min(1, Math.max(0, t) / 0.2)); // they stand up as you kick
  const rushZ = (L, m, t) => L.hop * sine((t - 0.06 - m.ph) / 0.6);
  function fgSim(L, s, T0) {
    let v = FG.vMin + (FG.vMax - FG.vMin) * Math.pow(s.p, FG.ease); const loft = (FG.mid + (s.sy > 0 ? FG.low : FG.top) * s.sy + (s.over ? FG.over : 0)) * D2R; let spin = -s.sx;
    if (s.over) { v *= 1.05; spin += (s.wild || 0.6) * 2.4; } const spin0 = spin;
    const gX = t => L.gx + slide(L, T0 + t), p = [0, 0, FG.start], u = [v * Math.cos(loft) * Math.sin(s.angle), v * Math.cos(loft) * Math.cos(s.angle), v * Math.sin(loft)];
    const o = { sport: "fg", pts: [p.slice()], ev: [{ t: 0, what: "punt", v: s.p }], result: "", when: 0, end: 0, hits: [], hitAt: [], gX, cross: null, bonus: "", doink: null };
    const ev = (t, what, vv) => o.ev.push({ t, what, v: vv }), decide = (r, t) => { if (!o.result) { o.result = r; o.when = t; } };
    let bounced = 0;
    for (let i = 1; i <= 9 / DT; i++) {
      const t = i * DT, sp = Math.hypot(u[0], u[1], u[2]), old = p[1], air = p[2] > R + 0.01 || u[2] > 0.2, c = FG.curve * spin * (air ? 1 : 0.1), w = air ? 1 : 0;
      u[0] += (-FG.drag * sp * u[0] + c * u[1] + FG.breeze * L.wind * w) * DT; u[1] += (-FG.drag * sp * u[1] - c * u[0]) * DT; u[2] += (-9.8 * w - FG.drag * sp * u[2]) * DT;
      if (!air) { const h = Math.hypot(u[0], u[1]) || 1; u[0] -= 4 * u[0] / h * DT; u[1] -= 4 * u[1] / h * DT; }
      for (let j = 0; j < 3; j++) p[j] += u[j] * DT;
      // The rush: they spring up with their arms high
      for (const m of L.rush) {
        if (o.hits.includes(m) || o.result) continue; const z = rushZ(L, m, t), [bw, bd] = BOX.rush, bh = rushH(t);
        if (toBox(p, [m.x, m.y, z + bh / 2], bw / 2, bd / 2, bh / 2, 0) > R) continue;
        o.hits.push(m); o.hitAt.push({ t, p: p.slice() }); ev(t, "thump", 0.7); u[1] *= -0.22; u[0] = u[0] * 0.3 + (p[0] >= m.x ? 0.8 : -0.8); u[2] = Math.abs(u[2]) * 0.2 + 0.8; p[1] = m.y - R - 0.25; spin = 0; decide("block", t + 0.35);
      }
      // The posts (Marcus's rules: off the inside of an upright or the bar can still be good)
      if (!o.cross && old < L.dist && p[1] >= L.dist) {
        const gx = gX(t), dx = p[0] - gx, sd = Math.sign(dx) || 1, d = Math.abs(dx) - L.w; o.cross = { t, d, z: p[2], dx };
        if (!o.result) {
          if (Math.abs(d) < R + 0.1 && p[2] > FG.bar - 0.1 && p[2] < FGT) { o.doink = { t }; ev(t, "doink", 1); if (d < 0.05) { decide("good", t + 0.35); u[0] = -sd * 3; u[1] *= 0.3; } else { u[0] = sd * 3; u[1] *= -0.15; decide("doink", t + 0.3); } }
          else if (d < 0 && Math.abs(p[2] - FG.bar) < R + 0.08) { o.doink = { t }; ev(t, "doink", 1); if (p[2] > FG.bar - 0.02) { decide("good", t + 0.4); u[2] = 3.4; u[1] = 2.2; } else { u[2] = -1; u[1] *= -0.25; decide("doink", t + 0.3); } }
          else if (d < 0 && p[2] >= FGT) decide("over", t + 0.15); // over the frame misses (owner, 9 Dec 2026)
          else if (d < 0 && p[2] > FG.bar) { decide("good", t + 0.1); if (Math.abs(dx) < L.w * 0.25) o.bonus = "Center"; }
          else decide(d >= 0 && p[2] > FG.bar * 0.8 ? "wide" : "short", t + 0.15);
        }
      }
      if (p[2] < R) {
        p[2] = R; if (!bounced) { bounced = t; if (!o.cross) decide("short", t + 0.25); }
        if (u[2] < -1) { ev(t, "ground", -u[2] / 14); u[2] *= -0.42; u[0] = u[0] * 0.6 + Math.sin(t * 91) * 1.2; u[1] *= 0.55; spin = 0; } else u[2] = 0; // it's a football: it bounces funny
      }
      if (i % 4 === 0) o.pts.push(p.slice());
      const still = !air && Math.hypot(u[0], u[1]) < 0.3;
      if (o.result && (still || t > o.when + 1.8)) break;
      if (still && !o.result) { decide("short", t); break; }
    }
    if (!o.result) decide("short", o.pts.length / 60);
    o.end = o.when + 1.9; spinInfo(o, s, spin0); return o;
  }

  // ================= Chip shot (owner, 9 Dec 2026) =================
  // Land the orb on a small floating island and keep it there. Backspin (striking it high on the pad) makes it check
  // up when it lands; a low strike runs. Rolling off the edge is a miss. The islands are octagons: the same shape is
  // drawn in realm.js (island() with its default chamfer), so the ball rests exactly where the stone is.
  const CH = { vMin: 7, vMax: 26, drag: 0.006, curve: 0.22, loft: 34, up: 22, down: 18, over: 8, wind: 0.035, roll: 3.2, bounce: 0.3 };
  // Is (x, y) on top of an octagonal island spanning x0..x1, y0..y1? Chamfer as island() draws it.
  function onOct(x, y, b) {
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return false; const ch = Math.min(3, (b.x1 - b.x0) * 0.2, (b.y1 - b.y0) * 0.2);
    return x - b.x0 + (y - b.y0) >= ch && b.x1 - x + (y - b.y0) >= ch && x - b.x0 + (b.y1 - y) >= ch && b.x1 - x + (b.y1 - y) >= ch;
  }
  const HOME = { x0: -9, x1: 9, y0: -9, y1: 4 };
  const padBox = (L, x) => ({ x0: x - L.a, x1: x + L.a, y0: L.dist - L.a, y1: L.dist + L.a });
  function chipLayout(k, rnd) {
    const dist = Math.min(38, 13 + 1.3 * k), side = rnd() < 0.5 ? -1 : 1, gx = side * Math.min(10, 0.7 * k) * (0.35 + 0.65 * rnd());
    const a = Math.max(2, 3.4 - 0.08 * k), h = k < 2 ? 0 : Math.round((rnd() - 0.45) * Math.min(7, 1 + 0.45 * k) * 2) / 2;
    const n = k < 3 ? 0 : Math.min(3, 1 + Math.floor((k - 3) / 4)), float = [];
    for (let i = 0; i < n; i++) { const u = (i + 1) / (n + 1), y = 5 + (dist - a - 7) * u; float.push({ x: gx * y / dist + (rnd() - 0.5) * 1.2, y, z: 1.4 + rnd() * 2.6 + Math.max(0, h) * u, amp: 0.6 + rnd() * 0.8, per: 2.4 + rnd() * 1.6, ph: rnd() * 6.28 }); }
    return {
      sport: "chip", k, dist, yards: Math.round(dist / 0.9144), gx, a, h, home: HOME, float,
      wind: k >= 5 ? (rnd() < 0.5 ? -1 : 1) * Math.min(12, 2 * (k - 4)) : 0,
      move: k >= 7 ? { amp: Math.min(2.5, 0.8 + 0.2 * (k - 7)), per: Math.max(4, 6 - 0.1 * (k - 7)), ph: rnd() * 6.28 } : null
    };
  }
  const floatZ = (m, T) => m.z + m.amp * Math.sin(T * 2 * Math.PI / m.per + m.ph);
  function chipSim(L, s, T0) {
    const v = (CH.vMin + (CH.vMax - CH.vMin) * Math.pow(s.p, 1.1)) * (s.over ? 1.06 : 1);
    const loft = clamp(CH.loft + (s.sy > 0 ? CH.up : CH.down) * s.sy + (s.over ? CH.over : 0), 12, 62) * D2R;
    let spin = -s.sx * 0.8 + (s.over ? (s.wild || 0.6) * 1.2 : 0); const spin0 = spin, back = clamp(0.3 + 0.7 * s.sy, -0.3, 1);
    const gX = t => L.gx + slide(L, T0 + t), gV = t => (gX(t + 0.01) - gX(t - 0.01)) / 0.02;
    const p = [0, 0, R], u = [v * Math.cos(loft) * Math.sin(s.angle), v * Math.cos(loft) * Math.cos(s.angle), v * Math.sin(loft)];
    const o = { sport: "chip", pts: [p.slice()], ev: [{ t: 0, what: "kick", v: s.p * 0.6 }], result: "", when: 0, end: 0, hits: [], hitAt: [], gX, cross: null, bonus: "", land: null, rest: null, touched: false };
    const ev = (t, what, vv) => o.ev.push({ t, what, v: vv }), decide = (r, t) => { if (!o.result) { o.result = r; o.when = t; } };
    let bounces = 0, still = 0;
    for (let i = 1; i <= 9 / DT; i++) {
      const t = i * DT, gx = gX(t), pad = padBox(L, gx), onPad = onOct(p[0], p[1], pad), onHome = onOct(p[0], p[1], HOME);
      const floor = onPad ? L.h : onHome ? 0 : -1e9, vx = onPad ? gV(t) : 0, sp = Math.hypot(u[0], u[1], u[2]);
      const air = p[2] > floor + R + 0.01 || u[2] > 0.2;
      if (air) {
        const c = CH.curve * spin; u[0] += (-CH.drag * sp * u[0] + c * u[1] + CH.wind * L.wind) * DT; u[1] += (-CH.drag * sp * u[1] - c * u[0]) * DT; u[2] += (-9.8 - CH.drag * sp * u[2]) * DT;
      } else {
        // rolling: friction on the speed relative to the ground under it (a drifting island carries the ball)
        const rx = u[0] - vx, ry = u[1], h = Math.hypot(rx, ry); u[2] = 0; p[2] = floor + R;
        if (h < 0.12) { u[0] = vx; u[1] = 0; still += DT; } else { const d = Math.min(h, CH.roll * DT); u[0] -= rx / h * d; u[1] -= ry / h * d; still = 0; }
      }
      const zPrev = p[2]; for (let j = 0; j < 3; j++) p[j] += u[j] * DT; spin *= 1 - 0.3 * DT;
      // landing on stone: bounce, and backspin bites on the first one
      if (p[2] < floor + R && zPrev >= floor + R - 0.05) {
        p[2] = floor + R;
        if (u[2] < -1) {
          const vz = -u[2]; ev(t, "ground", vz / 8); u[2] = vz * CH.bounce * (bounces ? 0.8 : 1 - 0.45 * Math.max(0, back)); // backspin kills the first hop
          const keep = bounces ? 0.8 : clamp(0.78 - 0.55 * back, -0.25, 0.85); u[0] = vx + (u[0] - vx) * keep; u[1] *= keep; spin *= 0.4; bounces++;
          if (onPad) { o.touched = true; if (!o.land) o.land = { t, p: p.slice() }; }
        } else u[2] = 0;
      }
      // floating blocks
      for (const m of L.float) {
        if (o.hits.includes(m)) continue; const z = floatZ(m, T0 + t), q = 0.45;
        if (toBox(p, [m.x, m.y, z], q, q, q, 0) > R) continue;
        o.hits.push(m); o.hitAt.push({ t, p: p.slice() }); ev(t, "thump", sp / 20);
        u[1] = -Math.abs(u[1]) * 0.3; u[0] = u[0] * 0.4 + (p[0] >= m.x ? 1 : -1) * 1.2; u[2] = u[2] * 0.3 + (p[2] >= z ? 1.5 : -1); spin = 0; p[1] = Math.min(p[1], m.y - q - R - 0.01);
      }
      if (i % 4 === 0) o.pts.push(p.slice());
      // resting on the island: done
      if (!o.result && still > 0.25 && onPad) { o.rest = { t, x: p[0] - gx, y: p[1] - L.dist }; decide("on", t); if (Math.hypot(o.rest.x, o.rest.y) < L.a * 0.3) o.bonus = "Center"; }
      if (!o.result && still > 0.25 && onHome) decide("short", t);
      // falling past the island's edge into the mist
      if (!o.result && p[2] < Math.min(0, L.h) - 1.2) {
        decide(o.hits.length ? "block" : o.touched ? "off" : p[1] < L.dist - L.a ? "short" : p[1] > L.dist + L.a ? "long" : "wide", t);
      }
      if (o.result && t > o.when + 1.9) break;
    }
    if (!o.result) decide("short", o.pts.length / 60);
    o.end = o.when + 1.9; o.spin = { side: spin0, back, stop: o.land ? o.land.t : o.hitAt.length ? o.hitAt[0].t : 99 }; o.dir = [Math.sin(s.angle), Math.cos(s.angle)]; return o;
  }
  function chipNews(L, P) {
    if (!P) return "Chip shot";
    if (L.move && !P.move) return "The island drifts";
    if (L.float.length > P.float.length) return L.float.length === 1 ? "1 floating block" : L.float.length + " floating blocks";
    if (L.wind && !P.wind) return "Wind";
    if (L.h > 0.4 && P.h <= 0.4) return "Higher";
    if (L.a < P.a - 0.2 && L.k % 2 === 0) return "Smaller island";
    return L.yards + " yards";
  }

  // ================= Hoop (owner, 9 Dec 2026) =================
  // Drop the orb down through a flat glowing ring floating over a small island. The rim is a thin tube the orb can
  // bounce off (and rattle in from); going through without touching it is a swish (+1). The ring drawn in realm.js
  // is this same circle and tube.
  const HP = { vMin: 6, vMax: 22, drag: 0.006, curve: 0.22, loft: 52, up: 16, down: 20, over: 8, wind: 0.035, roll: 3.2, bounce: 0.3, tube: 0.07 };
  function hoopLayout(k, rnd) {
    const dist = Math.min(30, 9 + 1.1 * k), side = rnd() < 0.5 ? -1 : 1, gx = side * Math.min(8, 0.6 * k) * (0.35 + 0.65 * rnd());
    const z = 3 + Math.min(4.5, 0.28 * k) + (rnd() - 0.5) * Math.min(2, 0.15 * k), rr = Math.max(0.5, 1.05 - 0.03 * k);
    const n = k < 3 ? 0 : Math.min(3, 1 + Math.floor((k - 3) / 4)), float = [];
    for (let i = 0; i < n; i++) { const u = (i + 1) / (n + 1), y = 4 + (dist - 6) * u; float.push({ x: gx * y / dist + (rnd() - 0.5) * 1.2, y, z: 2 + rnd() * 3 + z * 0.4 * u, amp: 0.6 + rnd() * 0.8, per: 2.4 + rnd() * 1.6, ph: rnd() * 6.28 }); }
    return {
      sport: "hoop", k, dist, yards: Math.round(dist / 0.9144), gx, z, rr, a: 1.8, h: z - 3.4, home: HOME, float,
      wind: k >= 5 ? (rnd() < 0.5 ? -1 : 1) * Math.min(12, 2 * (k - 4)) : 0,
      move: k >= 7 ? { amp: Math.min(2, 0.6 + 0.18 * (k - 7)), per: Math.max(4, 6 - 0.1 * (k - 7)), ph: rnd() * 6.28 } : null
    };
  }
  function hoopSim(L, s, T0) {
    const v = (HP.vMin + (HP.vMax - HP.vMin) * Math.pow(s.p, 1.1)) * (s.over ? 1.06 : 1);
    const loft = clamp(HP.loft + (s.sy > 0 ? HP.up : HP.down) * s.sy + (s.over ? HP.over : 0), 20, 75) * D2R;
    let spin = -s.sx * 0.8 + (s.over ? (s.wild || 0.6) * 1.2 : 0); const spin0 = spin, back = clamp(0.3 + 0.7 * s.sy, -0.3, 1);
    const gX = t => L.gx + slide(L, T0 + t), gV = t => (gX(t + 0.01) - gX(t - 0.01)) / 0.02;
    const p = [0, 0, R], u = [v * Math.cos(loft) * Math.sin(s.angle), v * Math.cos(loft) * Math.cos(s.angle), v * Math.sin(loft)];
    const o = { sport: "hoop", pts: [p.slice()], ev: [{ t: 0, what: "kick", v: s.p * 0.6 }], result: "", when: 0, end: 0, hits: [], hitAt: [], gX, cross: null, bonus: "", rim: null };
    const ev = (t, what, vv) => o.ev.push({ t, what, v: vv }), decide = (r, t) => { if (!o.result) { o.result = r; o.when = t; } };
    let still = 0, lastRim = -1, peak = 0;
    for (let i = 1; i <= 9 / DT; i++) {
      const t = i * DT, gx = gX(t), onPad = onOct(p[0], p[1], padBox(L, gx)), onHome = onOct(p[0], p[1], HOME);
      const floor = onPad ? L.h : onHome ? 0 : -1e9, vx = onPad ? gV(t) : 0, sp = Math.hypot(u[0], u[1], u[2]), air = p[2] > floor + R + 0.01 || u[2] > 0.2;
      if (air) { const c = HP.curve * spin; u[0] += (-HP.drag * sp * u[0] + c * u[1] + HP.wind * L.wind) * DT; u[1] += (-HP.drag * sp * u[1] - c * u[0]) * DT; u[2] += (-9.8 - HP.drag * sp * u[2]) * DT; }
      else { const rx = u[0] - vx, ry = u[1], h = Math.hypot(rx, ry); u[2] = 0; p[2] = floor + R; if (h < 0.12) { u[0] = vx; u[1] = 0; still += DT; } else { const d = Math.min(h, HP.roll * DT); u[0] -= rx / h * d; u[1] -= ry / h * d; still = 0; } }
      const prev = p.slice(); for (let j = 0; j < 3; j++) p[j] += u[j] * DT; spin *= 1 - 0.3 * DT; peak = Math.max(peak, p[2]);
      if (p[2] < floor + R && prev[2] >= floor + R - 0.05) { p[2] = floor + R; if (u[2] < -1) { ev(t, "ground", -u[2] / 8); u[2] = -u[2] * HP.bounce; u[0] = vx + (u[0] - vx) * 0.6; u[1] *= 0.6; spin *= 0.4; } else u[2] = 0; }
      // the rim: a thin tube round the ring's circle
      { const c = [gx, L.dist, L.z], dx = p[0] - c[0], dy = p[1] - c[1], hd = Math.hypot(dx, dy) || 1e-6, q = [c[0] + dx / hd * L.rr, c[1] + dy / hd * L.rr, c[2]], n = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], d = Math.hypot(n[0], n[1], n[2]);
        if (d < R + HP.tube) { for (let j = 0; j < 3; j++) n[j] /= d; for (let j = 0; j < 3; j++) p[j] += n[j] * (R + HP.tube - d); const dn = u[0] * n[0] + u[1] * n[1] + u[2] * n[2]; if (dn < 0) { for (let j = 0; j < 3; j++) u[j] = (u[j] - 1.6 * dn * n[j]) * 0.85; if (t - lastRim > 0.08) { ev(t, "post", -dn / 10); lastRim = t; } o.rim = o.rim || { t }; spin *= 0.3; } } }
      // down through the ring
      if (!o.cross && prev[2] >= L.z && p[2] < L.z) {
        const dh = Math.hypot(p[0] - gx, p[1] - L.dist);
        if (dh < L.rr && u[2] < 0) { o.cross = { t, x: p[0], y: p[1], z: L.z }; if (!o.result) { decide("in", t); if (!o.rim) o.bonus = "Swish"; } }
      }
      // floating blocks
      for (const m of L.float) {
        if (o.hits.includes(m)) continue; const z = floatZ(m, T0 + t), q = 0.45;
        if (toBox(p, [m.x, m.y, z], q, q, q, 0) > R) continue;
        o.hits.push(m); o.hitAt.push({ t, p: p.slice() }); ev(t, "thump", sp / 20);
        u[1] = -Math.abs(u[1]) * 0.3; u[0] = u[0] * 0.4 + (p[0] >= m.x ? 1 : -1) * 1.2; u[2] = u[2] * 0.3 + (p[2] >= z ? 1.5 : -1); spin = 0; p[1] = Math.min(p[1], m.y - q - R - 0.01);
      }
      if (i % 4 === 0) o.pts.push(p.slice());
      // a miss is settled once the orb is below the ring and heading down, clear of the rim
      if (!o.result && u[2] < 0 && p[2] < L.z - 0.6) {
        const along = p[1] - L.dist;
        decide(o.hits.length ? "block" : peak < L.z + R ? "low" : o.rim ? "rim" : along < -L.rr ? "short" : along > L.rr ? "long" : "wide", t);
      }
      if (!o.result && still > 0.25) decide(o.hits.length ? "block" : "low", t);
      if (o.result && (t > o.when + 1.9 || p[2] < -20)) break;
    }
    if (!o.result) decide("short", o.pts.length / 60);
    o.end = o.when + 1.9; o.spin = { side: spin0, back, stop: o.rim ? o.rim.t : o.hitAt.length ? o.hitAt[0].t : 99 }; o.dir = [Math.sin(s.angle), Math.cos(s.angle)]; return o;
  }
  function hoopNews(L, P) {
    if (!P) return "Hoop";
    if (L.move && !P.move) return "The hoop drifts";
    if (L.float.length > P.float.length) return L.float.length === 1 ? "1 floating block" : L.float.length + " floating blocks";
    if (L.wind && !P.wind) return "Wind";
    if (L.rr < P.rr - 0.08) return "Smaller hoop";
    if (L.z > P.z + 0.5) return "Higher";
    return L.yards + " yards";
  }

  // ================= Bank shot (owner, 9 Dec 2026) =================
  // A tall monolith blocks the straight line to the frame. Bounce the orb off a floating glass panel to one side and
  // into the frame. It only counts if it banks first. The panel and monolith drawn in realm.js are these same shapes.
  const BK = { e: 0.86, thick: 0.05 };
  function bankLayout(k, rnd) {
    const dist = Math.min(24, 16 + 0.5 * k), w = Math.max(0.9, 1.8 - 0.05 * k), h = Math.max(1.2, 2.2 - 0.04 * k), z0 = 0;
    const side = rnd() < 0.5 ? -1 : 1, gx = -side * (0.3 + rnd() * 1.2), yb = dist * 0.55, bw = Math.min(2.6, 1.4 + w * 0.6), bh = z0 + h + 0.8;
    // the panel: off to the side, before the monolith, angled so a straight bounce from the tee reaches the frame's middle
    const py = dist * (0.36 + rnd() * 0.1), pz = 1.4 + z0 * 0.9, pw = Math.max(1.6, 3.2 - 0.07 * k), ph = Math.max(1.6, 2.8 - 0.05 * k);
    let px = side * (4.2 + rnd() * 1.5 + Math.min(2, 0.1 * k));
    const clear = x => { const u = (yb - py) / (dist - py), xb = x + (gx - x) * u; return Math.abs(xb - gx * yb / dist) > bw + 0.9; };
    for (let i = 0; i < 40 && !clear(px); i++) px += side * 0.25;
    const toO = [-px, -py], toF = [gx - px, dist - py], lo = Math.hypot(toO[0], toO[1]), lf = Math.hypot(toF[0], toF[1]);
    const nx = toO[0] / lo + toF[0] / lf, ny = toO[1] / lo + toF[1] / lf, nl = Math.hypot(nx, ny);
    return {
      sport: "bank", k, dist, yards: Math.round(dist / 0.9144), gx, w, h, z0, block: { x: gx * yb / dist, y: yb, hw: bw, hd: 0.5, h: bh },
      panel: { x: px, y: py, z: pz, n: [nx / nl, ny / nl], w: pw, h: ph, slide: k >= 6 ? { amp: Math.min(1.2, 0.3 + 0.08 * (k - 6)), per: 4.5, ph: rnd() * 6.28 } : null },
      wind: k >= 5 ? (rnd() < 0.5 ? -1 : 1) * Math.min(12, 2 * (k - 4)) : 0,
      move: k >= 9 ? { amp: Math.min(1.6, 0.4 + 0.12 * (k - 9)), per: 5, ph: rnd() * 6.28 } : null
    };
  }
  // the panel's center at time T (it slides along its own face from level 7)
  function panelAt(L, T) { const P = L.panel, t = [-P.n[1], P.n[0]], s = P.slide ? P.slide.amp * Math.sin(T * 2 * Math.PI / P.slide.per + P.slide.ph) : 0; return { c: [P.x + t[0] * s, P.y + t[1] * s, P.z], t, n: P.n }; }
  function bankSim(L, s, T0) {
    const off = Math.min(1, Math.hypot(s.sx, s.sy)); let v = (SOC.vMin + (SOC.vMax - SOC.vMin) * s.p) * (1 - 0.08 * off * off);
    const loft = (SOC.mid + (s.sy > 0 ? SOC.low : SOC.top) * s.sy + (s.over ? SOC.over : 0)) * D2R; let spin = -s.sx * (s.over ? 0.5 : 1);
    if (s.over) { v *= 1.08; spin += (s.wild || 0.6) * 1.4; } const spin0 = spin;
    const gX = t => L.gx + slide(L, T0 + t), p = [0, 0, R], u = [v * Math.cos(loft) * Math.sin(s.angle), v * Math.cos(loft) * Math.cos(s.angle), v * Math.sin(loft)];
    const o = { sport: "bank", pts: [p.slice()], ev: [{ t: 0, what: "kick", v: s.p }], result: "", when: 0, end: 0, hits: [], hitAt: [], gX, cross: null, bonus: "", bank: null, banks: 0, T0 };
    const ev = (t, what, vv) => o.ev.push({ t, what, v: vv }), decide = (r, t) => { if (!o.result) { o.result = r; o.when = t; } };
    const B = L.block; let net = false, lastP = -1;
    for (let i = 1; i <= 7 / DT; i++) {
      const t = i * DT, sp = Math.hypot(u[0], u[1], u[2]), hs = Math.hypot(u[0], u[1]), y0 = p[1], air = p[2] > R + 0.01 || u[2] > 0.2, c = net ? 0 : SOC.curve * spin * (air ? 1 : 0.35);
      let ax = -SOC.drag * sp * u[0] + c * u[1] + (air ? SOC.wind * L.wind : 0), ay = -SOC.drag * sp * u[1] - c * u[0];
      if (!air && hs > 0) { const f = net ? 7 : 3; ax -= f * u[0] / hs; ay -= f * u[1] / hs; }
      u[0] += ax * DT; u[1] += ay * DT; u[2] += (-9.8 - SOC.drag * sp * u[2]) * DT; for (let j = 0; j < 3; j++) p[j] += u[j] * DT; spin *= 1 - 0.2 * DT;
      if (p[2] < R) { p[2] = R; if (u[2] < -1) { ev(t, "ground", -u[2] / 10); u[2] *= -0.5; u[0] *= 0.82; u[1] *= 0.82; spin *= 0.6; } else u[2] = 0; }
      // the glass panel: a thin plate; the orb bounces off it like a mirror
      if (!net) { const q = panelAt(L, T0 + t), P = L.panel, d = [p[0] - q.c[0], p[1] - q.c[1], p[2] - q.c[2]], ln = d[0] * q.n[0] + d[1] * q.n[1], lt = d[0] * q.t[0] + d[1] * q.t[1];
        const cl = [clamp(lt, -P.w / 2, P.w / 2), clamp(d[2], -P.h / 2, P.h / 2), clamp(ln, -BK.thick, BK.thick)], g = [lt - cl[0], d[2] - cl[1], ln - cl[2]], dist = Math.hypot(g[0], g[1], g[2]);
        if (dist < R && dist > 1e-6) {
          const nl = [g[0] / dist, g[1] / dist, g[2] / dist], N = [q.t[0] * nl[0] + q.n[0] * nl[2], q.t[1] * nl[0] + q.n[1] * nl[2], nl[1]];
          for (let j = 0; j < 3; j++) p[j] += N[j] * (R - dist);
          const dn = u[0] * N[0] + u[1] * N[1] + u[2] * N[2];
          if (dn < 0) { for (let j = 0; j < 3; j++) u[j] -= (1 + BK.e) * dn * N[j]; spin *= 0.5; if (t - lastP > 0.08) { ev(t, "post", -dn / 12); lastP = t; o.banks++; if (!o.bank) o.bank = { t, p: p.slice() }; } }
        }
      }
      // the monolith
      if (!net && !o.hits.length && toBox(p, [B.x, B.y, B.h / 2], B.hw, B.hd, B.h / 2, 0) < R) {
        o.hits.push(B); o.hitAt.push({ t, p: p.slice() }); ev(t, "thump", sp / 20); u[1] = -Math.abs(u[1]) * 0.25; u[0] *= 0.5; u[2] = u[2] * 0.3 + 0.6; spin = 0; p[1] = Math.min(p[1], B.y - B.hd - R - 0.01); decide("block", t + 0.25);
      }
      // the frame's edges, then through it
      const gx = gX(t), top = L.z0 + L.h;
      for (const sd of [-1, 1]) { const dx = p[0] - (gx + sd * (L.w + 0.06)), dy = p[1] - L.dist, d = Math.hypot(dx, dy); if (d < R + 0.06 && p[2] > L.z0 - 0.06 && p[2] < top + 0.06) { const n = [dx / d, dy / d], dn = u[0] * n[0] + u[1] * n[1]; p[0] += n[0] * (R + 0.06 - d); p[1] += n[1] * (R + 0.06 - d); if (dn < 0) { u[0] -= 1.6 * dn * n[0]; u[1] -= 1.6 * dn * n[1]; ev(t, "post", -dn / 12); } } }
      for (const bz of L.z0 > 0 ? [L.z0, top] : [top]) { const dz = p[2] - bz, dy = p[1] - L.dist, d = Math.hypot(dz, dy); if (Math.abs(p[0] - gx) < L.w + 0.1 && d < R + 0.06) { const n = [dy / d, dz / d], dn = u[1] * n[0] + u[2] * n[1]; p[1] += n[0] * (R + 0.06 - d); p[2] += n[1] * (R + 0.06 - d); if (dn < 0) { u[1] -= 1.6 * dn * n[0]; u[2] -= 1.6 * dn * n[1]; ev(t, "post", -dn / 12); } } }
      if (!o.cross && y0 < L.dist && p[1] >= L.dist) {
        o.cross = { t, x: p[0], z: p[2] }; const dx = Math.abs(p[0] - gx);
        if (dx < L.w && p[2] > L.z0 && p[2] < top) { if (o.banks) { net = true; decide("goal", t + 0.1); if (o.banks > 1) o.bonus = "Double bank"; } else decide("nobank", t + 0.2); }
        else decide(p[2] >= top ? "over" : p[2] <= L.z0 ? "under" : "wide", t + 0.2);
      }
      if (net && p[1] > L.dist + 1) { p[1] = L.dist + 1; u[1] *= -0.1; u[0] *= 0.5; }
      if (i % 4 === 0) o.pts.push(p.slice());
      const still = !air && Math.hypot(u[0], u[1]) < 0.35;
      if (still && !o.result) decide("short", t);
      if (o.result && (still || t > o.when + 1.9)) break;
      if (!o.result && (p[1] > L.dist + 30 || p[1] < -20 || Math.abs(p[0]) > 60)) decide("wide", t);
    }
    if (!o.result) decide("short", o.pts.length / 60);
    o.end = o.when + 1.9; spinInfo(o, s, spin0); return o;
  }
  function bankNews(L, P) {
    if (!P) return "Bank shot";
    if (L.move && !P.move) return "The frame moves";
    if (L.panel.slide && !P.panel.slide) return "The panel slides";
    if (L.wind && !P.wind) return "Wind";
    if (L.panel.w < P.panel.w - 0.2 && L.k % 2 === 0) return "Smaller panel";
    if (L.w < P.w - 0.08) return "Smaller frame";
    return "Farther";
  }

  // ================= What changed this level (plain words, owner 9 Dec 2026: no jokes, a calm time passer) =================
  function socNews(L, P) {
    if (!P) return "Free kick";
    if (L.move && !P.move) return "The target moves";
    if (L.wind && !P.wind) return "Wind";
    if (L.wall.length > P.wall.length) return L.wall.length + " blockers";
    if (L.jump && !P.jump) return "Blockers jump";
    if (L.w < P.w - 0.05) return "Smaller target";
    if (L.keep.speed > P.keep.speed) return "Faster keeper";
    return "Farther";
  }
  function fgNews(L, P) {
    if (!P) return "Field goal";
    if (L.move && !P.move) return "The target moves";
    if (L.rush.length > P.rush.length) return L.rush.length === 1 ? "1 blocker" : L.rush.length + " blockers";
    if (L.w < P.w - 0.05 && L.k % 3 === 0) return "Narrower target";
    if (Math.abs(L.wind) > Math.abs(P.wind) + 4) return "Stronger wind";
    return L.yards + " yards";
  }
  const MISS = { wall: "Blocked", keeper: "Saved", wide: "Wide", over: "Over", short: "Short", block: "Blocked", doink: "Off the post", off: "Rolled off", long: "Long", low: "Too low", rim: "Off the rim", nobank: "No bank", under: "Under" };
  function missLine(o) { return MISS[o.result] || "Miss"; }

  EO.SPORTS = {
    soccer: { id: "soccer", name: "Free kick", layout: socLayout, simulate: socSim, news: socNews, R, ok: r => r === "goal", hit: "Goal", jumpZ, BOX, target: (L, T) => [L.gx + slide(L, T), L.dist, 1.1], sky: "#FFC845", turf: "#22AA3A", stripe: "rgba(0,0,0,0.07)", line: "#FAF7F0" },
    fg: { id: "fg", name: "Field goal", layout: fgLayout, simulate: fgSim, news: fgNews, R, ok: r => r === "good", hit: "Good", rushZ, rushH, BOX, FG, target: (L, T) => [L.gx + slide(L, T), L.dist, 4.5], sky: "#3DA5F4", turf: "#FF6B57", stripe: "rgba(0,0,0,0.06)", line: "#FAF7F0" },
    chip: { id: "chip", name: "Chip shot", layout: chipLayout, simulate: chipSim, news: chipNews, R, ok: r => r === "on", hit: "Landed", floatZ, onOct, target: (L, T) => [L.gx + slide(L, T), L.dist, L.h] },
    hoop: { id: "hoop", name: "Hoop", layout: hoopLayout, simulate: hoopSim, news: hoopNews, R, ok: r => r === "in", hit: "In", floatZ, onOct, TUBE: HP.tube, target: (L, T) => [L.gx + slide(L, T), L.dist, L.z] },
    bank: { id: "bank", name: "Bank shot", layout: bankLayout, simulate: bankSim, news: bankNews, R, ok: r => r === "goal", hit: "Goal", panelAt, target: (L, T) => [L.gx + slide(L, T), L.dist, L.z0 + L.h / 2] }
  };
  EO.slide = slide; EO.missLine = missLine;
})(typeof window !== "undefined" ? window : globalThis);
