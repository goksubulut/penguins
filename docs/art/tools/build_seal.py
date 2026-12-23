"""Build every seal sprite: python3 docs/art/tools/build_seal.py <repo root> <work dir>
writes docs/art/seal/*.svg and public/assets/characters/seal_*.webp, plus a contact sheet in <work dir>."""
import os, subprocess, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seal

root, work = sys.argv[1], sys.argv[2]
os.makedirs(work, exist_ok=True)
svgdir = os.path.join(root, 'docs/art/seal'); os.makedirs(svgdir, exist_ok=True)
chars = os.path.join(root, 'public/assets/characters')
SETS = {'red': ['idle', 'ready', 'slide', 'think', 'win', 'panic', 'smug', 'blink'],
        'blue': ['idle', 'ready', 'slide', 'win', 'panic', 'blink']}
args, names = [], []
for team, poses in SETS.items():
    for pose in poses:
        n = f'seal_{team}_{pose}'
        sp = os.path.join(svgdir, n + '.svg')
        open(sp, 'w').write(seal.build(team, pose))
        args += [sp, os.path.join(work, n + '_2x.png')]; names.append(n)
subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render_seal.cjs'), *args], check=True)


def save(im, n):
    im.save(os.path.join(chars, n + '.webp'), 'WEBP', quality=90, method=6)
    im.save(os.path.join(work, n + '.png'))


for n in names:
    im = Image.open(os.path.join(work, n + '_2x.png')).convert('RGBA').resize((256, 256), Image.LANCZOS)
    save(im, n)


def ghost(src, dark, light):
    """pale, washed-out version like penguin_ghost_*: luminance mapped onto a tint ramp."""
    im = Image.open(os.path.join(work, src + '.png')).convert('RGBA')
    L = im.convert('L')
    r, g, b, a = im.split()
    lut = lambda i: [int(dark[i] + (light[i] - dark[i]) * min(1, (v / 255) ** 0.55)) for v in range(256)]
    return Image.merge('RGBA', (L.point(lut(0)), L.point(lut(1)), L.point(lut(2)), a))


save(ghost('seal_red_idle', (176, 118, 128), (250, 240, 243)), 'seal_ghost_red')
save(ghost('seal_blue_idle', (84, 122, 170), (232, 247, 255)), 'seal_ghost_blue')

# contact sheet: penguin pose (top) vs seal pose (bottom), at 256 and ~100 px
cols = [(t, p) for t, ps in SETS.items() for p in ps] + [('ghost', 'red'), ('ghost', 'blue')]
W = 256 * len(cols)
sheet = Image.new('RGBA', (W, 256 * 2 + 110), (200, 220, 235, 255))
d = ImageDraw.Draw(sheet)
for i, (t, p) in enumerate(cols):
    pn = f'penguin_{t}_{p}'; sn = f'seal_{t}_{p}'
    for row, n in enumerate([pn, sn]):
        f = os.path.join(chars, n + '.webp')
        if os.path.exists(f):
            im = Image.open(f).convert('RGBA')
            sheet.alpha_composite(im, (i * 256, row * 256))
            sm = im.resize((100, 100), Image.LANCZOS)
            sheet.alpha_composite(sm, (i * 256 + (0 if row == 0 else 120), 512 + 6))
    d.line([(i * 256, 0), (i * 256, sheet.height)], fill=(150, 170, 190, 255))
    d.text((i * 256 + 6, 4), f'{t}_{p}', fill=(40, 50, 60, 255))
sheet.save(os.path.join(work, 'seal_contact_sheet.png'))
sheet.resize((W // 2, sheet.height // 2), Image.LANCZOS).save(os.path.join(work, 'seal_contact_sheet_small.png'))
print('ok', len(names) + 2, 'sprites')
