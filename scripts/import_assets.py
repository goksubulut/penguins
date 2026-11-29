#!/usr/bin/env python3
"""Import the designer's raw files into public/assets (section 4.10).

    python3 scripts/import_assets.py            # all files in design/originals
    python3 scripts/import_assets.py --preview  # also write a contact sheet to design/preview.png

What it does for each original in design/originals/:
  * removes a "fake transparency" checkerboard baked into JPGs (the two neutral grey
    levels are detected from the image border; only regions that contain BOTH levels
    are removed, so dark penguin bodies are kept),
  * crops / scales to the size the game expects (raster @2x),
  * splits sprite strips into frames (tile_crack_1.webp, …),
  * writes WebP (with alpha where needed) into public/assets/<dir>/.
Requires: pillow, numpy, scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "originals"
OUT = ROOT / "public" / "assets"

DIRS = {
    "penguin_": "characters",
    "tile_": "tiles",
    "path_dot": "tiles",
    "board_frame": "tiles",
    "fx_": "fx",
    "bg_": "backgrounds",
}


def dir_for(name: str) -> str:
    for prefix, d in DIRS.items():
        if name.startswith(prefix):
            return d
    if name.startswith("icon_"):
        return "icons"
    return "ui"


# ---------------------------------------------------------------- checkerboard removal
def checker_levels(a: np.ndarray):
    """Two grey levels of the checkerboard, estimated from neutral border pixels."""
    border = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    spread = border.max(1) - border.min(1)
    lum = border.mean(1)[spread <= 8]
    if len(lum) < 50:
        return None
    lo, hi = np.percentile(lum, 10), np.percentile(lum, 90)
    for _ in range(10):  # 1-D k-means with 2 centres
        mid = (lo + hi) / 2
        a1, a2 = lum[lum < mid], lum[lum >= mid]
        if len(a1) == 0 or len(a2) == 0:
            return None
        lo, hi = a1.mean(), a2.mean()
    if hi - lo < 15:
        return None
    return lo, hi


def grid_of(a: np.ndarray, lo: float, hi: float):
    """Checker square size and phase, from the image border."""
    lum = a.mean(2)
    mid = (lo + hi) / 2

    def runs(sig):
        b = sig > mid
        edges = np.flatnonzero(b[1:] != b[:-1]) + 1
        if len(edges) < 6:
            return None
        # squares are not a whole number of pixels: fit edge = offset + k * size
        lens = np.diff(edges)
        approx = np.median(lens)
        if approx < 4:
            return None
        size, off = approx, float(edges[0])
        for _ in range(4):  # refine: square sizes are fractional (e.g. 24.5 px)
            k = np.round((edges - off) / size)
            size, off = np.polyfit(k, edges, 1)
        return float(size), float(off)

    best = None
    for sig_x, sig_y in ((lum[2, :], lum[:, 2]), (lum[-3, :], lum[:, -3])):
        rx, ry = runs(sig_x), runs(sig_y)
        if rx and ry:
            best = (rx[0], ry[0], rx[1], ry[1])
            break
    if not best:
        return None
    sx, sy, ox, oy = best
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    gx = (xx - ox) / sx
    gy = (yy - oy) / sy
    parity = (np.floor(gx) + np.floor(gy)).astype(np.int64) % 2
    # which parity is the light square? sample along the border
    border = np.zeros_like(parity, dtype=bool)
    border[:3, :] = border[-3:, :] = border[:, :3] = border[:, -3:] = True
    e1 = np.where(parity == 1, hi, lo)
    e0 = np.where(parity == 1, lo, hi)
    fit1 = (np.abs(lum - e1) < 12)[border].mean()
    fit0 = (np.abs(lum - e0) < 12)[border].mean()
    expected = e1 if fit1 >= fit0 else e0
    expected = local_levels(lum, expected, gx, gy, sx, sy, ox, oy)
    # pixels next to a square edge are blurred by JPG: be lenient there
    fx = (gx - np.floor(gx)) * sx
    fy = (gy - np.floor(gy)) * sy
    near_edge = (np.minimum(fx, sx - fx) < 2.5) | (np.minimum(fy, sy - fy) < 2.5)
    return expected, near_edge


def local_levels(lum, expected, gx, gy, sx, sy, ox, oy):
    """Checker grey levels drift across an image: estimate each square from its own
    pixels (if it is a clean checker square) or from clean neighbours of the same parity."""
    h, w = lum.shape
    lum_lo, lum_hi = float(expected.min()), float(expected.max())
    ci = np.floor(gx[0]).astype(int)  # cell index per column
    cj = np.floor(gy[:, 0]).astype(int)  # cell index per row
    xs = {c: np.flatnonzero(ci == c) for c in np.unique(ci)}
    ys = {c: np.flatnonzero(cj == c) for c in np.unique(cj)}
    cols, rows = sorted(xs), sorted(ys)
    val = np.full((len(rows), len(cols)), np.nan)
    exp_cell = np.zeros_like(val)
    for r, cy in enumerate(rows):
        y = ys[cy]
        y = y[2:-2] if len(y) > 6 else y
        for c, cx in enumerate(cols):
            x = xs[cx]
            x = x[2:-2] if len(x) > 6 else x
            patch = lum[y[0] : y[-1] + 1, x[0] : x[-1] + 1]
            e = expected[y[0], x[0]]
            exp_cell[r, c] = e
            if patch.size and patch.std() < 3.5:
                m = np.median(patch)
                if min(abs(m - lum_lo), abs(m - lum_hi)) < 16:
                    val[r, c] = m
    # fill unclean cells from clean neighbours with the same expected level
    filled = val.copy()
    for rad in (1, 2, 3, 5, 8):
        missing = np.argwhere(np.isnan(filled))
        if len(missing) == 0:
            break
        for r, c in missing:
            r0, r1, c0, c1 = max(0, r - rad), r + rad + 1, max(0, c - rad), c + rad + 1
            v = val[r0:r1, c0:c1]
            rr, cc = np.mgrid[r0 : r0 + v.shape[0], c0 : c0 + v.shape[1]]
            same = ((rr - r) + (cc - c)) % 2 == 0  # same colour in a checkerboard
            good = v[same & ~np.isnan(v)]
            if len(good):
                filled[r, c] = np.median(good)
    filled = np.where(np.isnan(filled), exp_cell, filled)
    out = np.empty_like(lum)
    for r, cy in enumerate(rows):
        for c, cx in enumerate(cols):
            out[ys[cy][0] : ys[cy][-1] + 1, xs[cx][0] : xs[cx][-1] + 1] = filled[r, c]
    return out


def background_model(a: np.ndarray):
    levels = checker_levels(a)
    if levels is None:
        return None
    lo, hi = levels
    g = grid_of(a, lo, hi)
    if g is None:
        return None
    expected, near_edge = g
    return lo, hi, expected, near_edge


def remove_checker(im: Image.Image, tol: float = 12, neutral: int = 8) -> Image.Image:
    """Opaque artwork on a checkerboard: binary mask, border-connected, 4-connectivity."""
    if has_real_alpha(im):
        return im.convert("RGBA")
    rgba = im.convert("RGBA")
    a = np.asarray(rgba)[:, :, :3].astype(np.int16)
    model = background_model(a)
    if model is None:
        return rgba
    lo, hi, expected, near_edge = model
    lum = a.mean(2)
    spread = a.max(2) - a.min(2)
    neutral_px = spread <= neutral
    match = neutral_px & (np.abs(lum - expected) <= tol)
    # at square edges a JPG pixel may be any mix of the two levels
    match |= neutral_px & near_edge & (lum >= lo - tol) & (lum <= hi + tol)
    lab, n = ndimage.label(match)  # 4-connectivity: same-colour squares only touch diagonally
    border_ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    border_ids = border_ids[border_ids > 0]
    bg = np.isin(lab, border_ids)
    # enclosed checker areas (e.g. inside the letters of the logo): a component that holds
    # BOTH grey levels is checkerboard; the dark islands inside a penguin body hold only one
    near_lo = neutral_px & (np.abs(lum - lo) <= tol)
    near_hi = neutral_px & (np.abs(lum - hi) <= tol)
    lab2, n2 = ndimage.label(near_lo | near_hi)  # grid-independent
    if n2:
        idx = np.arange(1, n2 + 1)
        size = ndimage.sum(np.ones_like(lab2), lab2, idx)
        f_lo = ndimage.sum(near_lo, lab2, idx) / size
        f_hi = ndimage.sum(near_hi, lab2, idx) / size
        enclosed = (size >= a.shape[0] * a.shape[1] * 0.0004) & (f_lo >= 0.2) & (f_hi >= 0.2)
        bg |= np.isin(lab2, idx[enclosed])
    # peel checker pixels hugging the outline (one square deep at most)
    loose = neutral_px & ((np.abs(lum - expected) <= tol * 1.6) | (np.abs(lum - lo) <= tol) | (np.abs(lum - hi) <= tol))
    for _ in range(6):
        ring = ndimage.binary_dilation(bg, iterations=1) & ~bg
        bg |= ring & loose
    fg = ~bg
    # drop specks smaller than ~0.02 % of the image
    lab2, n2 = ndimage.label(fg)
    if n2:
        sizes = ndimage.sum(np.ones_like(lab2), lab2, np.arange(1, n2 + 1))
        keep = np.flatnonzero(sizes >= a.shape[0] * a.shape[1] * 0.0002) + 1
        fg = np.isin(lab2, keep)
    fg = ndimage.binary_fill_holes(fg) & fg | ndimage.binary_erosion(fg, iterations=1)
    fg = ndimage.binary_erosion(fg, iterations=1)
    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
    out = np.asarray(rgba).copy()
    out[:, :, 3] = np.asarray(alpha)
    return Image.fromarray(out)


def smooth_translucent(im: Image.Image, sigma: float) -> Image.Image:
    """Wash the leftover checker modulation out of translucent areas (glows, thin water):
    blur premultiplied colour + alpha there, keep opaque parts crisp."""
    a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255.0
    alpha = a[:, :, 3]
    pre = a[:, :, :3] * alpha[:, :, None]
    blur = lambda x: ndimage.gaussian_filter(x, sigma)
    b_alpha = blur(alpha)
    b_pre = np.dstack([blur(pre[:, :, c]) for c in range(3)])
    w = np.clip((0.97 - blur(alpha)) / 0.35, 0, 1)
    out_a = alpha * (1 - w) + b_alpha * w
    out_pre = pre * (1 - w[:, :, None]) + b_pre * w[:, :, None]
    rgb = out_pre / np.maximum(out_a[:, :, None], 1e-4)
    out = np.dstack([np.clip(rgb, 0, 1), out_a]) * 255
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def unmix_known_colour(im: Image.Image) -> Image.Image:
    """Single-colour translucent artwork (e.g. the target ring): with the foreground colour
    known, alpha is the projection of (pixel − background) on (colour − background)."""
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    sat = a.max(2) - a.min(2)
    F = np.median(a[sat >= np.percentile(sat, 98)], axis=0)  # the paint colour = most saturated pixels
    model = background_model(a.astype(np.int16))
    B = np.repeat(model[2][:, :, None], 3, axis=2)
    FB = F[None, None, :] - B
    alpha = np.clip(((a - B) * FB).sum(2) / np.maximum((FB * FB).sum(2), 1), 0, 1)
    # keep the painted stroke (and its soft edge); drop faint glows that are not this colour
    stroke = ndimage.binary_opening(alpha > 0.55, iterations=2)
    near = ndimage.binary_dilation(stroke, iterations=max(2, a.shape[0] // 300))
    soft = np.asarray(Image.fromarray((near * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 255.0
    alpha = alpha * soft
    alpha[alpha < 0.12] = 0
    out = np.dstack([np.broadcast_to(F, a.shape), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def unmix_checker(im: Image.Image) -> Image.Image:
    """Translucent artwork (glow, mist, aurora) on a checkerboard: GIMP-style colour-to-alpha
    against the per-pixel expected background colour."""
    rgba = im.convert("RGBA")
    a = np.asarray(rgba)[:, :, :3].astype(np.float32)
    model = background_model(a.astype(np.int16))
    if model is None:
        return rgba
    _, _, expected, _ = model
    B = np.repeat(expected[:, :, None], 3, axis=2).astype(np.float32)
    noise = 7.0  # JPG noise on the flat checker squares
    d = a - B
    # denominators are clamped: near-white squares would otherwise turn noise into opacity
    up = np.where(d > noise, (d - noise) / np.maximum(255 - B, 70), 0)
    down = np.where(d < -noise, (-d - noise) / np.maximum(B, 70), 0)
    alpha = np.clip(np.max(np.maximum(up, down), axis=2) * 1.15, 0, 1)
    alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))) / 255.0
    # drop leftover specks: weak, near-grey pixels and tiny isolated islands
    grey = (a.max(2) - a.min(2)) < 14
    alpha[grey & (alpha < 0.45)] = 0
    lab, n = ndimage.label(alpha > 0.05)
    if n:
        sizes = ndimage.sum(np.ones_like(lab), lab, np.arange(1, n + 1))
        small = np.flatnonzero(sizes < a.shape[0] * a.shape[1] * 0.0006) + 1
        alpha[np.isin(lab, small)] = 0
    F = np.where(alpha[:, :, None] > 0, (a - (1 - alpha[:, :, None]) * B) / np.maximum(alpha[:, :, None], 1e-3), 0)
    out = np.dstack([np.clip(F, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def bbox(im: Image.Image):
    return im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()


# ---------------------------------------------------------------- per-kind processing
def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    s = max(w / im.width, h / im.height)
    r = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (r.width - w) // 2, (r.height - h) // 2
    return r.crop((x, y, x + w, y + h))


def save(im: Image.Image, d: str, name: str, quality: int = 86):
    (OUT / d).mkdir(parents=True, exist_ok=True)
    p = OUT / d / f"{name}.webp"
    im.save(p, "WEBP", quality=quality, method=6)
    return p


def has_real_alpha(im: Image.Image) -> bool:
    if im.mode not in ("RGBA", "LA"):
        return False
    a = np.asarray(im.getchannel("A"))
    return (a[:4] < 16).mean() > 0.5 or (a[:, :4] < 16).mean() > 0.5


def crop_coloured(im: Image.Image) -> Image.Image:
    """Crop to the rows/columns that are mostly coloured (not checkerboard grey)."""
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    col = (a.max(2) - a.min(2)) > 30
    rows = np.flatnonzero(col.mean(1) > 0.92)
    cols = np.flatnonzero(col.mean(0) > 0.92)
    if len(rows) == 0 or len(cols) == 0:
        return im.convert("RGBA")
    return im.convert("RGBA").crop((cols[0], rows[0], cols[-1] + 1, rows[-1] + 1))


def smooth_backdrop(im: Image.Image) -> Image.Image:
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    lum = a.mean(2)
    tiles = lum > 165
    dark_art = ndimage.binary_dilation(lum < 45, iterations=6)  # e.g. the penguin's black body
    art = ndimage.binary_dilation(tiles | dark_art, iterations=2)
    backdrop = ~art
    sigma = max(a.shape) / 60
    w = ndimage.gaussian_filter(backdrop.astype(np.float32), sigma)
    smooth = np.dstack([ndimage.gaussian_filter(a[:, :, c] * backdrop, sigma) for c in range(3)]) / np.maximum(w, 1e-3)[:, :, None]
    soft = ndimage.gaussian_filter(backdrop.astype(np.float32), 1.5)[:, :, None]
    out = a * (1 - soft) + smooth * soft
    rgba = np.dstack([np.clip(out, 0, 255), np.full(lum.shape, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def crop_alpha(im: Image.Image) -> Image.Image:
    b = bbox(im)
    return im.crop(b) if b else im


def pad_square(im: Image.Image, size: int) -> Image.Image:
    """Crop to content, then centre on a transparent square (keeps the aspect ratio)."""
    im = crop_alpha(im)
    side = max(im.size)
    canvas = Image.new("RGBA", (side, side))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


def max_width(im: Image.Image, w: int) -> Image.Image:
    return im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def fit_square(im: Image.Image, size: int) -> Image.Image:
    b = bbox(im)
    if b:
        im = im.crop(b)
    return im.resize((size, size), Image.LANCZOS)


def process_characters(files):
    """Same crop for every pose so the penguin never jumps between poses (pivot = feet)."""
    imgs = {f.stem: remove_checker(Image.open(f)) for f in files}
    boxes = [bbox(i) for i in imgs.values() if bbox(i)]
    if not boxes:
        return
    l = min(b[0] for b in boxes)
    t = min(b[1] for b in boxes)
    r = max(b[2] for b in boxes)
    btm = max(b[3] for b in boxes)
    side = max(r - l, btm - t)
    side = int(side * 128 / (128 - 16))  # 8 px margin on top and sides at 128 px
    cx = (l + r) // 2
    box = (cx - side // 2, btm - side + int(side * 0.02), cx + side // 2, btm + int(side * 0.02))
    for name, im in imgs.items():
        canvas = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]))
        canvas.paste(im, (-box[0], -box[1]))
        print(" ", save(canvas.resize((256, 256), Image.LANCZOS), "characters", name).relative_to(ROOT))


def process(f: Path):
    name = f.stem
    d = dir_for(name)
    im = Image.open(f)
    if name.startswith("bg_"):
        if name == "bg_aurora":
            out = cover(smooth_translucent(unmix_checker(im), im.width / 90), 1920, 540)
        elif name.startswith("bg_layer"):
            out = cover(smooth_translucent(unmix_checker(im), im.width / 150), 1920, 1080)
        else:
            out = cover(im.convert("RGB"), 1920, 1080)
        return [save(out, d, name, 80)]
    if name == "tile_crack":
        n = 4 if abs(im.width / im.height - 4) < 0.3 else round(im.width / im.height)
        w = im.width // n
        return [save(fit_square(remove_checker(im.crop((i * w, 0, (i + 1) * w, im.height))), 192), d, f"{name}_{i + 1}") for i in range(n)]
    if name == "tile_target":
        return [save(fit_square(unmix_known_colour(im), 192), d, name)]
    if name.startswith("tile_"):
        return [save(fit_square(remove_checker(im), 192), d, name)]
    if name == "path_dot":
        return [save(fit_square(remove_checker(im), 48), d, name)]
    if name == "fx_snowflake":
        return [save(fit_square(remove_checker(im), 32), d, name)]
    if name == "board_frame":
        return [save(remove_checker(im).resize((768, 768), Image.LANCZOS), d, name)]
    if name == "fx_splash":
        # horizontal strip → separate 384×384 frames (192 px @2x)
        im = remove_checker(im)
        n = round(im.width / (im.height / 2)) if im.width > im.height * 2.5 else 4
        w = im.width // n
        outs = []
        for i in range(n):
            fr = im.crop((i * w, 0, (i + 1) * w, im.height))
            canvas = Image.new("RGBA", (max(fr.size), max(fr.size)))
            canvas.paste(fr, ((canvas.width - fr.width) // 2, (canvas.height - fr.height) // 2))
            outs.append(save(canvas.resize((384, 384), Image.LANCZOS), d, f"{name}_{i + 1}"))
        return outs
    if name == "fx_ice_chips":
        im = remove_checker(im)
        s = 768 / im.width
        return [save(im.resize((768, round(im.height * s)), Image.LANCZOS), d, name)]
    if name.startswith("icon_"):
        return []  # icons are hand-made SVGs in public/assets/icons (fill/stroke = currentColor)
    if name == "btn_texture":
        return [save(cover(im.convert("RGB"), 512, 512), d, name, 80)]  # seamless texture, no checker
    if name.startswith("badge_"):
        return [save(pad_square(remove_checker(im), 128), d, name)]
    if name.startswith("card_level_"):
        return [save(pad_square(remove_checker(im), 320), d, name)]
    if name.endswith("_frame"):
        return [save(remove_checker(im).resize((768, 768), Image.LANCZOS), d, name)]
    if name.startswith("howto_"):
        if has_real_alpha(im):
            return [save(max_width(crop_alpha(im.convert("RGBA")), 720), d, name)]
        # JPG: keep the board; the translucent glow behind the tiles shows the checkerboard,
        # so the dark backdrop is replaced by a smoothed version of itself
        return [save(max_width(smooth_backdrop(crop_coloured(im)), 720), d, name)]
    if name == "logo":
        return [save(max_width(crop_alpha(remove_checker(im)), 1200), d, name)]
    # UI and anything else: keep aspect, max 1024 px wide
    im = remove_checker(im)
    if im.width > 1024:
        im = im.resize((1024, round(im.height * 1024 / im.width)), Image.LANCZOS)
    return [save(im, d, name)]


def main():
    files = sorted(p for p in SRC.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"))
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    if only:
        files = [f for f in files if f.stem in only]
    chars = [f for f in files if f.stem.startswith("penguin_")]
    print("characters:")
    process_characters(chars)
    for f in files:
        if f in chars:
            continue
        for p in process(f):
            print(" ", p.relative_to(ROOT))
    if "--preview" in sys.argv:
        preview()


def preview():
    outs = sorted(p for p in OUT.rglob("*.webp"))
    T = 160
    cols = 8
    rows = (len(outs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * T, rows * T), (255, 0, 255))
    for i, p in enumerate(outs):
        im = Image.open(p).convert("RGBA")
        im.thumbnail((T - 8, T - 8))
        sheet.paste(im, ((i % cols) * T + (T - im.width) // 2, (i // cols) * T + (T - im.height) // 2), im)
    sheet.save(ROOT / "design" / "preview.png")
    print("preview: design/preview.png")


if __name__ == "__main__":
    main()
