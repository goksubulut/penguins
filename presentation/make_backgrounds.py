#!/usr/bin/env python3
"""Slide backgrounds from the photos in assets/source/ (run from presentation/).
Each portrait photo is cropped to 16:9, blurred and veiled so text stays readable."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

HERE = Path(__file__).resolve().parent
SRC = HERE / "assets" / "source"
OUT = HERE / "assets"
W, H = 1920, 1080


def crop169(im, cy=0.5, cx=0.5, zoom=1.0):
    """16:9 window centred at (cx, cy) as fractions of the image; zoom > 1 crops tighter."""
    w = im.width / zoom
    h = w * 9 / 16
    if h > im.height:
        h = im.height / zoom
        w = h * 16 / 9
    x0 = min(max(cx * im.width - w / 2, 0), im.width - w)
    y0 = min(max(cy * im.height - h / 2, 0), im.height - h)
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W, H), Image.LANCZOS)


def veil(im, colour, alpha, direction=None):
    """Blend a colour over the image; direction='left' fades from strong on the left to none."""
    over = Image.new("RGB", im.size, colour)
    if direction is None:
        return Image.blend(im, over, alpha)
    ramp = np.linspace(alpha, alpha * 0.15, im.width)[None, :] if direction == "left" else None
    mask = Image.fromarray((np.repeat(ramp, im.height, 0) * 255).astype(np.uint8))
    return Image.composite(over, im, mask)


def grain(im, amount=6, seed=1):
    rnd = np.random.default_rng(seed)
    a = np.asarray(im).astype(np.int16) + rnd.normal(0, amount, (im.height, im.width, 1)).astype(np.int16)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


glow = Image.open(SRC / "bg_glow.webp").convert("RGB")
flowers = Image.open(SRC / "bg_flowers.webp").convert("RGB")
dancer = Image.open(SRC / "bg_dancer.webp").convert("RGB")

def portrait_right(im, base, blur=0, fade=0.5):
    """Whole portrait photo flush with the right edge of a flat base colour; its left part fades in."""
    w = int(im.width * H / im.height)
    photo = im.resize((w, H), Image.LANCZOS)
    if blur:
        photo = photo.filter(ImageFilter.GaussianBlur(blur))
    canvas = Image.new("RGB", (W, H), base)
    ramp = np.clip(np.linspace(0, 1 / fade, w), 0, 1) ** 1.6
    mask = Image.fromarray((np.repeat(ramp[None, :], H, 0) * 255).astype(np.uint8))
    canvas.paste(photo, (W - w, 0), mask)
    return canvas


BASE = (18, 10, 40)
# Cover / thank-you: the whole glow photo on the right, title area dark on the left
cover = portrait_right(glow, BASE, blur=2)
grain(cover).save(OUT / "bg_dark.jpg", quality=90)

# Dark content slides: the glow, very soft and dim, so white text reads everywhere
dark = portrait_right(glow, BASE, blur=24)
dark = ImageEnhance.Brightness(dark).enhance(0.55)
grain(veil(dark, (36, 10, 56), 0.35)).save(OUT / "bg_dark_content.jpg", quality=90)

# Section dividers: the flowers, blurred and dimmed on the left
div = crop169(flowers, cy=0.55).filter(ImageFilter.GaussianBlur(10))
div = veil(div, (32, 8, 52), 0.72, "left")
grain(div).save(OUT / "bg_divider.jpg", quality=90)

# Light content slides: the dancer photo, softened and lifted so dark text stays readable
dancer = Image.open(SRC / "bg_light_new.webp").convert("RGB")
light = crop169(dancer, cy=0.5).filter(ImageFilter.GaussianBlur(14))
light = ImageEnhance.Color(light).enhance(1.2)
light = light.point(lambda v: int(118 + v * 0.54))  # lift the dark silhouettes: darkest tone ≈ 118
light = veil(light, (246, 241, 252), 0.38)
grain(light, 4).save(OUT / "bg_light.jpg", quality=90)
print("backgrounds written")
