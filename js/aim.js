/* Pull-back shots without a pointer (Dec 12, 2026). The same file in Skyfield and Dad Sports. Needs js/input.js.
 *
 * Arrow keys, WASD, the D-pad or the left stick steer the same pull a mouse or finger makes: left and right aim,
 * up adds power, down eases off. Nothing moves until the confirm button lets go, so a careful shot needs no
 * careful thumb. Holding longer moves faster. Power stops at 100%; press up again to pull too hard.
 * The right stick, or the same directions with the "dot" action held, move the dot on the ball.
 *
 * var aim = ML.pullAim({
 *   input: input, dead: 12, most: 1.13,     // dead: the pull's dead zone in pixels; most: widest angle
 *   ready: function () {},                  // may the player aim right now?
 *   get: function () {}, set: function (q) {},   // the game's current pull (or null)
 *   start: function () {},                  // { x0, y0, full }: where to draw the pull, and how long a full one is
 *   spot: function () {}, setSpot: function (x, y) {},   // the dot, -1..1
 *   shoot: function (q) {},
 * });
 * aim.update(dt) each frame during play; aim.fire() on confirm; aim.cancel() -> true if it put a pull away;
 * aim.reset() for a new target.
 */
(function () {
  "use strict";
  var ML = (window.ML = window.ML || {});
  ML.pullAim = function (o) {
    var a = 0, raw = 0.55, hx = 0, hy = 0, hd = 0, stop = false, spare = 0;
    function mine() { var q = o.get(); return q && q.id === "keys" ? q : null; }
    function place(q) { var d = o.dead + raw * (q.full - o.dead); q.x = q.x0 - Math.sin(a) * d; q.y = q.y0 + Math.cos(a) * d; }
    function open() { var s = o.start(), q = { id: "keys", x0: s.x0, y0: s.y0, x: s.x0, y: s.y0, full: s.full }; place(q); o.set(q); return q; }
    // how fast: slow at first for fine work, then quicker; a stick's tilt counts too
    function rate(held, lo, hi) { var u = Math.min(1, Math.max(0, held - 0.15) / 0.9); return lo + (hi - lo) * u * u; }
    return {
      update: function (dt) {
        var q = o.get();
        if (!o.ready()) { if (mine()) o.set(null); return; }
        if (q && !mine()) return; // a finger or mouse is pulling
        var m = o.input.move(), d = o.input.aim(), dot = o.input.down("dot");
        if (dot && (m.x || m.y)) { d = m; m = { x: 0, y: 0 }; }
        if (d.x || d.y) {
          hd += dt;
          var s = o.spot(), v = rate(hd, 0.5, 1.8) * dt, x = s.x + d.x * v, y = s.y + d.y * v, l = Math.hypot(x, y);
          if (l > 1) { x /= l; y /= l; }
          o.setSpot(x, y);
        } else hd = 0;
        if (m.x || m.y) {
          if (!mine()) { open(); spare = 0.12; } // the first press only shows the aim
          spare -= dt;
          if (Math.abs(m.x) < 0.35 * Math.abs(m.y)) m.x = 0; else if (Math.abs(m.y) < 0.35 * Math.abs(m.x)) m.y = 0; // a thumb is never quite straight
          hx = m.x ? hx + dt : 0; hy = m.y ? hy + dt : 0;
          if (spare <= 0) {
            a = Math.max(-o.most, Math.min(o.most, a + m.x * rate(hx, 0.1, 1.1) * dt));
            var was = raw;
            if (!m.y) stop = false;
            else if (!(stop && m.y < 0)) {
              raw = Math.max(0.03, Math.min(1.12, raw - m.y * rate(hy, 0.12, 0.8) * dt));
              if (m.y < 0 && was < 1 && raw >= 1) { raw = 1; stop = true; }
            }
          }
        } else { hx = hy = 0; stop = false; }
        if ((q = mine())) place(q);
      },
      fire: function () {
        if (!o.ready()) return;
        var q = o.get();
        if (q && !mine()) return;
        if (!q) { open(); return; }
        o.set(null); o.shoot(q);
      },
      cancel: function () { if (!mine()) return false; o.set(null); return true; },
      reset: function () { a = 0; raw = 0.55; },
      refit: function () { if (mine()) open(); }
    };
  };
})();
