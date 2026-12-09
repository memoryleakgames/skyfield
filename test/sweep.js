// node test/sweep.js : for each level, try many shots and report the best success rate a player could find.
require("../js/sports.js"); const S = globalThis.EO.SPORTS;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const id of ["soccer", "fg"]) for (const k of [0, 2, 4, 6, 8, 10, 14, 20]) {
  const sp = S[id], L = sp.layout(k, rnd), aim = Math.atan2(L.gx, L.dist); let good = 0, n = 0, why = {};
  for (let i = 0; i < 1500; i++) {
    const s = { p: 0.4 + 0.6 * rnd(), sx: (rnd() - 0.5) * 1.6, sy: (rnd() - 0.5) * 1.6, angle: aim + (rnd() - 0.5) * 0.35, over: false };
    const o = sp.simulate(L, s, rnd() * 10); n++; if (sp.ok(o.result)) good++; why[o.result] = (why[o.result] || 0) + 1;
  }
  console.log(id, "k", k, id === "fg" ? L.yards + "yd wind " + L.wind : "dist " + L.dist.toFixed(1) + " w " + L.w.toFixed(2) + " wall " + L.wall.length + (L.jump ? " jump" : "") + " wind " + L.wind, "random-shot success", (100 * good / n).toFixed(1) + "%", JSON.stringify(why));
}
