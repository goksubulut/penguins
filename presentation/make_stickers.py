#!/usr/bin/env python3
"""Removes the flat background of the stickers in assets/source/stickers/ (run from presentation/).
The background colour is taken from the corners; every near-background pixel connected to the image
border becomes transparent, with a soft edge. Output: assets/stickers/<name>.png, trimmed."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = Path(__file__).resolve().parent
SRC = HERE / "assets" / "source" / "stickers"
OUT = HERE / "assets" / "stickers"
OUT.mkdir(parents=True, exist_ok=True)

# Soft, glowing art needs a gentler threshold so the glow fades instead of being cut.
TOL = {"s11_lotus": 14, "s3_sparkle_pink": 18, "s4_bubble": 12}
# Art with no white of its own: remove background colour everywhere, not only from the border.
GLOBAL = {"s9_vine", "s5_bunnies"}


def cut(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    h, w, _ = a.shape
    corners = np.array([a[2, 2], a[2, w - 3], a[h - 3, 2], a[h - 3, w - 3]])
    bg = np.median(corners, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    tol = TOL.get(path.stem, 28)
    near = dist < tol
    lab, _ = ndimage.label(near)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bgmask = np.isin(lab, border[border > 0])
    if path.stem in GLOBAL:
        bgmask |= near
    # soft edge: pixels just outside the cut fade by their distance from the bg colour
    ring = ndimage.binary_dilation(bgmask, iterations=3) & ~bgmask
    alpha = np.where(bgmask, 0.0, 1.0)
    alpha[ring] = np.clip((dist[ring] - tol * 0.5) / (tol * 1.5), 0.35, 1)
    alpha = ndimage.gaussian_filter(alpha, 0.8)
    alpha[bgmask & (ndimage.gaussian_filter(bgmask.astype(float), 1.5) > 0.98)] = 0
    rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    bb = out.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    out = out.crop(bb)
    out.thumbnail((900, 900), Image.LANCZOS)
    return out


for p in sorted(SRC.iterdir()):
    out = cut(p)
    out.save(OUT / f"{p.stem}.png", optimize=True)
    print(p.stem, out.size)
