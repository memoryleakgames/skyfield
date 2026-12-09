// Pictogram players, style F (owner's pick, 9 Dec 2026): one solid ink body, tapered limbs, wedge feet,
// and a thin gap of field color where a limb crosses the body. They are flat cutouts that always face the camera.
(function () {
  "use strict";
  // Front view, meters, feet at z = 0. Each limb: points from the body out. front: limbs drawn over the body (arms first, then legs)
  const P = {
    wall: { head: [0, 1.74], sh: [[-0.21, 1.47], [0.21, 1.47]], hip: [[-0.13, 0.95], [0.13, 0.95]],
      arms: [[[-0.2, 1.42], [-0.25, 1.16], [0.07, 1.02]], [[0.2, 1.42], [0.25, 1.16], [-0.07, 1.02]]], legs: [[[-0.1, 0.95], [-0.12, 0.5], [-0.13, 0.04], [-0.27, 0.04]], [[0.1, 0.95], [0.12, 0.5], [0.13, 0.04], [0.27, 0.04]]], front: [0, 1] },
    keep: { head: [0, 1.7], sh: [[-0.22, 1.44], [0.22, 1.44]], hip: [[-0.13, 0.92], [0.13, 0.92]],
      arms: [[[-0.2, 1.4], [-0.5, 1.55], [-0.66, 1.86]], [[0.2, 1.4], [0.5, 1.55], [0.66, 1.86]]], legs: [[[-0.1, 0.93], [-0.34, 0.55], [-0.36, 0.04], [-0.5, 0.04]], [[0.1, 0.93], [0.34, 0.55], [0.36, 0.04], [0.5, 0.04]]], front: [] },
    run: { head: [0.16, 1.72], sh: [[-0.06, 1.47], [0.16, 1.47]], hip: [[-0.07, 0.95], [0.1, 0.95]],
      arms: [[[0.02, 1.42], [-0.22, 1.2], [-0.32, 0.96]], [[0.08, 1.42], [0.3, 1.2], [0.47, 1.38]]], legs: [[[0, 0.95], [-0.16, 0.52], [-0.42, 0.24], [-0.5, 0.33]], [[0.03, 0.95], [0.38, 0.72], [0.28, 0.3], [0.4, 0.27]]], front: [1, 3] },
    jump: { head: [0, 1.76], sh: [[-0.21, 1.49], [0.21, 1.49]], hip: [[-0.13, 0.97], [0.13, 0.97]],
      arms: [[[-0.2, 1.45], [-0.3, 1.75], [-0.26, 2.08]], [[0.2, 1.45], [0.3, 1.75], [0.26, 2.08]]], legs: [[[-0.1, 0.97], [-0.16, 0.55], [-0.1, 0.12], [-0.2, 0.06]], [[0.1, 0.97], [0.16, 0.55], [0.1, 0.12], [0.2, 0.06]]], front: [] },
    // a lineman down in his stance, about to spring up
    set: { head: [0.02, 1.12], sh: [[-0.22, 1.02], [0.22, 1.02]], hip: [[-0.15, 0.78], [0.15, 0.78]],
      arms: [[[-0.2, 0.98], [-0.26, 0.55], [-0.22, 0.05]], [[0.2, 0.98], [0.3, 0.7], [0.28, 0.42]]], legs: [[[-0.12, 0.78], [-0.36, 0.42], [-0.3, 0.04], [-0.42, 0.04]], [[0.12, 0.78], [0.36, 0.42], [0.3, 0.04], [0.42, 0.04]]], front: [] },
    // hands on head after a near miss, or on hips: the universal "come on"
    hips: { head: [0, 1.74], sh: [[-0.21, 1.47], [0.21, 1.47]], hip: [[-0.13, 0.95], [0.13, 0.95]],
      arms: [[[-0.2, 1.42], [-0.42, 1.2], [-0.16, 0.98]], [[0.2, 1.42], [0.42, 1.2], [0.16, 0.98]]], legs: [[[-0.1, 0.95], [-0.14, 0.5], [-0.17, 0.04], [-0.31, 0.04]], [[0.1, 0.95], [0.14, 0.5], [0.17, 0.04], [0.31, 0.04]]], front: [] }
  };
  const ARM = 0.12, LEG = 0.15, HEAD = 0.145, GAP = 0.07;

  // Each piece is filled on its own, so overlapping pieces never cancel out
  function quad(g, a, b, wa, wb) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; g.beginPath(); g.moveTo(a[0] + nx * wa / 2, a[1] + ny * wa / 2); g.lineTo(b[0] + nx * wb / 2, b[1] + ny * wb / 2); g.lineTo(b[0] - nx * wb / 2, b[1] - ny * wb / 2); g.lineTo(a[0] - nx * wa / 2, a[1] - ny * wa / 2); g.closePath(); g.fill(); }
  function limb(g, m, grow) {
    const pts = m.pts.slice(0, 3), w0 = m.w0 * 1.15 + grow, w1 = m.w1 * 0.85 + grow;
    quad(g, pts[0], pts[1], w0, (w0 + w1) / 2); quad(g, pts[1], pts[2], (w0 + w1) / 2, w1);
    g.beginPath(); g.arc(pts[1][0], pts[1][1], (w0 + w1) / 4, 0, 7); g.fill();
    if (m.leg) quad(g, m.pts[2], m.pts[3], LEG * 0.72 + grow, 0.05 + grow); // wedge foot
  }
  function torso(g, f) { const [a, b] = f.sh, [c, d] = f.hip; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(c[0], c[1]); g.closePath(); g.fill(); }
  // Poses blend: every point eases toward the new pose, so players move instead of snapping (owner, 9 Dec 2026)
  const mixPts = (a, b, u) => a.map((v, i) => Array.isArray(v) ? mixPts(v, b[i], u) : v + (b[i] - v) * u);
  const mix = (a, b, u) => ({ head: mixPts(a.head, b.head, u), sh: mixPts(a.sh, b.sh, u), hip: mixPts(a.hip, b.hip, u), arms: mixPts(a.arms, b.arms, u), legs: mixPts(a.legs, b.legs, u), front: b.front });
  const live = new WeakMap();
  function smooth(key, name) {
    const goal = P[name] || P.wall, now = performance.now() / 1000, s = live.get(key);
    if (!s) { live.set(key, { p: goal, t: now }); return goal; }
    const dt = Math.min(0.1, Math.max(0, now - s.t)); s.t = now; s.p = mix(s.p, goal, 1 - Math.exp(-dt * 11)); return s.p;
  }
  // Draw a pose (a name or a blended pose) in local meters; the context is already scaled with y up
  function drawPose(g, name, ink, gap, mirror) {
    const f = typeof name === "string" ? P[name] || P.wall : name, all = [...f.arms.map(pts => ({ pts, w0: ARM, w1: ARM * 0.82 })), ...f.legs.map(pts => ({ pts, w0: LEG, w1: LEG * 0.8, leg: 1 }))], front = new Set(f.front);
    if (mirror) g.scale(-1, 1);
    g.fillStyle = ink; torso(g, f); all.forEach((m, i) => { if (!front.has(i)) limb(g, m, 0); });
    all.forEach((m, i) => { if (front.has(i)) { g.fillStyle = gap; limb(g, m, GAP); g.fillStyle = ink; limb(g, m, 0); } });
    g.beginPath(); g.arc(f.head[0], f.head[1], HEAD, 0, 7); g.fill();
  }

  // A figure standing at p (feet), facing the camera. o: { pose, lift (meters up), tilt (radians, about the hips), mirror, ink, gap, scale }
  function figure(p, o) {
    const W = EO.W, base = W.project([p[0], p[1], p[2] + (o.lift || 0)]); if (!base) return;
    const top = W.project([p[0], p[1], p[2] + (o.lift || 0) + 1]); if (!top) return;
    const g = W.V.ctx, up = Math.atan2(top.x - base.x, base.y - top.y), tall = Math.max(Math.hypot(top.x - base.x, top.y - base.y), base.k * 0.16) * (o.scale || 1);
    g.save(); g.translate(base.x, base.y); g.rotate(up); g.scale(base.k * (o.scale || 1), -tall);
    if (o.tilt) { g.translate(0, 1); g.rotate(-o.tilt); g.translate(0, -1); }
    drawPose(g, o.key ? smooth(o.key, o.pose) : o.pose, o.ink || "#1E2328", o.gap || "#22AA3A", o.mirror); g.restore();
  }

  EO.FIG = { P, drawPose, figure, mix, smooth };
})();
