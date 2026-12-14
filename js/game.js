// Skyfield (named 9 Dec 2026; was Endless Overtime): the run, levels, input, cameras and the screens around them.
// Input is Dad Sports' pull-back shot and contact-spot pad. New: you can shoot from any camera angle.
(function () {
  "use strict";
  const W = EO.W, SP = EO.SPORTS, SND = EO.SND, $ = id => document.getElementById(id), clamp = W.clamp;
  const cv = $("c"), calm = { get matches() { return ML.input.settings.reducedMotion(); } };
  // saved as skyfield-*; reads the old endless-overtime-* keys once so play-test bests carry over
  const store = { get(k, d) { try { let v = localStorage.getItem("skyfield-" + k); if (v === null) v = localStorage.getItem("endless-overtime-" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem("skyfield-" + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };

  // ---------- The run ----------
  // One sport per run, chosen on the menu (owner, 9 Dec 2026); each keeps its own best
  const MODES = { soccer: { name: "Free kick", sports: ["soccer"] }, fg: { name: "Field goal", sports: ["fg"] }, chip: { name: "Chip shot", sports: ["chip"] }, hoop: { name: "Hoop", sports: ["hoop"] }, bank: { name: "Bank shot", sports: ["bank"] } };
  const S = { mode: "menu", run: null, L: null, sp: null, o: null, t: 0, T: 0, T0: 0, spot: { x: 0, y: 0.1 }, pull: null, msg: "", sub: "", tip: "", news: "", newsT: 0, best: store.get("best", {}) };
  function newRun(kind) { S.run = { kind, level: 1, score: 0, left: 3, made: {} }; S.fade = null; startLevel(); settle(); show(null); fadeTo(() => {}, 0.9, true); }
  function levelOf(run, n) { const list = MODES[run.kind].sports, id = list[(n - 1) % list.length]; return { id, k: Math.floor((n - 1) / list.length) }; }
  function rnd() { return Math.random(); }
  // The first-shot tip, for whatever they're holding
  function howTo() { const d = input.device(); return d === "keyboard" ? "Arrow keys aim, " + input.label("confirm").split(" / ")[0] + " shoots" : d === "pad" ? "Left stick aims, " + input.label("confirm") + " shoots" : "Pull back and release"; }
  function startLevel() {
    const r = S.run, { id, k } = levelOf(r, r.level), sp = SP[id], prev = r.made[id];
    S.sp = sp; S.L = sp.layout(k, rnd); r.made[id] = S.L; S.o = null; S.t = 0; S.mode = "ready"; S.msg = S.sub = ""; S.spot = { x: 0, y: id === "fg" ? 0.15 : id === "chip" || id === "hoop" ? 0.4 : 0.1 };
    S.news = sp.news(S.L, prev && prev.k === k - 1 ? prev : null); S.newsT = 0; S.tip = r.level === 1 && !store.get("shot", 0) ? "how" : ""; aim.reset();
    $("after").hidden = true; hud(); SND.setWind(S.L.wind); placeManual();
  }
  function retry() { S.o = null; S.t = 0; S.mode = "ready"; S.msg = S.sub = ""; $("after").hidden = true; }
  function finish() {
    const o = S.o, r = S.run, ok = S.sp.ok(o.result); S.mode = "result";
    if (ok) { r.score += 1 + (o.bonus ? 1 : 0); S.msg = S.sp.hit; S.sub = o.bonus ? o.bonus + " +1" : ""; SND.play("cheer"); if (o.bonus) SND.play("bonus"); }
    else { r.left--; S.msg = EO.missLine(o); S.sub = r.left ? r.left === 1 ? "1 try left" : r.left + " tries left" : ""; SND.play("aww"); }
    // a miss just resets for another try; only a hit gets the replay bar (owner, 9 Dec 2026)
    hud(); $("next").textContent = "Next level"; $("after").hidden = true;
    store.set("shot", 1);
  }
  function next() {
    if (S.fade) return;
    SND.play("click"); const r = S.run, ok = S.sp.ok(S.o.result); $("after").hidden = true;
    if (ok) { SND.play("swap"); fadeTo(() => { r.level++; startLevel(); settle(); }, 0.9); } else if (r.left > 0) fadeTo(retry, 0.5); else over();
  }
  // A short wash in the sport's mist color hides the swap; the new level opens with the camera already in place,
  // drifting in a little (calm: no drift)
  function fadeTo(go, dur, half) { S.fade = { t: half ? dur / 2 : 0, dur, go, done: !!half }; if (half) go(); }
  function settle() { const g = want(EO.BALL.at(null, 0, startPos())); if (!g) return; const c = W.cam; c.yaw = g.yaw; c.pitch = g.pitch + (calm.matches ? 0 : 0.05); c.d = g.d * (calm.matches ? 1 : 1.12); c.t = g.t.slice(); }
  function over() {
    const r = S.run, was = S.best[r.kind] || 0, nb = r.score > was; if (nb) { S.best[r.kind] = r.score; store.set("best", S.best); }
    S.mode = "over"; $("after").hidden = true; SND.play("over"); $("oscore").textContent = r.score; $("olevel").textContent = MODES[r.kind].name + " · level " + r.level;
    $("obest").textContent = nb ? "New best" : "Best " + was; $("oline").textContent = "";
    show("over");
  }
  function hud() {
    const r = S.run; if (!r) return; const L = S.L;
    $("lvl").textContent = "Level " + r.level; $("score").textContent = r.score;
    let what = S.sp.name; if (S.sp.id !== "soccer") what += " · " + L.yards + " yards"; what += L.wind ? " · Wind " + Math.abs(L.wind) + " mph " + (L.wind < 0 ? "←" : "→") : " · No wind"; $("what").textContent = what;
    $("tries").textContent = ""; for (let i = 0; i < 3; i++) { const s = document.createElement("i"); if (i >= r.left) s.className = "used"; $("tries").append(s); } $("tries").setAttribute("aria-label", r.left + " tries left");
  }

  // ---------- Cameras ----------
  const CAMS = [["standard", "Standard"], ["follow", "Follow the ball"], ["broadcast", "Broadcast"], ["target", "Behind the target"], ["drone", "Drone"], ["manual", "Manual"]];
  let camMode = store.get("cam", "standard"); if (!CAMS.some(c => c[0] === camMode)) camMode = "standard";
  const MAN = store.get("man", { dy: 0.5, pitch: 0.35, d: 16 }); // manual camera, relative to the line to the target
  function line() { const G = S.sp.target(S.L, S.mode === "ready" ? S.T : S.T0 + S.t), d = Math.hypot(G[0], G[1]); return { G, d, yaw: Math.atan2(G[0], G[1]), dir: [G[0] / d, G[1] / d] }; }
  function want(b) {
    const { G, d, yaw, dir } = line(), fly = S.o && S.mode !== "ready", at = (u, z) => [dir[0] * u, dir[1] * u, z], mid = W.lerp([0, 0, 0], [G[0], G[1], 0], 0.5);
    const fg = S.sp.id === "fg";
    const fit = span => span * W.lens() / Math.max(200, W.V.W) * 1.1; // how far back to sit so a span of meters fits across the screen
    switch (camMode) {
      case "follow": return fly ? { t: [clamp(b[0], G[0] - 10, G[0] + 10) + dir[0] * 2.5, Math.min(b[1], G[1] + 2) + dir[1] * 2.5, Math.min(b[2], 6) * 0.7 + 0.4], yaw, pitch: 0.12, d: 5.5, rate: 7 } : { t: at(2.5, 0.5), yaw, pitch: 0.1, d: 5.2 };
      case "broadcast": { const c = fly ? W.lerp(mid, [clamp(b[0], -6 + Math.min(0, G[0]), 6 + Math.max(0, G[0])), clamp(b[1], 0, G[1] + 3), 0], 0.5) : mid; return { t: [c[0], c[1], 1], yaw: yaw - 1.4, pitch: 0.34, d: Math.max(14, fit(d + 6)), rate: 3 }; }
      case "target": return { t: [G[0] * 0.4, G[1] * 0.4, 1.2], yaw: yaw + Math.PI - 0.3, pitch: 0.16, d: d * 0.6 + Math.max(8, fit(12)) };
      case "drone": return fly ? { t: [clamp(b[0], G[0] - 12, G[0] + 12), clamp(b[1], 0, G[1] + 4), Math.min(b[2] * 0.5, 4)], yaw, pitch: fg ? 0.4 : 0.55, d: fg ? 20 : 15, rate: 3 } : { t: [G[0] * 0.5, G[1] * 0.5, fg ? 3 : 0], yaw, pitch: fg ? 0.42 : 0.62, d: Math.max(d * 0.75 + 12, fit(d * 0.5 + 10)) };
      case "manual": return null;
      default: if (S.sp.id === "bank") { // wide enough to keep the panel, the monolith and the frame in view
        const P = S.L.panel, c = [(P.x + G[0]) * 0.3, d * 0.35, 1 + (fly ? Math.max(0, Math.min(b[2], 8) - 2) * 0.3 : 0)], span = Math.abs(P.x - G[0]) + 6;
        return { t: c, yaw, pitch: 0.42, d: Math.max(14, d * 0.85, fit(span) * 0.6) };
      }
        if (S.sp.id === "hoop") { const c = hoopCam(); return { t: at(c.u, c.z + (fly ? Math.max(0, Math.min(b[2], 14) - S.L.z) * 0.3 : 0)), yaw, pitch: c.pitch, d: c.d }; }
        if (S.sp.id === "chip") return { t: at(Math.min(9, d * 0.42), 1 + Math.max(0, S.L.h) * 0.5 + (fly ? Math.max(0, Math.min(b[2], 12) - 3) * 0.3 : 0)), yaw, pitch: 0.24, d: Math.max(13, d * 0.42) };
        return S.sp.id === "fg" ? { t: at(8, 1.8 + (fly ? Math.max(0, Math.min(b[2], 16) - 3) * 0.55 : 0)), yaw, pitch: 0.06, d: 16 } : { t: at(Math.min(6.5, d * 0.35), 0.6), yaw, pitch: 0.13, d: 10.5 };
    }
  }
  // Hoop's Standard camera: worked out once per level and screen shape, so the ball sits near the bottom of the
  // screen and the ring near the top, seen a little from above (you look down into it)
  let hoopC = null;
  function hoopCam() {
    const L = S.L, key = L.dist + "," + L.gx + "," + L.z + "," + W.V.W + "x" + W.V.H; if (hoopC && hoopC.key === key) return hoopC.c;
    const d = Math.hypot(L.gx, L.dist), dir = [L.gx / d, L.dist / d], yaw = Math.atan2(L.gx, L.dist), keep = { t: W.cam.t.slice(), yaw: W.cam.yaw, pitch: W.cam.pitch, d: W.cam.d }, E = W.V.E; let best = null;
    for (const tf of [0.2, 0.3, 0.4, 0.5]) for (const zf of [0.3, 0.5, 0.7, 0.9]) for (const pitch of [0.2, 0.28, 0.36, 0.44, 0.52]) for (const dd of [12, 15, 18, 22, 27, 32]) {
      const u = d * tf; W.cam.t = [dir[0] * u, dir[1] * u, L.z * zf]; W.cam.yaw = yaw; W.cam.pitch = pitch; W.cam.d = dd; W.eye();
      const qb = W.project([0, 0, 0.2]), qf = W.project([L.gx + dir[0] * L.rr, L.dist + dir[1] * L.rr, L.z]), qn = W.project([L.gx - dir[0] * L.rr, L.dist - dir[1] * L.rr, L.z]); if (!qb || !qf || !qn) continue;
      const H = W.V.H, by = qb.y / H, ry = (qf.y + qn.y) / 2 / H, open = (qn.y - qf.y) / H;
      const sc = Math.abs(by - 0.8) * 2 + Math.abs(ry - 0.3) - Math.min(open, 0.04) * 6 + dd * 0.004;
      if (!best || sc < best.sc) best = { sc, c: { u, z: L.z * zf, pitch, d: dd } };
    }
    Object.assign(W.cam, keep); W.V.E = E; hoopC = { key, c: best.c }; return best.c;
  }
  function placeManual() { if (camMode !== "manual" || !S.L) return; const { G, yaw } = line(); W.cam.t = [G[0] * 0.45, G[1] * 0.45, 0.8]; W.cam.yaw = yaw + MAN.dy; W.cam.pitch = MAN.pitch; W.cam.d = MAN.d; }
  function toManual() { if (camMode === "manual") return; camMode = "manual"; store.set("cam", camMode); camLabel(); }
  function saveManual() { if (!S.L) return; const { yaw } = line(); MAN.dy = W.wrap(W.cam.yaw - yaw); MAN.pitch = W.cam.pitch; MAN.d = W.cam.d; store.set("man", MAN); }
  function orbit(dx, dy) { toManual(); W.cam.yaw -= dx * 0.008; W.cam.pitch = clamp(W.cam.pitch + dy * 0.006, 0.02, 1.45); saveManual(); }
  function zoom(f) { toManual(); W.cam.d = clamp(W.cam.d * f, 3, 70); saveManual(); }
  function steer(dt, b) {
    const g = want(b); if (!g) return; const e = calm.matches ? 1 : Math.min(1, dt * (g.rate && S.mode !== "ready" ? g.rate : 3)), c = W.cam;
    c.yaw += W.wrap(g.yaw - c.yaw) * e; c.pitch += (g.pitch - c.pitch) * e; c.d += (g.d - c.d) * e; for (let j = 0; j < 3; j++) c.t[j] += (g.t[j] - c.t[j]) * e;
  }
  function camLabel() { $("camb").textContent = "Camera: " + CAMS.find(c => c[0] === camMode)[1]; for (const b of $("cams").querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.cam === camMode); }
  for (const [id, name] of CAMS) { const b = document.createElement("button"); b.dataset.cam = id; b.textContent = name; b.onclick = () => { camMode = id; store.set("cam", id); camLabel(); placeManual(); $("cams").hidden = true; SND.play("click"); }; $("cams").append(b); }
  $("camb").onclick = e => { e.stopPropagation(); $("cams").hidden = !$("cams").hidden; SND.unlock(); };
  camLabel();

  // ---------- Input: pull back and let go, from any camera ----------
  const pad = { x: 0, y: 0, r: 50 }, look = { x: 0, y: 0, r: 40 }, DEAD = 12, ptrs = new Map(); let spotId = null, lookId = null, two = null, spotOn = null;
  // On touch screens a finger hides the small contact pad, so tapping it opens a big copy (the loupe). Tap or drag
  // anywhere on the loupe to place the dot; tap off it, or the small pad again, to close it (owner, 9 Dec 2026).
  const loupe = { x: 0, y: 0, r: 100, open: false };
  const power = r => { r = Math.max(0, r); return r < 0.7 ? r / 0.7 * 0.9 : Math.min(1, 0.9 + (r - 0.7) / 3); };
  function startPos() { return S.sp.id === "fg" ? [0, 0, S.sp.FG.start] : [0, 0, S.sp.R]; }
  // The pull always means the same thing, whatever the camera: it's read as if you were on the Standard camera,
  // so pulling straight down always shoots at the target (owner, 9 Dec 2026)
  function aimStd(sx, sy) {
    const keep = { t: W.cam.t.slice(), yaw: W.cam.yaw, pitch: W.cam.pitch, d: W.cam.d }, E = W.V.E, m = camMode; camMode = "standard";
    const g = want(startPos()); camMode = m; W.cam.t = g.t.slice(); W.cam.yaw = g.yaw; W.cam.pitch = g.pitch; W.cam.d = g.d; W.eye();
    const a = W.aimFrom(startPos(), sx, sy); Object.assign(W.cam, keep); W.V.E = E; return a;
  }
  function read(q) { const dx = q.x - q.x0, dy = q.y - q.y0, d = Math.hypot(dx, dy), raw = (d - DEAD) / (q.full - DEAD), ok = d > DEAD; const angle = ok ? aimStd(-dx, -dy) : null; return { ok: ok && angle !== null, raw, over: raw > 1.05, p: power(raw), angle }; }
  function setSpot(x, y) { let sx = (x - pad.x) / (pad.r * 0.86), sy = (y - pad.y) / (pad.r * 0.86); const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } if (Math.abs(sx) < 0.07) sx = 0; S.spot = { x: sx, y: sy }; }
  function spotAt(c, x, y) { let sx = (x - c.x) / (c.r * 0.86), sy = (y - c.y) / (c.r * 0.86); const l = Math.hypot(sx, sy); if (l > 1) { sx /= l; sy /= l; } S.spot = { x: Math.abs(sx) < 0.05 ? 0 : sx, y: Math.abs(sy) < 0.05 ? 0 : sy }; }
  function spotText(s) { const a = s.x < -0.15 ? "curls right" : s.x > 0.15 ? "curls left" : "", b = s.y > 0.35 ? "high" : s.y < -0.3 ? "low" : ""; return !a && !b ? "Straight" : (b ? b[0].toUpperCase() + b.slice(1) + (a ? ", " + a : "") : a[0].toUpperCase() + a.slice(1)); }
  function shoot(r) {
    S.paused = false; S.T0 = S.T; S.o = S.sp.simulate(S.L, { p: r.p, over: r.over, angle: r.angle, sx: S.spot.x, sy: S.spot.y, wild: (Math.random() - 0.5) * 2 }, S.T0); S.t = 0; S.next = 0; S.mode = "fly"; S.tip = ""; S.newsT = 99;
  }
  cv.addEventListener("pointerdown", e => {
    SND.unlock(); $("cams").hidden = true; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const x = e.clientX, y = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine without */ }
    if (e.button === 2 || e.button === 1) { lookId = e.pointerId; look.lx = x; look.ly = y; return; } // right or middle drag looks around
    if (ptrs.size === 2) { S.pull = null; spotId = null; lookId = null; const [a, b] = [...ptrs.values()]; two = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
    if (Math.hypot(x - look.x, y - look.y) < look.r + 8) { lookId = e.pointerId; look.lx = x; look.ly = y; return; }
    if (S.fade) return;
    if (S.mode === "fly" && S.msg && S.o && !S.sp.ok(S.o.result)) { next(); return; } // tap to skip a miss
    if (S.mode === "result" || S.mode === "replay") return; // buttons below do the rest
    if (S.mode !== "ready") return;
    if (loupe.open) {
      if (Math.hypot(x - loupe.x, y - loupe.y) < loupe.r + 12) { spotId = e.pointerId; spotOn = loupe; spotAt(loupe, x, y); return; }
      loupe.open = false; return; // a tap anywhere else (the small pad included) just closes it
    }
    if (Math.hypot(x - pad.x, y - pad.y) < pad.r + 10) { if (e.pointerType !== "mouse") { loupe.open = true; return; } spotId = e.pointerId; spotOn = null; setSpot(x, y); return; }
    S.pull = { id: e.pointerId, x0: x, y0: y, x, y, full: clamp(Math.min(W.V.W, W.V.H) * 0.4, 100, 160) }; S.newsT = Math.max(S.newsT, 3);
  });
  cv.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; orbit(m.x - two.x, m.y - two.y); if (two.d > 20 && m.d > 20) zoom(two.d / m.d); two = m; return; }
    if (e.pointerId === lookId) { orbit(e.clientX - look.lx, e.clientY - look.ly); look.lx = e.clientX; look.ly = e.clientY; return; }
    if (e.pointerId === spotId) { if (spotOn) spotAt(spotOn, e.clientX, e.clientY); else setSpot(e.clientX, e.clientY); return; }
    if (S.pull && e.pointerId === S.pull.id) { S.pull.x = e.clientX; S.pull.y = e.clientY; }
  });
  function up(e) {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) two = null;
    if (e.pointerId === lookId) { lookId = null; return; } if (e.pointerId === spotId) { spotId = null; spotOn = null; return; }
    if (!S.pull || e.pointerId !== S.pull.id) return; S.pull.x = e.clientX; S.pull.y = e.clientY; const r = read(S.pull); S.pull = null;
    if (e.type === "pointerup" && r.ok && r.raw > 0.02) shoot(r);
  }
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("contextmenu", e => e.preventDefault());
  cv.addEventListener("wheel", e => { e.preventDefault(); zoom(1 + Math.sign(e.deltaY) * 0.08); }, { passive: false });
  // Only the playing field swallows touches: buttons, links and menus get their taps (the Dad Sports home-link fix)
  for (const n of ["touchstart", "touchmove"]) document.addEventListener(n, e => { if (e.cancelable && e.target === cv) e.preventDefault(); }, { passive: false });
  for (const n of ["gesturestart", "gesturechange"]) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  document.addEventListener("keydown", e => {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, el = document.activeElement;
    if (/^Arrow/.test(k) && el !== $("time") || k === " " && !onButton()) e.preventDefault(); // the rest of the keys are actions in js/input.js
    if (k === "+" || k === "=") zoom(0.92); else if (k === "-") zoom(1.08); else if (k === "PageUp") orbit(0, 10); else if (k === "PageDown") orbit(0, -10);
    else if ((k === "," || k === ".") && (S.mode === "result" || S.mode === "replay")) scrubTo(clamp(S.t / S.o.end + (k === "," ? -1 : 1) / 60 / S.o.end, 0, 1));
  });
  // A button that was clicked lets go of the keyboard, so Enter and Space go back to playing; one reached with Tab keeps it
  for (const id of ["tools", "after"]) $(id).addEventListener("click", e => { if (e.detail && document.activeElement && document.activeElement.blur) document.activeElement.blur(); });

  // ---------- Keyboard, controllers, How to play and Settings (studio standard: js/input.js, js/menus.js, js/aim.js) ----------
  const fit = { z: 1, edge: 0 }; // text and pads on the canvas grow with the text size setting; edge is the TV margin
  function playing() { return !!S.run && !menus.top() && S.mode !== "menu" && S.mode !== "over" && S.mode !== "pause"; }
  function onButton() { const el = document.activeElement; return !!el && /^(BUTTON|A|INPUT)$/.test(el.tagName); }
  function nextCam() { const i = CAMS.findIndex(c => c[0] === camMode); camMode = CAMS[(i + 1) % CAMS.length][0]; store.set("cam", camMode); camLabel(); placeManual(); SND.play("click"); }
  const input = ML.input.create({
    actions: {
      aim: { keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyS", "KeyA", "KeyD"], pad: [12, 13, 14, 15], label: "Aim, and set the power", touch: "Pull back anywhere" },
      confirm: { keys: ["Enter", "Space"], pad: [0], label: "Shoot, skip a miss, next level", touch: "Let go" },
      dot: { keys: ["ShiftLeft", "ShiftRight"], pad: [2], label: "Hold and aim to set curl and height (or use the right stick)", touch: "Tap the ball pad" },
      back: { keys: ["Escape", "Backspace"], pad: [1], label: "Cancel the shot" },
      camera: { keys: ["KeyC"], pad: [3], label: "Next camera", touch: "Camera" },
      turnL: { keys: ["KeyQ"], pad: [4], label: "Turn the camera left", touch: "Drag Look" },
      turnR: { keys: ["KeyE"], pad: [5], label: "Turn the camera right", touch: "Drag Look" },
      near: { keys: ["Equal", "NumpadAdd"], pad: [7], label: "Zoom in", touch: "Pinch" },
      far: { keys: ["Minus", "NumpadSubtract"], pad: [6], label: "Zoom out", touch: "Pinch" },
      again: { keys: ["KeyR"], pad: [2], label: "After a hit: replay. Left and right scrub, down is slow motion", touch: "Replay" },
      pause: { keys: ["Escape", "KeyP"], pad: [9], label: "Pause", touch: "Pause" },
      help: { keys: ["KeyH", "Slash"], pad: [8], label: "How to play" },
      mute: { keys: ["KeyM"], pad: [], label: "Sound on or off", touch: "Sound" }
    },
    onPause: pause,
    onPauseKey() { if (menus.top()) return; if (S.mode === "pause") resume(); else if (playing() && !(input.device() === "keyboard" && aim.cancel())) pause(); } // Esc puts an aimed shot away first
  });
  const aim = ML.pullAim({
    input, dead: DEAD, most: 1.4,
    ready: () => S.mode === "ready" && !S.fade, get: () => S.pull, set: q => { S.pull = q; if (q) { S.newsT = Math.max(S.newsT, 3); loupe.open = false; $("cams").hidden = true; } },
    start() { const w = W.V.W, h = W.V.H, full = Math.min(clamp(Math.min(w, h) * 0.4, 100, 160) * Math.min(1.4, fit.z), (h - 60) / 1.4); return { x0: Math.max(w * 0.3, full * 0.7), y0: h - full * 1.14 - 14 - fit.edge, full }; },
    spot: () => S.spot, setSpot: (x, y) => { S.spot = { x, y }; },
    shoot(q) { const r = read(q); if (r.ok) { SND.unlock(); shoot(r); input.rumble(undefined, 90, 0.3 + 0.5 * r.p); } }
  });
  let slowHeld = false, frameT = 0, booted = false;
  const menus = ML.menus({
    input,
    screen: () => S.mode === "menu" ? $("menu") : S.mode === "over" ? $("over") : S.mode === "pause" ? $("pause") : null,
    help: "<p>Pick a sport and put the ball through the glowing frame. Every level is a little harder, and three misses end the run.</p><ul>" +
      "<li>Pull back and let go to shoot. Pull farther for more power, but past 100% is too much.</li>" +
      "<li>The dots show the start of the shot, with the wind and the curl in it.</li>" +
      "<li>The dot on the ball pad sets curl and height: low on the ball goes high, off to one side curls.</li>" +
      "<li>Pulling straight down always shoots at the target, wherever the camera is.</li></ul>",
    table: ["aim", "confirm", "dot", "back", "camera", "turnL", "turnR", "near", "far", "again", "pause", "help", "mute"],
    rows: ["sound", "volume", "text", "motion", "swap", "rumble"],
    oldMute: "skyfield-mute",
    beforeOpen() { if (playing()) pause(); },
    apply(s, zoom) {
      SND.setVolume(s.volume); SND.mute(!s.sound); if (s.sound && S.L && S.mode !== "menu") SND.setWind(S.L.wind);
      $("mute").setAttribute("aria-pressed", !s.sound); $("mute").textContent = s.sound ? "Sound on" : "Sound off";
      fit.z = zoom; fit.edge = s.text === "tv" && Math.min(innerWidth, innerHeight) >= 600 ? Math.min(innerWidth, innerHeight) * 0.05 : 0; if (!booted) return; thumbW = 0; if (S.mode === "menu") thumbs(); else aim.refit();
    },
    frame(io) {
      const now = performance.now(), dt = Math.min(0.05, (now - frameT) / 1000); frameT = now; if (!playing()) return;
      const done = S.mode === "result" || S.mode === "replay", go = input.pressed("confirm") && !(input.device() === "keyboard" && onButton());
      if (input.device() === "pad") SND.unlock();
      const turn = (input.down("turnR") ? 1 : 0) - (input.down("turnL") ? 1 : 0); if (turn) orbit(turn * 260 * dt, 0);
      if (io.held("near")) zoom(1 - dt); else if (io.held("far")) zoom(1 + dt);
      if (input.pressed("camera")) nextCam();
      if (S.mode === "ready") { aim.update(dt); if (input.pressed("back")) aim.cancel(); else if (go) aim.fire(); return; }
      if (S.mode === "fly") { if (go && S.msg && S.o && !S.sp.ok(S.o.result)) next(); return; }
      if (!done || S.fade) return;
      if (go) { next(); return; }
      if (input.pressed("again")) { replay(); return; }
      if (document.activeElement === $("time") && input.device() === "keyboard") return;
      const m = input.move(); if (Math.abs(m.x) > 0.4) scrubTo(clamp((S.t + m.x * dt * 0.8) / S.o.end, 0, 1));
      const down = m.y > 0.6; if (down && !slowHeld) $("slow").click(); slowHeld = down;
    }
  });

  // ---------- Screens ----------
  function show(id) { for (const s of ["menu", "over", "pause"]) $(s).hidden = s !== id; $("hud").hidden = $("tools").hidden = !!id && id !== "pause"; if (id) { const b = $(id).querySelector("[data-ml-default]") || $(id).querySelector("button"); if (b) b.focus({ preventScroll: true }); } else if (document.activeElement) document.activeElement.blur(); }
  function resume() { if (S.mode !== "pause") return; S.mode = S.was || "ready"; show(null); }
  function pause() { if (!S.run || S.mode === "menu" || S.mode === "over" || S.mode === "pause") return; $("cams").hidden = true; S.was = S.mode; S.mode = "pause"; S.pull = null; show("pause"); }
  function menu() { S.mode = "menu"; S.run = null; SND.setWind(0); bests(); show("menu"); }
  function bests() { for (const k of Object.keys(MODES)) { const e = $("best-" + k); if (e) e.textContent = S.best[k] ? "Best " + S.best[k] : ""; } }
  // Replays: play, pause, scrub and slow motion. The camera stays free the whole time.
  function replay() { if (!S.o || (S.mode !== "result" && S.mode !== "replay")) return; SND.play("click"); if (S.mode === "replay" && !S.paused) { S.paused = true; scrubLook(); return; } if (S.t >= S.o.end - 0.02) { S.t = 0; S.next = 0; } else S.next = S.o.ev.findIndex(e => e.t > S.t) < 0 ? S.o.ev.length : S.o.ev.findIndex(e => e.t > S.t); S.mode = "replay"; S.paused = false; scrubLook(); }
  function scrubTo(u) { if (!S.o) return; S.mode = "replay"; S.paused = true; S.t = u * S.o.end; scrubLook(); }
  function scrubLook() { const p = $("playb"), on = S.mode === "replay" && !S.paused; p.textContent = on ? "Pause" : S.mode === "replay" ? "Play" : "Replay"; p.setAttribute("aria-label", on ? "Pause the replay" : "Play the replay"); $("slow").setAttribute("aria-pressed", S.rate < 1); }
  S.rate = 1; S.paused = false;
  $("time").addEventListener("input", e => scrubTo(e.target.value / 1000));
  $("slow").onclick = () => { S.rate = S.rate < 1 ? 1 : 0.25; SND.play("click"); scrubLook(); };
  for (const b of document.querySelectorAll("#menu .sport")) b.onclick = () => { SND.unlock(); SND.play("click"); newRun(b.dataset.kind); };
  $("again").onclick = () => { SND.play("click"); newRun(S.run.kind); };
  window.MLShare($("share"), () => "I reached level " + S.run.level + " of " + MODES[S.run.kind].name + " in Skyfield. Score: " + S.run.score + (cheat ? " (with the path cheat on)" : "") + "\nhttps://memoryleakgames.com/skyfield/");
  $("tomenu").onclick = menu; $("quit").onclick = menu;
  $("resume").onclick = resume;
  $("pauseb").onclick = e => { e.stopPropagation(); pause(); };
  $("next").onclick = next; $("playb").onclick = replay;
  $("mute").onclick = () => menus.mute();

  // The look: the realm (floating island, blocks, glowing frames). The poster look was retired on 9 Dec 2026.
  const ART = () => EO.REALM;

  // ---------- Aim guides ----------
  let cheat = store.get("cheat", false);
  function cheatLook() { $("cheat").setAttribute("aria-pressed", cheat); $("cheat").textContent = cheat ? "Path cheat: on" : "Path cheat: off"; $("cheattag").hidden = !cheat; }
  $("cheat").onclick = () => { cheat = !cheat; store.set("cheat", cheat); SND.play("click"); cheatLook(); }; cheatLook();
  function dot3(p, r, fill, a) { const q = W.project(p); if (!q) return; const g = W.V.ctx, s = Math.max(2.5, q.k * r); g.globalAlpha = a; g.fillStyle = "rgba(20,16,40,0.3)"; g.beginPath(); g.arc(q.x, q.y, s + 2, 0, 7); g.fill(); g.fillStyle = fill; g.beginPath(); g.arc(q.x, q.y, s, 0, 7); g.fill(); g.globalAlpha = 1; }
  function arc(o, col) {
    // the first few meters of the real flight, so curl and height show from any camera
    const lim = S.sp.id === "fg" ? 5 : Math.min(6.5, S.L.dist * 0.32), pts = o.pts, keep = [];
    for (let i = 2; i < pts.length; i += 2) { const p = pts[i]; if (Math.hypot(p[0], p[1]) > lim) break; keep.push(p); }
    for (const p of keep) { W.shadow([p[0], p[1]], 0.05, 0.25); }
    keep.forEach((p, i) => dot3(p, 0.07, col, 1 - i / (keep.length + 3) * 0.6));
  }
  function path(o) {
    // the cheat: the ball's whole path, wall, keeper and posts included. Gold means it goes in.
    let n = Math.min(o.pts.length, Math.round(o.end * 60) + 1); const cut = S.sp.id === "bank" ? Math.ceil((o.bank ? o.bank.t + 0.15 : o.hitAt.length ? o.hitAt[0].t : o.when) * 60) : S.sp.id === "hoop" ? Math.ceil((o.cross ? o.cross.t : o.rim ? o.rim.t : o.hitAt.length ? o.hitAt[0].t : o.when) * 60) : S.sp.id === "chip" ? Math.ceil((o.land ? o.land.t : o.hitAt.length ? o.hitAt[0].t : o.when) * 60) : o.pts.findIndex(p => p[1] >= S.L.dist); if (cut > 0) n = Math.min(n, cut + 1);
    const g = W.V.ctx, good = S.sp.ok(o.result), col = good ? "#ffc845" : "#fff";
    const stroke = (z0, lw, s, a) => { g.globalAlpha = a; g.strokeStyle = s; g.lineWidth = lw; g.lineJoin = g.lineCap = "round"; g.beginPath(); let on = false; for (let i = 0; i < n; i++) { const p = o.pts[i], q = W.project(z0 === null ? p : [p[0], p[1], 0.02]); if (!q) { on = false; continue; } if (on) g.lineTo(q.x, q.y); else { g.moveTo(q.x, q.y); on = true; } } g.stroke(); g.globalAlpha = 1; };
    const out = "rgba(20,16,40,0.4)"; stroke(0, 3, out, 0.3); stroke(null, 7, out, 1); stroke(null, 3.5, col, 1);
    dot3(o.pts[n - 1], 0.16, col, 1);
  }

  // ---------- Drawing the controls (screen pixels) ----------
  const H = () => W.V.H;
  function text(s, x, y, size, col, align) { return soft(s, x, y, size, col, align); }
  // the realm's text: no outlines, a soft shadow
  function soft(s, x, y, size, col, align) { const g = W.V.ctx; size = Math.min((fit.edge ? Math.max(size, 17.5) : size) * fit.z, align ? 999 : Math.max(size, (W.V.W - 24 - 2 * fit.edge) / (s.length * 0.56))); g.font = "600 " + Math.round(size * 0.92) + "px Rubik, system-ui, sans-serif"; g.textAlign = align || "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(20,16,40,0.55)"; g.shadowBlur = 10; g.shadowOffsetY = 1; g.fillStyle = col === "#ffc845" ? "#FFF1C9" : col || "#fff"; g.fillText(s, x, y); g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0; }
  const UI = () => ({ pad: "rgba(250,247,240,0.82)", edge: "rgba(43,37,64,0.28)", lw: 1.5, ink: "#2B2540", dot: "#FF8E78", dotEdge: "rgba(43,37,64,0.5)", out: "rgba(20,16,40,0.35)" });
  // The loupe: a big contact pad in the middle of the screen, with the reading
  function drawLoupe(g, w, h, ui) {
    // centered on screen (owner, 9 Dec 2026); on short screens it sits low, clear of the top buttons
    let r = Math.min(130 * fit.z, w * 0.36, (h - 66) / 2), x = w / 2, y = Math.max(h / 2, r + 58), side = false;
    if (y + r > h - 8) y = h - r - 8;
    if (y - r - 28 < 50) side = true; // no room above for the reading: put it beside
    loupe.x = x; loupe.y = y; loupe.r = r;
    g.save(); g.shadowColor = "rgba(20,16,40,0.35)"; g.shadowBlur = 18; g.fillStyle = "rgba(255,231,163,0.97)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
    g.strokeStyle = ui.edge; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.strokeStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.43, 0, 7); g.stroke();
    const lab = (s, lx, ly, al) => { g.font = "600 11px Rubik, system-ui, sans-serif"; g.fillStyle = "rgba(43,37,64,0.55)"; g.textAlign = al; g.textBaseline = "middle"; g.fillText(s, lx, ly); };
    lab("Low", x, y - r + 12, "center"); lab("High", x, y + r - 12, "center"); lab("Curl right", x - r + 8, y - 10, "left"); lab("Curl left", x + r - 8, y - 10, "right");
    g.fillStyle = ui.dot; g.strokeStyle = ui.dotEdge; g.lineWidth = 2; g.beginPath(); g.arc(x + S.spot.x * r * 0.86, y + S.spot.y * r * 0.86, Math.max(9, r * 0.11), 0, 7); g.fill(); g.stroke();
    if (side) text(spotText(S.spot), x - r - 12, y, 14, "#fff", "right"); else text(spotText(S.spot), x, y - r - 14, 14, "#fff");
  }
  function controls(b) {
    const ui = UI();
    const g = W.V.ctx, w = W.V.W, h = W.V.H, small = h < 420;
    const z = Math.min(fit.z, 2.4), e = fit.edge; pad.r = (small ? 36 : 48) * z; pad.x = w - pad.r - 16 - e; pad.y = h - pad.r - (small ? 12 : 22) - e; look.r = (small ? 26 : 32) * z; look.x = look.r + 16 + e; look.y = h - look.r - (small ? 12 : 22) - e;
    // the look-around pad
    g.globalAlpha = 0.9; g.fillStyle = ui.pad; g.strokeStyle = ui.edge; g.lineWidth = ui.lw; g.beginPath(); g.arc(look.x, look.y, look.r, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = ui.ink; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.save(); g.translate(look.x + Math.cos(a) * look.r * 0.55, look.y + Math.sin(a) * look.r * 0.55); g.rotate(a); g.beginPath(); g.moveTo(5, 0); g.lineTo(-3, -5); g.lineTo(-3, 5); g.closePath(); g.fill(); g.restore(); }
    g.beginPath(); g.arc(look.x, look.y, look.r * 0.2, 0, 7); g.fill();
    if (!small) text("Look", look.x, look.y - look.r - 12 * z, 13);
    if (S.mode === "ready") {
      // the contact pad: where on the ball you strike it
      g.fillStyle = "rgba(255,231,163,0.9)"; g.strokeStyle = ui.edge; g.lineWidth = ui.lw; g.beginPath(); g.arc(pad.x, pad.y, pad.r, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(pad.x - pad.r, pad.y); g.lineTo(pad.x + pad.r, pad.y); g.moveTo(pad.x, pad.y - pad.r); g.lineTo(pad.x, pad.y + pad.r); g.stroke();
      g.fillStyle = ui.dot; g.strokeStyle = ui.dotEdge; g.lineWidth = ui.lw; g.beginPath(); g.arc(pad.x + S.spot.x * pad.r * 0.86, pad.y + S.spot.y * pad.r * 0.86, small ? 8 : 10, 0, 7); g.fill(); g.stroke();
      if (loupe.open) drawLoupe(g, w, h, ui);
      else text(spotText(S.spot), w - 14 - e, pad.y - pad.r - 13 * z, small ? 12 : 14, "#fff", "right");
    }
    if (S.pull) {
      const q = S.pull, v = read(q), col = v.over ? "#ff5a45" : v.p >= 0.98 ? "#ffc845" : "#fff";
      g.strokeStyle = "#fff"; for (const [raw, lw, a] of [[1, 3, 0.8], [0.35, 1.5, 0.4], [0.7, 1.5, 0.4]]) { g.globalAlpha = a; g.lineWidth = lw; g.beginPath(); g.arc(q.x0, q.y0, DEAD + raw * (q.full - DEAD), 0, 7); g.stroke(); }
      g.globalAlpha = 1; g.lineCap = "round"; for (const [lw, s] of [[7, ui.out], [4, col]]) { g.strokeStyle = s; g.lineWidth = lw; g.beginPath(); g.moveTo(q.x0, q.y0); g.lineTo(q.x, q.y); g.stroke(); }
      if (v.ok) {
        // the shot is worked out as you aim: dots follow the start of its real flight through the air, with shadows on the grass
        const o = S.sp.simulate(S.L, { p: v.p, over: v.over, angle: v.angle, sx: S.spot.x, sy: S.spot.y, wild: 0 }, S.T);
        if (cheat) path(o); else arc(o, col);
        const word = v.over ? "Too much" : Math.round(v.p * 100) + "%"; const up = q.id === "keys" ? 30 * z : q.full + 22; text(word, clamp(q.x0, 60, w - 60), clamp(q.y0 - up, 24, h - 24), small ? 20 : 26, col);
      }
    }
    const top = (small ? 70 : w < 560 ? 184 : 104) * (small ? 1 : z) + e;
    if (S.mode === "ready" && (S.tip || S.newsT < 6) && !S.pull && !loupe.open) { const s = S.tip ? howTo() : S.news; if (s) text(s, w / 2, small ? h * 0.34 : top + 10, Math.min(small ? 15 : 19, (w - 24) / (s.length * 0.56))); }
    if ((S.mode === "result" || (S.mode === "fly" && S.t > S.o.when)) && S.msg) {
      const big = S.sp.ok(S.o.result), my = small ? h * 0.3 : w < 560 ? top + 14 : Math.max(top + 40, h * 0.2); text(S.msg, w / 2, my, big ? Math.min(small ? 38 : 60, w / (S.msg.length * 0.62)) : Math.min(small ? 18 : 26, (w - 24) / (S.msg.length * 0.55)), big ? "#ffc845" : "#fff");
      if (S.sub) text(S.sub, w / 2, my + (small ? 30 : 46 * z), small ? 14 : 18);
    }
    if (S.mode === "replay") text(S.paused ? "Paused" : S.rate < 1 ? "Slow motion" : "Replay", w / 2, small ? 22 : top - 10, small ? 13 : 16);
    void b;
  }

  // ---------- The loop ----------
  function step(dt) {
    S.T += dt; S.newsT += dt;
    if (S.fade) { const f = S.fade; f.t += dt; if (!f.done && f.t >= f.dur / 2) { f.done = true; f.go(); } if (f.t >= f.dur) S.fade = null; }
    if (S.mode === "fly" || (S.mode === "replay" && !S.paused)) {
      const o = S.o; S.t += dt * (S.mode === "replay" ? S.rate : 1);
      while (S.next < o.ev.length && o.ev[S.next].t <= S.t) { const e = o.ev[S.next++]; SND.play(e.what, e.v); }
      if (S.mode === "fly" && S.t >= o.when && !S.msg) { S.msg = " "; finish(); S.mode = "fly"; $("after").hidden = true; }
      if (S.mode === "fly" && S.msg && !S.sp.ok(o.result) && S.t >= o.when + 1.6) { next(); return; }
      if (S.mode === "replay" && S.t >= o.end) { S.t = o.end; S.paused = true; scrubLook(); }
      else if (S.mode === "fly" && S.sp.ok(o.result) && S.t >= o.end) { S.mode = "result"; S.t = o.end; $("after").hidden = false; scrubLook(); }
    }
    if (S.o && (S.mode === "result" || S.mode === "replay") && document.activeElement !== $("time")) $("time").value = Math.round(1000 * S.t / S.o.end);
  }
  let then = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - then) / 1000 || 0); then = now;
    if (S.L && S.mode !== "menu") {
      if (S.mode !== "pause" && S.mode !== "over") step(dt);
      const b = EO.BALL.at(S.o, S.t, startPos()); steer(dt, b); W.eye();
      const g = W.V.ctx; g.setTransform(W.V.DPR, 0, 0, W.V.DPR, 0, 0);
      ART()[S.sp.id]({ L: S.L, o: S.o, t: S.t, T: S.mode === "ready" || S.mode === "result" ? S.T : S.T0 + S.t, sp: S.sp });
      controls(b);
      if (S.fade) { const f = S.fade, a = 1 - Math.abs(2 * f.t / f.dur - 1); g.globalAlpha = Math.max(0, Math.min(1, a * 1.15)); g.fillStyle = (EO.REALM.PAL[S.sp.id] || EO.REALM.PAL.soccer).haze; g.fillRect(0, 0, W.V.W, W.V.H); g.globalAlpha = 1; }
    } else idle(dt);
    requestAnimationFrame(frame);
  }
  // Behind the menu: a slow drone shot of an empty free kick
  function idle(dt) {
    S.T += dt; if (!S.demo) { S.demo = SP.soccer.layout(4, () => 0.6); }
    S.sp = SP.soccer; S.L = S.demo; const G = S.sp.target(S.L, S.T); W.cam.t = [G[0] * 0.45, G[1] * 0.45, 0.6]; W.cam.yaw = Math.atan2(G[0], G[1]) + Math.sin(S.T * 0.08) * 1.1 + 0.4; W.cam.pitch = 0.3; W.cam.d = 85; W.eye();
    W.V.ctx.setTransform(W.V.DPR, 0, 0, W.V.DPR, 0, 0); ART().soccer({ L: S.L, o: null, t: 0, T: S.T, sp: S.sp }); S.L = null;
  }
  function size() { W.resize(cv); }
  addEventListener("resize", size); size();
  // Menu pictures: each sport's button shows a real frame of it, drawn once by the game's own renderer at the
  // Standard camera (polish pass, 9 Dec 2026). Redrawn only if the buttons change size a lot.
  let thumbW = 0, thumbH = 0;
  function thumbs() {
    const btn = document.querySelector("#menu .sport"); if (!btn) return; const bw = btn.clientWidth, ph = matchMedia("(max-height: 440px)").matches ? 30 : 64; if (!bw || (Math.abs(bw - thumbW) < 40 && ph === thumbH)) return; thumbW = bw; thumbH = ph;
    const keepV = { W: W.V.W, H: W.V.H, DPR: W.V.DPR, ctx: W.V.ctx, E: W.V.E }, keepC = { t: W.cam.t.slice(), yaw: W.cam.yaw, pitch: W.cam.pitch, d: W.cam.d }, keepS = { sp: S.sp, L: S.L, mode: S.mode, o: S.o }, m = camMode;
    const oc = document.createElement("canvas"), ctx = oc.getContext("2d");
    try {
      camMode = "standard"; S.mode = "ready"; S.o = null;
      for (const b of document.querySelectorAll("#menu .sport")) {
        const id = MODES[b.dataset.kind].sports[0], sp = SP[id], tw = Math.min(640, Math.max(160, b.clientWidth)), th = Math.round(tw * ph / Math.max(1, b.clientWidth)); oc.width = tw * 2; oc.height = th * 2; let seed = 11; const L = sp.layout(2, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
        S.sp = sp; S.L = L; W.V.W = tw; W.V.H = th; W.V.DPR = 2; W.V.ctx = ctx; ctx.setTransform(2, 0, 0, 2, 0, 0);
        // the things that make each sport, framed to fill the picture from a slightly angled view
        const G = sp.target(L, 2), x = G[0], Y = L.dist, pts = id === "soccer" ? [[x - L.w * 1.3, Y, 0], [x + L.w * 1.3, Y, L.h + 0.6], [x, Y - 5, 0]]
          : id === "fg" ? [[x - L.w, Y, 0], [x + L.w, Y, sp.FG.top9]] : id === "chip" ? [[x - L.a, Y - L.a, L.h], [x + L.a, Y + L.a, L.h - 1.5]]
          : id === "hoop" ? [[x - L.rr * 1.5, Y, L.z + 0.2], [x + L.rr * 1.5, Y, L.z], [x, Y, L.h + 0.2]]
          : [[L.panel.x, L.panel.y, 0], [L.panel.x, L.panel.y, L.panel.z + L.panel.h / 2], [x - L.w, Y, 0], [x + L.w, Y, L.h], [L.block.x, L.block.y, L.block.h]];
        const c = [0, 1, 2].map(k => pts.reduce((a, p) => a + p[k], 0) / pts.length), yaw = Math.atan2(c[0], c[1]) - 0.3;
        W.V.W = tw; W.V.H = th; Object.assign(W.cam, { t: c, yaw, pitch: id === "hoop" ? 0.45 : id === "chip" ? 0.3 : 0.16 });
        let lo = 2, hi = 120; for (let n = 0; n < 24; n++) { W.cam.d = (lo + hi) / 2; W.eye(); const fits = pts.every(p => { const q = W.project(p); return q && q.x > tw * 0.12 && q.x < tw * 0.88 && q.y > th * 0.12 && q.y < th * 0.9; }); if (fits) hi = W.cam.d; else lo = W.cam.d; }
        W.cam.d = hi; W.eye();
        ART()[id]({ L, o: null, t: 0, T: 2, sp });
        b.style.backgroundImage = "url(" + oc.toDataURL("image/jpeg", 0.82) + ")"; b.classList.add("pic");
      }
    } catch (e) { /* the buttons work without pictures */ }
    camMode = m; Object.assign(W.V, keepV); Object.assign(W.cam, keepC); Object.assign(S, keepS); hoopC = null;
  }
  addEventListener("resize", () => { if (S.mode === "menu") thumbs(); });
  booted = true; bests(); show("menu"); thumbs(); requestAnimationFrame(frame);
  EO.GAME = { S, newRun, next, shoot: r => shoot(r), want, get cam() { return camMode; } }; // for testing in the console
})();
