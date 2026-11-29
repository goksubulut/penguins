#!/usr/bin/env python3
"""Prepares images for the presentation (run from presentation/):
backgrounds, high-res character art from design/originals, game UI art, QR code."""
import sys
from pathlib import Path

import numpy as np
import qrcode
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "scripts"))
from import_assets import SRC, bbox, remove_checker, unmix_checker  # noqa: E402

OUT = HERE / "assets"
OUT.mkdir(exist_ok=True)
W, H = 1920, 1080


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(stops, angle_deg=0):
    """Linear gradient through colour stops [(pos, (r,g,b)), ...]."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    a = np.deg2rad(angle_deg)
    t = (xx * np.cos(a) + yy * np.sin(a))
    t = (t - t.min()) / (t.max() - t.min())
    img = np.zeros((H, W, 3), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (t >= p0) & (t <= p1)
        k = ((t - p0) / max(p1 - p0, 1e-6))[m][:, None]
        img[m] = np.array(c0) * (1 - k) + np.array(c1) * k
    return Image.fromarray(img.astype(np.uint8))


def glow(img, cx, cy, r, colour, alpha):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse((cx - r, cy - r, cx + r, cy + r), fill=colour + (alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(r * 0.55))
    return Image.alpha_composite(img.convert("RGBA"), layer)


def bubbles(img, seed, n=22):
    rnd = np.random.default_rng(seed)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(n):
        x, y, r = rnd.integers(0, W), rnd.integers(0, H), int(rnd.integers(6, 38))
        d.ellipse((x - r, y - r, x + r, y + r), outline=(255, 255, 255, 120), width=2)
        d.ellipse((x - r * 0.45, y - r * 0.6, x - r * 0.1, y - r * 0.3), fill=(255, 255, 255, 110))
    return Image.alpha_composite(img.convert("RGBA"), layer.filter(ImageFilter.GaussianBlur(0.6)))


# ---------------------------------------------------------------- backgrounds
dark = gradient([(0, (58, 17, 80)), (1, (37, 10, 54))], 60)
dark = glow(dark, 1600, 120, 380, (255, 160, 200), 70)
dark = glow(dark, 200, 980, 420, (120, 220, 210), 45)
dark = glow(dark, 980, 560, 300, (160, 120, 255), 40)
dark.convert("RGB").save(OUT / "bg_dark.jpg", quality=90)

light = gradient([(0, (205, 243, 232)), (0.5, (214, 222, 248)), (1, (226, 210, 246))], 25)
light = glow(light, 1650, 200, 360, (255, 205, 225), 90)
light = glow(light, 250, 900, 380, (190, 240, 225), 90)
bubbles(light, 7).convert("RGB").save(OUT / "bg_light.jpg", quality=90)

# divider: plum with a big soft halo
div = gradient([(0, (45, 12, 64)), (1, (70, 22, 92))], 120)
div = glow(div, 1380, 540, 520, (255, 175, 210), 60)
div = glow(div, 1380, 540, 260, (190, 255, 240), 50)
div.convert("RGB").save(OUT / "bg_divider.jpg", quality=90)


# ---------------------------------------------------------------- character art (high-res, transparent)
def crop_pad(im, pad=0.04):
    b = bbox(im)
    im = im.crop(b)
    p = int(max(im.size) * pad)
    c = Image.new("RGBA", (im.width + 2 * p, im.height + 2 * p))
    c.paste(im, (p, p))
    return c


def export(name, size=900, out=None, mode="opaque"):
    src = next(SRC.glob(f"{name}.*"))
    im = Image.open(src)
    im = unmix_checker(im) if mode == "glow" else remove_checker(im)
    im = crop_pad(im)
    im.thumbnail((size, size), Image.LANCZOS)
    im.save(OUT / f"{out or name}.png", optimize=True)
    print("  ", out or name, im.size)


print("characters:")
for n in [
    "penguin_blue_idle", "penguin_blue_slide", "penguin_blue_win", "penguin_blue_panic", "penguin_blue_ready",
    "penguin_red_think", "penguin_red_smug", "penguin_red_win", "penguin_red_idle", "penguin_red_slide",
    "penguin_ghost_blue", "penguin_ghost_red", "card_level_yavru", "card_level_penguen", "card_level_imparator",
    "badge_turn_player", "badge_turn_ai", "logo",
]:
    export(n)
for n in ["tile_ice_1", "tile_hole", "tile_ice_3"]:
    export(n, 400)
export("tile_target", 400, mode="glow")
for n in ["title_lose", "title_win", "howto_2", "howto_3"]:
    im = Image.open(next(SRC.glob(f"{n}.*"))).convert("RGBA")
    im.thumbnail((1000, 1000), Image.LANCZOS)
    im.save(OUT / f"{n}.png", optimize=True)
h1 = Image.open(ROOT / "public/assets/ui/howto_1.webp")
cx, cy = int(h1.width * 0.045), int(h1.height * 0.05)  # trim the checkered glow at the edges
h1.crop((cx, cy, h1.width - cx, h1.height - cy)).save(OUT / "howto_1.png")

# ---------------------------------------------------------------- QR code to the game
qr = qrcode.QRCode(border=1, box_size=16, error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data("https://goksubulut.github.io/penguins/")
qr.make_image(fill_color=(42, 11, 62), back_color=(255, 255, 255)).save(OUT / "qr.png")
print("done")
