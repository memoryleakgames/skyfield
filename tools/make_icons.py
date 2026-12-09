# python tools/make_icons.py : draws the home-screen icons in the realm look: a floating island in a dusk sky,
# a thin glowing frame above it and the orb on its way through.
from PIL import Image, ImageDraw, ImageFilter
SKY = [(30, 37, 72), (142, 121, 168), (240, 180, 154)]  # skyTop, skyMid, skyLow from realm.js
TOP, LIP, ROCK, DEEP = (244, 238, 227), (217, 205, 226), (92, 78, 132), (59, 49, 92)
MINT, ORB, BAND = (111, 242, 207), (255, 231, 163), (208, 138, 42)
def lerp(a, b, u): return tuple(round(a[i] + (b[i] - a[i]) * u) for i in range(3))
def icon(size):
    S = 4; n = size * S; im = Image.new("RGB", (n, n)); d = ImageDraw.Draw(im)
    for y in range(n):  # the dusk sky
        u = y / n; d.line([(0, y), (n, y)], fill=lerp(SKY[0], SKY[1], u / 0.6) if u < 0.6 else lerp(SKY[1], SKY[2], (u - 0.6) / 0.4))
    X = lambda v: v * n
    # the island: a pale top, a lip, a thick rock body tapering to a point
    top = [(X(.14), X(.62)), (X(.5), X(.54)), (X(.86), X(.62)), (X(.5), X(.70))]
    d.polygon([(X(.14), X(.62)), (X(.5), X(.70)), (X(.86), X(.62)), (X(.80), X(.71)), (X(.5), X(.80)), (X(.20), X(.71))], fill=ROCK)
    d.polygon([(X(.20), X(.71)), (X(.5), X(.80)), (X(.80), X(.71)), (X(.52), X(.97))], fill=DEEP)
    d.polygon([(X(.14), X(.62)), (X(.5), X(.70)), (X(.86), X(.62)), (X(.86), X(.645)), (X(.5), X(.725)), (X(.14), X(.645))], fill=LIP)
    d.polygon(top, fill=TOP)
    # the frame: a thin glowing rectangle standing at the far end
    glow = Image.new("RGBA", (n, n), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow); fr = (X(.30), X(.16), X(.70), X(.44))
    gd.rectangle(fr, outline=MINT + (255,), width=max(2, int(X(.035)))); glow = glow.filter(ImageFilter.GaussianBlur(X(.025)))
    im.paste(glow, (0, 0), glow); d = ImageDraw.Draw(im); d.rectangle(fr, outline=MINT, width=max(2, int(X(.022))))
    # the orb with its glow and a spin band
    cx, cy, r = X(.5), X(.36), X(.085)
    og = Image.new("RGBA", (n, n), (0, 0, 0, 0)); ImageDraw.Draw(og).ellipse((cx - r * 1.9, cy - r * 1.9, cx + r * 1.9, cy + r * 1.9), fill=ORB + (150,))
    og = og.filter(ImageFilter.GaussianBlur(r * 0.6)); im.paste(og, (0, 0), og); d = ImageDraw.Draw(im)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ORB); d.arc((cx - r * 0.35, cy - r, cx + r * 0.35, cy + r), 0, 360, fill=BAND, width=max(1, int(r * 0.16)))
    return im.resize((size, size), Image.LANCZOS)
for s in (32, 180, 192, 512): icon(s).save(f"icons/icon-{s}.png")
print("ok")
