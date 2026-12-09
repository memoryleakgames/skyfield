# python tools/make_icons.py : draws the home-screen icons (a pictogram player leaping for a ball on a sunny field).
import math
from PIL import Image, ImageDraw
INK, SUN, TURF, PAPER, SLATE = (30, 35, 40), (255, 200, 69), (34, 170, 58), (250, 247, 240), (76, 89, 102)
# the 'jump' pose from js/figures.js, meters, y up
P = {"head": (0, 1.76), "sh": [(-0.21, 1.49), (0.21, 1.49)], "hip": [(-0.13, 0.97), (0.13, 0.97)],
     "arms": [[(-0.2, 1.45), (-0.3, 1.75), (-0.26, 2.08)], [(0.2, 1.45), (0.3, 1.75), (0.26, 2.08)]],
     "legs": [[(-0.1, 0.97), (-0.16, 0.55), (-0.1, 0.12), (-0.2, 0.06)], [(0.1, 0.97), (0.16, 0.55), (0.1, 0.12), (0.2, 0.06)]]}
def icon(size, slate):
    S = 4; n = size * S; im = Image.new("RGB", (n, n), SLATE if slate else SUN); d = ImageDraw.Draw(im)
    m = n * (0.1 if slate else 0); inner = (m, m, n - m, n - m)
    if slate: d.rectangle(inner, fill=SUN)
    w = n - 2 * m; d.rectangle((m, m + w * 0.72, n - m, n - m), fill=TURF); d.rectangle((m, m + w * 0.72, n - m, m + w * 0.72 + w * 0.02), fill=PAPER)
    k = w * 0.33; ox, oy = m + w * 0.42, m + w * 0.86
    T = lambda p: (ox + p[0] * k, oy - p[1] * k)
    def quad(a, b, wa, wb):
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; nx, ny = -dy / l, dx / l
        d.polygon([T((a[0] + nx * wa / 2, a[1] + ny * wa / 2)), T((b[0] + nx * wb / 2, b[1] + ny * wb / 2)), T((b[0] - nx * wb / 2, b[1] - ny * wb / 2)), T((a[0] - nx * wa / 2, a[1] - ny * wa / 2))], fill=INK)
    d.polygon([T(P["sh"][0]), T(P["sh"][1]), T(P["hip"][1]), T(P["hip"][0])], fill=INK)
    for pts, w0, w1 in [(a, 0.138, 0.084) for a in P["arms"]] + [(l, 0.172, 0.102) for l in P["legs"]]:
        mid = (w0 + w1) / 2; quad(pts[0], pts[1], w0, mid); quad(pts[1], pts[2], mid, w1); c = T(pts[1]); r = mid / 2 * k; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=INK)
        if len(pts) > 3: quad(pts[2], pts[3], 0.108, 0.05)
    c = T(P["head"]); r = 0.145 * k; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=INK)
    b = T((0.62, 2.12)); r = 0.24 * k; d.ellipse((b[0] - r, b[1] - r, b[0] + r, b[1] + r), fill=PAPER, outline=INK, width=int(0.06 * k)); r2 = r * 0.35; d.ellipse((b[0] - r2, b[1] - r2, b[0] + r2, b[1] + r2), fill=INK)
    return im.resize((size, size), Image.LANCZOS)
for s in (180, 192, 512): icon(s, True).save(f"icons/icon-{s}.png")
icon(32, False).save("icons/icon-32.png")
print("ok")
