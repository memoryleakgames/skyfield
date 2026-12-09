// The 3D world: vectors, the orbit camera, projection and drawing in meters.
// Units: meters. x right, y toward the target, z up. The ball always starts at the origin.
// Everything is drawn in code: flat color fields, chalk lines and pictogram players (figures.js).
window.EO = window.EO || {};
(function () {
  "use strict";
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // The camera orbits a target point: yaw 0 looks toward +y, pitch is how far it looks down, d how far back it sits
  const cam = { t: [0, 6, 0.6], yaw: 0, pitch: 0.13, d: 10.5 };
  const V = { W: 0, H: 0, DPR: 1, ctx: null, E: null };
  const NEAR = 0.15;

  // Pixels per meter at 1 m: a normal lens on wide screens, a slightly longer one on tall phones so the target isn't tiny
  const lens = () => Math.max(Math.min(V.W * 1.05, V.H * 1.55), V.H * 0.72);
  function eye() {
    const c = Math.cos(cam.pitch), pos = [cam.t[0] - Math.sin(cam.yaw) * c * cam.d, cam.t[1] - Math.cos(cam.yaw) * c * cam.d, Math.max(0.25, cam.t[2] + Math.sin(cam.pitch) * cam.d)];
    const f = norm(sub(cam.t, pos)), r = norm(cross(f, [0, 0, 1])), u = cross(r, f);
    // A wider lens on tall phones, so the target still fits
    V.E = { pos, f, r, u, F: lens(), cy: V.H * (V.H > V.W * 1.3 ? 0.4 : 0.5) };
  }
  const view = p => { const d = sub(p, V.E.pos); return [dot(d, V.E.r), dot(d, V.E.u), dot(d, V.E.f)]; };
  const scr = v => [V.W / 2 + v[0] * V.E.F / v[2], V.E.cy - v[1] * V.E.F / v[2]];
  // Screen point and pixels per meter, or null when behind the camera
  function project(p) { const v = view(p); if (v[2] < NEAR) return null; const s = scr(v); return { x: s[0], y: s[1], k: V.E.F / v[2], z: v[2] }; }
  const depth = p => view(p)[2];

  function clipPoly(pts) {
    const v = pts.map(view), out = [];
    for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length], ai = a[2] > NEAR, bi = b[2] > NEAR; if (ai) out.push(a); if (ai !== bi) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push(lerp(a, b, t)); } }
    return out.map(scr);
  }
  function poly(pts, col) { const s = clipPoly(pts), g = V.ctx; if (s.length < 3) return; g.fillStyle = col; g.beginPath(); s.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
  // A line with a width in meters (posts, nets)
  function line(a, b, w, col) {
    let A = view(a), B = view(b); if (A[2] < NEAR && B[2] < NEAR) return;
    if (A[2] < NEAR) A = lerp(A, B, (NEAR - A[2]) / (B[2] - A[2])); if (B[2] < NEAR) B = lerp(B, A, (NEAR - B[2]) / (A[2] - B[2]));
    const g = V.ctx, z = Math.min(A[2], B[2]) * 0.5 + Math.max(A[2], B[2]) * 0.5, p = scr(A), q = scr(B); g.strokeStyle = col; g.lineWidth = Math.max(1, w * V.E.F / z); g.lineCap = "butt"; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
  }
  // A chalk line painted on the grass, w meters wide
  function chalk(a, b, w, col) { const d = norm(sub([b[0], b[1], 0], [a[0], a[1], 0])), n = [-d[1] * w / 2, d[0] * w / 2]; poly([[a[0] + n[0], a[1] + n[1], 0.002], [b[0] + n[0], b[1] + n[1], 0.002], [b[0] - n[0], b[1] - n[1], 0.002], [a[0] - n[0], a[1] - n[1], 0.002]], col); }
  function ground(sky, turf, stripe) {
    const g = V.ctx; g.fillStyle = sky; g.fillRect(0, 0, V.W, V.H);
    poly([[-400, -400, 0], [400, -400, 0], [400, 400, 0], [-400, 400, 0]], turf);
    if (stripe) for (let i = -10; i < 30; i += 2) poly([[-60, i * 4, 0.001], [60, i * 4, 0.001], [60, i * 4 + 4, 0.001], [-60, i * 4 + 4, 0.001]], stripe);
  }
  // A soft flat shadow on the grass under p, r meters across
  function shadow(p, r, a) {
    const c = project([p[0], p[1], 0]); if (!c) return; const g = V.ctx, squash = clamp(Math.abs(V.E.f[2]) * 1.2, 0.14, 1);
    g.globalAlpha = a === undefined ? 0.2 : a; g.fillStyle = "#000"; g.beginPath(); g.ellipse(c.x, c.y, r * c.k, r * c.k * squash, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  }

  function resize(cv) {
    V.W = cv.clientWidth; V.H = cv.clientHeight; V.DPR = Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(V.W * V.DPR); cv.height = Math.round(V.H * V.DPR); V.ctx = cv.getContext("2d");
  }

  // The ground direction (angle from +y toward +x) whose on-screen direction best matches a screen vector.
  // This is what lets you shoot from any camera: you pull away from where you want it to go, as you see it.
  function aimFrom(from, sx, sy) {
    const want = Math.atan2(sy, sx), at = project(from); if (!at) return null;
    const look = a => { const q = project([from[0] + Math.sin(a) * 2, from[1] + Math.cos(a) * 2, from[2]]); if (!q) return Infinity; return Math.abs(wrap(Math.atan2(q.y - at.y, q.x - at.x) - want)); };
    let best = 0, b = Infinity; for (let i = 0; i < 360; i++) { const a = i * Math.PI / 180, e = look(a); if (e < b) { b = e; best = a; } }
    for (let s = 0.5; s > 0.002; s /= 2) for (const a of [best - s * Math.PI / 180, best + s * Math.PI / 180]) { const e = look(a); if (e < b) { b = e; best = a; } }
    return wrap(best);
  }

  EO.W = { V, cam, eye, lens, view, project, depth, poly, line, chalk, ground, shadow, resize, aimFrom, sub, add, mul, dot, cross, norm, lerp, clamp, wrap };
})();
