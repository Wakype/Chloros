"""
Generate DaunSehat brand PNGs (app icon, splash, Android adaptive icon, favicon).

The leaf geometry mirrors src/components/ui/LeafMark.tsx: a lens formed by
the intersection of two circles of radius s centred on opposite corners of an
s*s square, with a midrib from bottom-left to top-right and two vein pairs.

Usage: python scripts/generate-brand-assets.py
"""
import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")

FOREST = (18, 21, 18, 255)  # ink #121512 (name kept for brevity)
FOREST_DEEP = (11, 42, 28, 255)
LIME = (212, 243, 107, 255)  # #D4F36B
CREAM = (247, 245, 238, 255)
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)

SS = 4  # supersampling factor

VEIN_TS = (0.42, 0.64)


def vein_segments(s):
    """Return list of ((x0,y0),(x1,y1), width_factor) in leaf-local coords."""
    r2 = math.sqrt(2) / 2
    along = (r2, -r2)
    segs = []
    # midrib (83% of the diagonal, centred)
    a = 0.083
    segs.append(((a * s, s - a * s), ((1 - a) * s, a * s), 1.0))
    for t in VEIN_TS:
        p = (t * s, s - t * s)
        for perp in ((-r2, -r2), (r2, r2)):
            d = (perp[0] + 0.9 * along[0], perp[1] + 0.9 * along[1])
            n = math.hypot(*d)
            d = (d[0] / n, d[1] / n)
            L = 0.22 * s
            segs.append((p, (p[0] + d[0] * L, p[1] + d[1] * L), 0.8))
    return segs


def draw_leaf(img, x, y, s, fill, vein, vein_clear=False):
    """Draw leaf of size s with top-left at (x, y) onto img (already supersampled coords)."""
    mask = Image.new("L", img.size, 0)
    m1 = Image.new("L", img.size, 0)
    m2 = Image.new("L", img.size, 0)
    ImageDraw.Draw(m1).ellipse([x - s, y - s, x + s, y + s], fill=255)  # centred at TL
    ImageDraw.Draw(m2).ellipse([x, y, x + 2 * s, y + 2 * s], fill=255)  # centred at BR
    from PIL import ImageChops

    mask = ImageChops.multiply(m1, m2)
    leaf = Image.new("RGBA", img.size, fill)
    img.paste(leaf, (0, 0), mask)

    w = max(2, s * 0.045)
    vd = ImageDraw.Draw(img)
    for (p0, p1, wf) in vein_segments(s):
        lw = int(w * wf)
        a = (x + p0[0], y + p0[1])
        b = (x + p1[0], y + p1[1])
        color = CLEAR if vein_clear else vein
        vd.line([a, b], fill=color, width=lw)
        for c in (a, b):
            vd.ellipse([c[0] - lw / 2, c[1] - lw / 2, c[0] + lw / 2, c[1] + lw / 2], fill=color)


def canvas(size, bg):
    return Image.new("RGBA", (size * SS, size * SS), bg)


def save(img, size, name):
    img = img.resize((size, size), Image.LANCZOS)
    img.save(os.path.join(OUT, name))
    print("wrote", name)


def radial_bg(size):
    img = canvas(size, FOREST)
    d = ImageDraw.Draw(img)
    n = size * SS
    # soft glow behind the leaf
    glow = (44, 52, 32)
    for i in range(40, 0, -1):
        r = n * 0.6 * i / 40
        t = i / 40  # 1 = outer ring (forest), 0 = centre (glow)
        col = tuple(int(FOREST[k] * t + glow[k] * (1 - t)) for k in range(3)) + (255,)
        d.ellipse([n / 2 - r, n / 2 - r, n / 2 + r, n / 2 + r], fill=col)
    return img


def centered_leaf(img, frac, fill, vein, vein_clear=False):
    n = img.size[0]
    s = n * frac
    draw_leaf(img, (n - s) / 2, (n - s) / 2, s, fill, vein, vein_clear)


def main():
    # App icon (iOS + fallback)
    icon = radial_bg(1024)
    centered_leaf(icon, 0.5, LIME, FOREST)
    save(icon, 1024, "icon.png")

    # Native splash image: leaf fills the whole image so imageWidth == leaf size
    splash = canvas(1024, CLEAR)
    draw_leaf(splash, 0, 0, 1024 * SS, LIME, FOREST)
    save(splash, 1024, "splash-icon.png")

    # Android adaptive icon (safe zone ~66%)
    fg = canvas(1024, CLEAR)
    centered_leaf(fg, 0.42, LIME, FOREST)
    save(fg, 1024, "android-icon-foreground.png")

    mono = canvas(1024, CLEAR)
    centered_leaf(mono, 0.42, WHITE, WHITE, vein_clear=True)
    save(mono, 1024, "android-icon-monochrome.png")

    # Favicon
    fav = canvas(96, CLEAR)
    d = ImageDraw.Draw(fav)
    d.rounded_rectangle([0, 0, 96 * SS - 1, 96 * SS - 1], radius=26 * SS, fill=FOREST)
    centered_leaf(fav, 0.56, LIME, FOREST)
    save(fav, 96, "favicon.png")


if __name__ == "__main__":
    main()
