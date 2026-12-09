// node test/window.js : how big the window of good shots is per level (grid over power, loft, curl, aim). 0 = impossible.
require("../js/sports.js"); const S = globalThis.EO.SPORTS;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const id of ["soccer", "fg"]) for (const k of [0, 1, 3, 5, 7, 9, 12, 16, 24, 40]) {
  let tot = 0, lay = 0, zero = 0;
  for (let r = 0; r < 4; r++) {
    const sp = S[id], L = sp.layout(k, rnd), aim = Math.atan2(L.gx, L.dist); let good = 0, n = 0;
    for (let p = 0.3; p <= 1.001; p += 0.05) for (let sy = -1; sy <= 1.001; sy += 0.25) for (let sx = -1; sx <= 1.001; sx += 0.25) for (let a = -0.3; a <= 0.301; a += 0.01) { n++; const o = sp.simulate(L, { p, sy, sx, angle: aim + a, over: false }, 0); if (sp.ok(o.result)) good++; }
    tot += good / n; lay++; if (!good) zero++;
  }
  console.log(id, k, "window", (100 * tot / lay).toFixed(2) + "%", zero ? "IMPOSSIBLE in " + zero + "/4" : "");
}
