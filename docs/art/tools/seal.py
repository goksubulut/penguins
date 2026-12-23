"""In-game seal (Fok) sprites, same watercolour style as gen.py (the Fok card).

usage: python3 seal.py <team red|blue> <pose> <out.svg>
poses: idle ready slide think win panic smug blink
The SVG is drawn on a 640 design grid and rendered at 512 px (2x of 256) by
render_seal.cjs; build_seal.py runs everything (downscale to 256, ghosts from idle, contact sheet).
"""
import math
import random
import re
import sys

R = random.Random(7)

BACK_D = '#3f5566'
BACK = '#5d7489'
BACK_L = '#8399ab'
BELLY_W = '#f7dc9a'
CHEEK = '#f6a9b0'
NAVY = '#26333d'
INK = '#3a2f33'

# beanie (red team) / scarf (blue team), sampled from the penguin sprites
BEANIE = '#7c2b3d'
BEANIE_D = '#5a1b2a'
BEANIE_L = '#9a4256'
CUFF = '#f2a0b0'
CUFF_D = '#d77f93'
POM = '#f6b3bf'
SCARF_D = '#3a3a7c'
SCARF_L = '#b4c0f0'

# ---------- upright geometry (same as the card) ----------
BODY = ('M320,98 C412,98 470,165 472,255 C474,322 474,352 490,420 '
        'C512,500 512,575 452,610 C402,636 238,636 188,610 '
        'C128,575 128,500 150,420 C166,352 166,322 168,255 C170,165 228,98 320,98 Z')
BELLY_P = ('M320,288 C372,286 418,318 438,372 C458,428 460,520 428,568 C400,604 360,612 320,612 '
           'C280,612 240,604 212,568 C180,520 182,428 202,372 C222,318 268,290 320,288 Z')
FACE_P = ('M320,168 C382,168 420,205 420,250 C420,292 378,318 320,318 '
          'C262,318 220,292 220,250 C220,205 258,168 320,168 Z')
TAIL_L = ('M268,596 C236,600 186,598 150,606 C120,614 112,634 130,636 '
          'C168,640 214,636 242,630 C264,624 282,616 288,606 Z')

FLIPPERS = {  # left flipper (viewer's left); right one is mirrored
    'down': 'M176,372 C150,392 118,440 104,492 C98,514 112,522 128,508 C150,486 176,452 194,420 Z',
    'out': 'M182,376 C150,352 112,322 84,294 C70,280 58,292 66,308 C90,346 136,398 194,432 Z',
    'up': 'M184,384 C164,334 140,262 126,212 C120,192 102,196 104,216 C110,282 140,382 194,432 Z',
    'hip': 'M178,372 C136,396 112,436 122,470 C130,494 162,488 196,458 Z',
}


def mirror(d):
    """mirror an absolute-coordinate path (x,y pairs) around x=320."""
    return re.sub(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',
                  lambda m: f'{640 - float(m.group(1)):g},{m.group(2)}', d)


def strokes(n, box, colors, wmin, wmax, lmin, lmax, opmin, opmax, ang=None, angj=0.6):
    x0, y0, x1, y1 = box
    s = []
    for _ in range(n):
        x = R.uniform(x0, x1); y = R.uniform(y0, y1)
        a = (ang if ang is not None else R.uniform(0, math.pi)) + R.uniform(-angj, angj)
        L = R.uniform(lmin, lmax)
        dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
        bend = R.uniform(-L * .15, L * .15)
        cx, cy = x - math.sin(a) * bend, y + math.cos(a) * bend
        s.append(f'<path d="M{x-dx:.1f},{y-dy:.1f} Q{cx:.1f},{cy:.1f} {x+dx:.1f},{y+dy:.1f}" '
                 f'stroke="{R.choice(colors)}" stroke-width="{R.uniform(wmin, wmax):.1f}" '
                 f'stroke-opacity="{R.uniform(opmin, opmax):.2f}" fill="none" stroke-linecap="round"/>')
    return '\n'.join(s)


def contour_strokes(n, cx, cy, rx, ry, colors, w, op):
    s = []
    for _ in range(n):
        t = R.uniform(0, 2 * math.pi)
        k = R.uniform(.78, 1.02)
        x = cx + math.cos(t) * rx * k; y = cy + math.sin(t) * ry * k
        a = t + math.pi / 2 + R.uniform(-.25, .25)
        L = R.uniform(25, 70)
        dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
        s.append(f'<path d="M{x-dx:.1f},{y-dy:.1f} L{x+dx:.1f},{y+dy:.1f}" stroke="{R.choice(colors)}" '
                 f'stroke-width="{R.uniform(w*.5, w):.1f}" stroke-opacity="{R.uniform(op*.4, op):.2f}" '
                 f'stroke-linecap="round" fill="none"/>')
    return '\n'.join(s)


def dots(n, box, colors, rmin, rmax, opmin, opmax, inside=None):
    x0, y0, x1, y1 = box
    s = []
    while len(s) < n:
        x = R.uniform(x0, x1); y = R.uniform(y0, y1)
        if inside and not inside(x, y):
            continue
        r = R.uniform(rmin, rmax)
        s.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r*R.uniform(.8,1.4):.1f}" ry="{r:.1f}" '
                 f'transform="rotate({R.uniform(0,180):.0f} {x:.1f} {y:.1f})" fill="{R.choice(colors)}" '
                 f'fill-opacity="{R.uniform(opmin, opmax):.2f}"/>')
    return '\n'.join(s)


def blob(x, y, r, col, op):
    m = 7
    pts = []
    for i in range(m):
        a = 2 * math.pi * i / m
        rr = r * R.uniform(.6, 1.3)
        pts.append((x + math.cos(a) * rr * 1.3, y + math.sin(a) * rr))
    mids = [((pts[i][0] + pts[(i + 1) % m][0]) / 2, (pts[i][1] + pts[(i + 1) % m][1]) / 2) for i in range(m)]
    d = f'M{mids[-1][0]:.1f},{mids[-1][1]:.1f} ' + ' '.join(
        f'Q{pts[i][0]:.1f},{pts[i][1]:.1f} {mids[i][0]:.1f},{mids[i][1]:.1f}' for i in range(m)) + 'Z'
    return f'<path d="{d}" fill="{col}" fill-opacity="{op:.2f}"/>'


def seal_spots(ok, box, n_dark=40, n_light=10):
    x0, y0, x1, y1 = box
    s = []
    while len(s) < n_dark:
        x = R.uniform(x0, x1); y = R.uniform(y0, y1)
        if ok(x, y):
            s.append(blob(x, y, R.uniform(4, 9), R.choice([BACK_D, '#34495a', '#4a6175']), R.uniform(.7, .95)))
    while len(s) < n_dark + n_light:
        x = R.uniform(x0, x1); y = R.uniform(y0, y1)
        if ok(x, y):
            s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{R.uniform(1.5,2.6):.1f}" fill="#b9c8d4" '
                     f'fill-opacity="{R.uniform(.3,.55):.2f}"/>')
    return '\n'.join(s)


def ticks(n, ok, box, w=(2.4, 3.4)):
    x0, y0, x1, y1 = box
    s = []
    while len(s) < n:
        x = R.uniform(x0, x1); y = R.uniform(y0, y1)
        if not ok(x, y):
            continue
        L = R.uniform(9, 15)
        s.append(f'<path d="M{x:.1f},{y:.1f} q{R.uniform(-1.5,1.5):.1f},{L/2:.1f} {R.uniform(-1,1):.1f},{L:.1f}" '
                 f'stroke="#7f898e" stroke-width="{R.uniform(*w):.1f}" stroke-opacity="{R.uniform(.55,.85):.2f}" '
                 f'stroke-linecap="round" fill="none"/>')
    return '\n'.join(s)


def die(x, y, rot, sc):
    S = 62
    top = f'M0,0 L{S},0 L{S+20},-16 L20,-16 Z'
    side = f'M{S},0 L{S+20},-16 L{S+20},{S-16} L{S},{S} Z'
    front = f'M0,0 L{S},0 L{S},{S} L0,{S} Z'
    pips = ''.join(f'<ellipse cx="{px}" cy="{py}" rx="7" ry="6.6" fill="{NAVY}" fill-opacity=".92"/>'
                   for px, py in [(15, 15), (47, 15), (31, 31), (15, 47), (47, 47)])
    return f'''<g transform="translate({x},{y}) rotate({rot}) scale({sc})">
    <path d="{side}" fill="url(#dieSide)"/><path d="{top}" fill="url(#dieTop)"/><path d="{front}" fill="url(#dieFront)"/>
    {pips}
    <ellipse cx="{S+10}" cy="{S/2-8}" rx="3.6" ry="6" fill="#c4434f" fill-opacity=".85"/>
    <path d="{front}" fill="none" stroke="#b9746e" stroke-width="3" stroke-opacity=".6" stroke-linejoin="round"/>
    <path d="{top}" fill="none" stroke="#b9746e" stroke-width="2.4" stroke-opacity=".5" stroke-linejoin="round"/>
    <path d="{side}" fill="none" stroke="#a0625e" stroke-width="2.4" stroke-opacity=".55" stroke-linejoin="round"/>
  </g>'''


DEFS = f'''<defs>
  <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n1"/>
    <feDisplacementMap in="SourceGraphic" in2="n1" scale="4" xChannelSelector="R" yChannelSelector="G" result="d1"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.3" numOctaves="2" seed="9" result="n2"/>
    <feDisplacementMap in="d1" in2="n2" scale="7" xChannelSelector="R" yChannelSelector="G" result="edge"/>
    <feComposite in="d1" in2="edge" operator="in" result="d2"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="4" seed="21" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.7  0 0 0 0 0.72  0 0 0 0 0.75  0 0 0 -0.9 0.5" result="gA"/>
    <feComposite in="gA" in2="d2" operator="in" result="grain"/>
    <feBlend in="grain" in2="d2" mode="multiply" result="b1"/>
    <feComposite in="b1" in2="d2" operator="in"/>
  </filter>
  <filter id="dry" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="13" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="2"/>
  </filter>
  <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="soft12" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>
  <radialGradient id="backG" cx="0.42" cy="0.28" r="0.85">
    <stop offset="0" stop-color="{BACK_L}"/><stop offset="0.45" stop-color="{BACK}"/><stop offset="1" stop-color="{BACK_D}"/>
  </radialGradient>
  <radialGradient id="bellyG" cx="0.45" cy="0.55" r="0.7">
    <stop offset="0" stop-color="#fffcf4"/><stop offset="0.75" stop-color="#fbf3e2"/><stop offset="1" stop-color="#f1e3c6"/>
  </radialGradient>
  <radialGradient id="faceG" cx="0.5" cy="0.62" r="0.6">
    <stop offset="0" stop-color="#e9eef1"/><stop offset="0.6" stop-color="#c4d0da"/>
    <stop offset="1" stop-color="#a5b6c4" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="flipG" cx="0.4" cy="0.2" r="1">
    <stop offset="0" stop-color="#6e8599"/><stop offset="1" stop-color="#3c5162"/>
  </radialGradient>
  <radialGradient id="pomG" cx="0.4" cy="0.35" r="0.7">
    <stop offset="0" stop-color="#fde3e8"/><stop offset="0.6" stop-color="{POM}"/><stop offset="1" stop-color="#e48c9e"/>
  </radialGradient>
  <linearGradient id="hatG" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="{BEANIE_L}"/><stop offset="0.6" stop-color="{BEANIE}"/><stop offset="1" stop-color="{BEANIE_D}"/>
  </linearGradient>
  <linearGradient id="dieFront" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff4ea"/><stop offset="1" stop-color="#f8d6c6"/>
  </linearGradient>
  <linearGradient id="dieTop" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#fffaf3"/><stop offset="1" stop-color="#ffffff"/>
  </linearGradient>
  <linearGradient id="dieSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#f3b9a9"/><stop offset="1" stop-color="#e6998f"/>
  </linearGradient>
</defs>'''


# ---------------- face parts ----------------
def eyes(kind, lx=262, rx=378, y=214, s=1.0):
    E = []
    a, b = 19 * s, 21 * s
    for i, x in enumerate((lx, rx)):
        if kind == 'open':
            E.append(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{NAVY}"/>'
                     f'<ellipse cx="{x+6*s}" cy="{y-8*s}" rx="{7*s}" ry="{7.5*s}" fill="#fff"/>'
                     f'<circle cx="{x-6*s}" cy="{y+9*s}" r="{3*s}" fill="#fff" fill-opacity=".8"/>')
        elif kind == 'happy':  # closed, smiling arcs
            E.append(f'<path d="M{x-17*s},{y+6*s} Q{x},{y-18*s} {x+17*s},{y+6*s}" stroke="{NAVY}" '
                     f'stroke-width="{6*s}" stroke-linecap="round" fill="none"/>')
        elif kind == 'closed':  # blink
            E.append(f'<path d="M{x-17*s},{y-2*s} Q{x},{y+16*s} {x+17*s},{y-2*s}" stroke="{NAVY}" '
                     f'stroke-width="{6*s}" stroke-linecap="round" fill="none"/>'
                     f'<path d="M{x+(-17 if i == 0 else 17)*s},{y-2*s} l{(-6 if i == 0 else 6)*s},{-5*s}" '
                     f'stroke="{NAVY}" stroke-width="{4*s}" stroke-linecap="round"/>')
        elif kind == 'half':  # smug, sleepy lids
            E.append(f'<path d="M{x-a},{y} A{a},{b} 0 0 0 {x+a},{y} Z" fill="{NAVY}"/>'
                     f'<circle cx="{x+6*s}" cy="{y+6*s}" r="{4*s}" fill="#fff" fill-opacity=".85"/>'
                     f'<path d="M{x-a-4*s},{y-1*s} Q{x},{y-7*s} {x+a+4*s},{y-1*s}" stroke="{NAVY}" '
                     f'stroke-width="{5.5*s}" stroke-linecap="round" fill="none"/>')
        elif kind == 'wide':  # panic
            E.append(f'<ellipse cx="{x}" cy="{y}" rx="{a+3*s}" ry="{b+4*s}" fill="#ffffff" stroke="{NAVY}" stroke-width="{4*s}"/>'
                     f'<circle cx="{x}" cy="{y+2*s}" r="{9*s}" fill="{NAVY}"/>'
                     f'<circle cx="{x+3*s}" cy="{y-1*s}" r="{3*s}" fill="#fff"/>')
        elif kind == 'look':  # thinking: pupils up and to the side
            E.append(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{NAVY}"/>'
                     f'<ellipse cx="{x+8*s}" cy="{y-10*s}" rx="{7*s}" ry="{7.5*s}" fill="#fff"/>')
    return ''.join(E)


def brows(kind):
    c = f'stroke="{BACK_D}" stroke-width="5" stroke-linecap="round" fill="none" stroke-opacity=".8"'
    return {
        'normal': f'<path d="M244,182 q16,-10 32,-3" {c}/><path d="M364,179 q18,-8 32,4" {c}/>',
        'raised': f'<path d="M240,170 q20,-16 40,-4" {c}/><path d="M360,166 q20,-12 40,4" {c}/>',
        'smug': f'<path d="M242,190 q18,-4 36,0" {c}/><path d="M362,184 q18,-12 36,0" {c}/>',
        'think': f'<path d="M244,186 q16,-4 32,2" {c}/><path d="M362,172 q18,-14 36,0" {c}/>',
        'none': '',
    }[kind]


def mouth(kind):
    k = f'stroke="{INK}" stroke-width="3.2" stroke-linecap="round" fill="none"'
    if kind == 'smile':
        return (f'<path d="M320,258 L320,272 M320,272 q-10,10 -20,3 M320,272 q11,10 22,1" {k}/>'
                '<path d="M314,280 q6,8 13,0 z" fill="#ef8c98" fill-opacity=".85"/>')
    if kind == 'laugh':
        return (f'<path d="M320,258 L320,268" {k}/>'
                f'<path d="M298,270 Q320,304 342,270 Z" fill="#6b2d36" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
                '<path d="M308,286 Q320,300 332,286 Q320,280 308,286 Z" fill="#ef8c98"/>')
    if kind == 'o':
        return (f'<path d="M320,258 L320,266" {k}/>'
                f'<ellipse cx="320" cy="282" rx="11" ry="14" fill="#6b2d36" stroke="{INK}" stroke-width="3"/>'
                '<ellipse cx="320" cy="290" rx="6" ry="4" fill="#ef8c98"/>')
    if kind == 'smirk':
        return (f'<path d="M320,258 L320,272 M320,272 q-8,4 -16,2 M320,272 q14,6 26,-8" {k}/>')
    if kind == 'hmm':
        return f'<path d="M320,258 L320,272 M306,278 q8,-5 14,-1 q7,4 14,-1" {k}/>'
    raise ValueError(kind)


def whiskers(cx=320, cy=262, sx=1.0):
    s = []
    for side in (1, -1):
        bx = cx + side * 34 * sx
        for dy, ang, L in [(-5, -12, 50), (2, 0, 56), (9, 12, 48)]:
            a = math.radians(ang)
            x0, y0 = bx, cy + dy
            x1, y1 = x0 + side * math.cos(a) * L * sx, y0 + math.sin(a) * L
            mx, my = (x0 + x1) / 2, (y0 + y1) / 2 - 7
            s.append(f'<path d="M{x0:.1f},{y0:.1f} Q{mx:.1f},{my:.1f} {x1:.1f},{y1:.1f}" stroke="#ffffff" '
                     f'stroke-width="2.2" stroke-opacity=".75" stroke-linecap="round" fill="none"/>')
    return ''.join(s)


def face(eye_kind, brow_kind, mouth_kind):
    return f'''
  <path d="{FACE_P}" fill="url(#faceG)" fill-opacity=".9" filter="url(#soft2)"/>
  <ellipse cx="236" cy="262" rx="28" ry="21" fill="{CHEEK}" fill-opacity=".9" filter="url(#soft2)"/>
  <ellipse cx="404" cy="262" rx="28" ry="21" fill="{CHEEK}" fill-opacity=".9" filter="url(#soft2)"/>
  {eyes(eye_kind)}
  {brows(brow_kind)}
  <ellipse cx="300" cy="266" rx="30" ry="23" fill="#fbf6ee"/>
  <ellipse cx="340" cy="266" rx="30" ry="23" fill="#fbf6ee"/>
  {dots(10, (280, 258, 360, 282), ['#7c8a94'], 1.6, 2.2, .6, .85, inside=lambda x, y: abs(x-320) > 12)}
  {whiskers()}
  <path d="M304,244 C304,235 336,235 336,244 C336,253 325,259 320,259 C315,259 304,253 304,244 Z" fill="{INK}"/>
  <ellipse cx="314" cy="242" rx="5.5" ry="2.8" fill="#fff" fill-opacity=".55"/>
  {mouth(mouth_kind)}'''


# ---------------- accessories ----------------
def beanie(cx=320, cy=175, rot=-6, sc=1.0, pom_dx=0, pom_dy=0):
    """maroon knit beanie with pink cuff and pompom, sized for the upright head."""
    dome = 'M190,170 C186,92 246,52 320,52 C394,52 452,92 450,170 Z'
    cuff = 'M176,150 C240,132 400,132 464,150 C472,168 472,186 464,198 C400,180 240,180 176,198 C168,186 168,168 176,150 Z'
    ribs = ''.join(f'<path d="M{x},{70 + abs(x-320)*0.35:.0f} Q{x + (x-320)*0.06:.0f},120 {x + (x-320)*0.08:.0f},166" '
                   f'stroke="{BEANIE_D}" stroke-width="4" stroke-opacity=".55" fill="none" stroke-linecap="round"/>'
                   for x in range(214, 440, 22))
    cribs = ''.join(f'<path d="M{x},{150 - (320-abs(x-320))*0.05:.0f} L{x},{190 - (320-abs(x-320))*0.05:.0f}" '
                    f'stroke="{CUFF_D}" stroke-width="4" stroke-opacity=".7" stroke-linecap="round"/>'
                    for x in range(188, 460, 14))
    px, py = 262 + pom_dx, 50 + pom_dy
    fluff = ''.join(
        f'<path d="M{px + math.cos(a)*R.uniform(16,36):.1f},{py + math.sin(a)*R.uniform(16,36):.1f} '
        f'l{math.cos(a)*R.uniform(8,14):.1f},{math.sin(a)*R.uniform(8,14):.1f}" stroke="{R.choice(["#fde3e8", "#e48c9e", "#f9c7d0"])}" '
        f'stroke-width="{R.uniform(3,5):.1f}" stroke-linecap="round"/>'
        for a in [i * 2 * math.pi / 44 + R.uniform(-.1, .1) for i in range(44)])
    return f'''<g transform="translate({cx},{cy}) rotate({rot}) scale({sc}) translate(-320,-175)">
    <path d="{dome}" fill="url(#hatG)"/>
    {ribs}
    {strokes(14, (200, 60, 440, 160), [BEANIE_L, '#a8566a', BEANIE_D], 4, 9, 20, 40, .2, .45, ang=math.pi/2, angj=.3)}
    <path d="{cuff}" fill="{CUFF}"/>
    {cribs}
    <path d="M178,152 C240,136 400,136 462,152" stroke="#fbd0d8" stroke-width="5" stroke-opacity=".7" fill="none" stroke-linecap="round"/>
    <path d="M176,196 C240,180 400,180 464,196" stroke="{CUFF_D}" stroke-width="5" stroke-opacity=".6" fill="none" stroke-linecap="round"/>
    <circle cx="{px}" cy="{py}" r="40" fill="url(#pomG)"/>
    {fluff}
  </g>'''


def scarf(tail='hang', tx=0, ty=0, rot=0):
    band = 'M160,290 C240,326 400,326 480,290 L486,338 C404,378 236,378 154,338 Z'
    tails = {
        'hang': 'M384,334 L438,330 C446,380 452,424 462,470 L412,478 C404,430 394,384 384,334 Z',
        'fly': 'M392,330 L436,318 C470,300 520,270 566,262 L572,306 C524,314 478,340 432,362 Z',
        'flyleft': 'M250,340 L210,330 C170,322 120,320 76,330 L72,284 C122,276 176,284 236,300 Z',
    }
    tpath = tails[tail]
    # stripes: vertical bands across the neck band, horizontal on the tail
    st_band = ''.join(f'<rect x="{x}" y="270" width="20" height="120" fill="{SCARF_L}" '
                      f'transform="skewX(-6)"/>' for x in range(150, 500, 40))
    if tail == 'hang':
        st_tail = ''.join(f'<rect x="370" y="{y}" width="110" height="16" fill="{SCARF_L}"/>' for y in range(344, 480, 32))
        fringe_pts = [(414 + i * 9, 478 - i * 1.6) for i in range(6)]
        fringe = ''.join(f'<path d="M{x:.0f},{y:.0f} l{R.uniform(-2,2):.1f},16" stroke="{SCARF_D}" stroke-width="4" stroke-linecap="round"/>'
                         for x, y in fringe_pts)
    elif tail == 'fly':
        st_tail = ''.join(f'<rect x="{x}" y="240" width="16" height="140" fill="{SCARF_L}" transform="rotate(-22 {x} 300)"/>'
                          for x in range(420, 580, 32))
        fringe = ''.join(f'<path d="M{566+i*1.2:.0f},{262+i*9:.0f} l16,{R.uniform(-3,3):.1f}" stroke="{SCARF_D}" stroke-width="4" stroke-linecap="round"/>'
                         for i in range(6))
    else:
        st_tail = ''.join(f'<rect x="{x}" y="260" width="16" height="100" fill="{SCARF_L}" transform="rotate(8 {x} 310)"/>'
                          for x in range(80, 250, 32))
        fringe = ''.join(f'<path d="M{74-i*.4:.0f},{286+i*8.5:.0f} l-16,{R.uniform(-3,3):.1f}" stroke="{SCARF_D}" stroke-width="4" stroke-linecap="round"/>'
                         for i in range(6))
    return f'''<g transform="translate({tx},{ty}) rotate({rot} 320 330)">
    <clipPath id="scTail"><path d="{tpath}"/></clipPath>
    <clipPath id="scBand"><path d="{band}"/></clipPath>
    {fringe}
    <path d="{tpath}" fill="{SCARF_D}"/>
    <g clip-path="url(#scTail)">{st_tail}</g>
    <path d="{band}" fill="{SCARF_D}"/>
    <g clip-path="url(#scBand)">{st_band}
      <path d="M150,300 C240,338 400,338 490,300" stroke="#ffffff" stroke-width="8" stroke-opacity=".25" fill="none"/>
      <path d="M150,346 C240,384 400,384 490,346" stroke="#1f1f4d" stroke-width="10" stroke-opacity=".35" fill="none"/>
    </g>
    <path d="M384,320 C392,306 432,306 440,322 C446,342 428,356 410,354 C392,352 380,336 384,320 Z" fill="{SCARF_D}"/>
    <path d="M396,316 L404,352 M418,312 L424,352" stroke="{SCARF_L}" stroke-width="8"/>
  </g>'''


def scarf_slide():
    band = 'M408,292 C424,360 430,450 420,540 L462,534 C472,450 466,360 450,282 Z'
    tail = 'M414,306 C370,290 316,276 262,280 L258,320 C312,318 366,328 420,346 Z'
    st_band = ''.join(f'<rect x="390" y="{y}" width="100" height="18" fill="{SCARF_L}" transform="rotate(-6 440 {y})"/>'
                      for y in range(280, 560, 38))
    st_tail = ''.join(f'<rect x="{x}" y="260" width="18" height="100" fill="{SCARF_L}" transform="rotate(10 {x} 300)"/>'
                      for x in range(270, 420, 38))
    fringe = ''.join(f'<path d="M{262-i*.6:.0f},{284+i*7:.0f} l-18,{R.uniform(-3,3):.1f}" stroke="{SCARF_D}" '
                     f'stroke-width="4.5" stroke-linecap="round"/>' for i in range(6))
    return f'''<clipPath id="ssB"><path d="{band}"/></clipPath><clipPath id="ssT"><path d="{tail}"/></clipPath>
    {fringe}
    <path d="{tail}" fill="{SCARF_D}"/><g clip-path="url(#ssT)">{st_tail}</g>
    <path d="{band}" fill="{SCARF_D}"/><g clip-path="url(#ssB)">{st_band}
      <path d="M454,282 C470,360 474,450 466,540" stroke="#1f1f4d" stroke-width="10" stroke-opacity=".35" fill="none"/></g>
    <path d="M404,300 C404,286 438,284 442,300 C446,318 432,330 418,328 C404,326 400,312 404,300 Z" fill="{SCARF_D}"/>
    <path d="M412,294 L418,326 M428,292 L432,326" stroke="{SCARF_L}" stroke-width="7"/>'''


def sweat():
    drop = lambda x, y, s: (f'<path d="M{x},{y} C{x+8*s},{y+12*s} {x+10*s},{y+20*s} {x},{y+24*s} '
                            f'C{x-10*s},{y+20*s} {x-8*s},{y+12*s} {x},{y} Z" fill="#9fd0ee" stroke="#5f9fc8" stroke-width="2.5"/>'
                            f'<ellipse cx="{x-2*s}" cy="{y+16*s}" rx="{2.5*s}" ry="{4*s}" fill="#fff" fill-opacity=".8"/>')
    marks = ('<g stroke="#5f9fc8" stroke-width="5" stroke-linecap="round">'
             '<path d="M476,118 l16,-14"/><path d="M490,146 l20,-4"/><path d="M164,120 l-16,-14"/></g>')
    return drop(140, 150, 2.0) + drop(490, 170, 1.7) + marks


def sparkles(pts):
    out = []
    for x, y, s, c in pts:
        out.append(f'<path d="M{x},{y-12*s} l{4*s},{8*s} l{8*s},{4*s} l{-8*s},{4*s} l{-4*s},{8*s} '
                   f'l{-4*s},{-8*s} l{-8*s},{-4*s} l{8*s},{-4*s} z" fill="{c}" fill-opacity=".9"/>')
    return ''.join(out)


# ---------------- bodies ----------------
def upright_body(fl_left, fl_right, front_flipper=''):
    def ok(x, y):
        bx = (x - 320) / 140; by = (y - 455) / 160
        fx = (x - 320) / 108; fy = (y - 243) / 82
        return bx * bx + by * by > 1.05 and fx * fx + fy * fy > 1.15
    fl = FLIPPERS[fl_left]
    fr = mirror(FLIPPERS[fl_right])
    return f'''
  <clipPath id="bodyClip"><path d="{BODY}"/></clipPath>
  <clipPath id="bellyClip"><path d="{BELLY_P}"/></clipPath>
  <clipPath id="flipClip"><path d="{fl}"/><path d="{fr}"/><path d="{TAIL_L}"/><path d="{mirror(TAIL_L)}"/></clipPath>
  <path d="{TAIL_L}" fill="url(#flipG)"/>
  <path d="{mirror(TAIL_L)}" fill="url(#flipG)"/>
  <path d="{BODY}" fill="url(#backG)"/>
  <g clip-path="url(#bodyClip)">
    {contour_strokes(220, 320, 370, 160, 270, [BACK_D, '#4c6377', BACK_L, '#93a8b8', '#6b8296'], 16, .45)}
    {strokes(90, (150, 100, 490, 630), [BACK_L, '#a3b6c4', BACK_D, '#7088a0'], 8, 18, 24, 60, .12, .35, ang=math.pi/2, angj=.5)}
    <ellipse cx="200" cy="430" rx="26" ry="80" fill="#8fc7c4" fill-opacity=".22" filter="url(#soft12)"/>
    <ellipse cx="452" cy="470" rx="24" ry="70" fill="#d79bb1" fill-opacity=".2" filter="url(#soft12)"/>
    {seal_spots(ok, (160, 110, 480, 600))}
    <path d="M150,420 C160,520 170,590 220,620 L130,640 Z" fill="#2c3e4c" fill-opacity=".35" filter="url(#soft12)"/>
    <path d="M490,420 C480,520 470,590 420,620 L510,640 Z" fill="#2c3e4c" fill-opacity=".35" filter="url(#soft12)"/>
  </g>
  <path d="{BODY}" fill="none" stroke="#2c3d4a" stroke-width="8" stroke-opacity=".55" filter="url(#soft2)" clip-path="url(#bodyClip)"/>
  <path d="{BELLY_P}" fill="url(#bellyG)"/>
  <g clip-path="url(#bellyClip)">
    <ellipse cx="320" cy="306" rx="120" ry="34" fill="{BELLY_W}" fill-opacity=".9" filter="url(#soft12)"/>
    <ellipse cx="212" cy="390" rx="26" ry="70" fill="#f4b842" fill-opacity=".9" filter="url(#soft12)"/>
    <ellipse cx="428" cy="390" rx="26" ry="70" fill="#f4b842" fill-opacity=".9" filter="url(#soft12)"/>
    <ellipse cx="320" cy="470" rx="85" ry="100" fill="#fffbf1" fill-opacity=".85" filter="url(#soft12)"/>
    <ellipse cx="232" cy="520" rx="24" ry="40" fill="#f4b0bd" fill-opacity=".5" filter="url(#soft12)"/>
    <ellipse cx="412" cy="490" rx="20" ry="46" fill="#94d0c9" fill-opacity=".48" filter="url(#soft12)"/>
    {dots(10, (200, 380, 440, 600), ['#f4a9b6', '#9fd5cf', '#f7d36a', '#c5b5e4'], 2.6, 4.4, .5, .85, inside=lambda x, y: ((x-320)/115)**2+((y-470)/125)**2 < 1)}
    {ticks(18, lambda x, y: ((x-320)/112)**2 + ((y-465)/120)**2 < 1, (210, 350, 430, 585))}
  </g>
  <path d="{fl}" fill="url(#flipG)"/>
  <path d="{fr}" fill="url(#flipG)"/>
  <g clip-path="url(#flipClip)">
    {strokes(60, (60, 180, 580, 640), [BACK_L, '#9cb0c0', '#33485a', BACK], 4, 8, 14, 34, .2, .5)}
  </g>
  <g stroke="#2e3f4c" stroke-width="3" stroke-opacity=".55" stroke-linecap="round" fill="none">
    <path d="M140,616 q-8,6 -10,14"/><path d="M168,612 q-6,8 -6,18"/><path d="M198,610 q-2,8 0,18"/>
    <path d="M500,616 q8,6 10,14"/><path d="M472,612 q6,8 6,18"/><path d="M442,610 q2,8 0,18"/>
  </g>'''


CHIN_FLIPPER = 'M470,372 C446,420 404,410 372,356 C358,332 342,306 352,294 C364,280 386,296 398,314 C420,346 446,356 474,352 Z'

POSES = {
    #        flippers(l, r)       eyes      brows     mouth
    'idle':  (('down', 'down'), 'open', 'normal', 'smile'),
    'blink': (('down', 'down'), 'closed', 'normal', 'smile'),
    'ready': (('out', 'out'), 'open', 'raised', 'smile'),
    'win':   (('up', 'up'), 'happy', 'raised', 'laugh'),
    'panic': (('up', 'out'), 'wide', 'raised', 'o'),
    'smug':  (('hip', 'hip'), 'half', 'smug', 'smirk'),
    'think': (('down', 'down'), 'look', 'think', 'hmm'),
}


def upright(team, pose):
    (fl, fr), ek, bk, mk = POSES[pose]
    if team == 'red':
        bk = 'none'  # the beanie cuff covers the brow line
    body = upright_body(fl, fr)
    front = ''
    if team == 'blue':
        front += scarf('hang')
    if pose == 'think':
        front += f'<path d="{CHIN_FLIPPER}" fill="url(#flipG)"/>'
        front += f'<path d="M360,300 q10,-2 16,8 M366,292 q10,0 14,10" stroke="#2e3f4c" stroke-width="3" stroke-opacity=".5" fill="none" stroke-linecap="round"/>'
    if team == 'red':
        front += beanie()
    extras = ''
    if pose == 'panic':
        extras += sweat()
    if pose == 'win':
        extras += sparkles([(120, 150, 1.4, '#f7d36a'), (520, 150, 1.2, '#f4a9b6'), (90, 300, .9, '#9fd5cf'), (556, 300, 1.0, '#f7d36a')])
    if pose == 'think':
        extras += ('<circle cx="500" cy="170" r="7" fill="#dfe9f2" stroke="#8ea6ba" stroke-width="3"/>'
                   '<circle cx="522" cy="134" r="10" fill="#dfe9f2" stroke="#8ea6ba" stroke-width="3"/>')
        extras += die(510, 46, 14, .78)
    if pose == 'smug':
        extras += die(520, 420, -18, .62)
        extras += sparkles([(560, 400, .8, '#f7d36a')])
    # the whole figure, anchored at the feet baseline (y=626) like the penguins
    return f'''<g transform="translate(320,626) scale(0.89) translate(-320,-640)">
<g filter="url(#rough)">{body}</g>
<g filter="url(#dry)">{face(ek, bk, mk)}</g>
<g filter="url(#rough)">{front}</g>
<g filter="url(#rough)">{extras}</g>
</g>'''


# ---------------- slide (horizontal, facing right) ----------------
S_BODY = ('M70,470 C70,404 170,380 290,372 C370,366 410,330 446,296 C486,258 570,260 596,318 '
          'C620,374 608,430 572,474 C530,530 430,556 300,558 C170,560 70,532 70,470 Z')
S_BELLY = ('M100,500 C150,548 420,566 526,510 C566,488 596,450 600,410 C572,470 480,510 330,516 '
           'C220,520 140,510 100,486 Z')
S_TAIL = ('M96,456 C70,430 40,410 18,404 C6,402 4,416 14,424 C30,438 46,452 52,462 '
          'C40,470 22,486 14,500 C8,512 20,518 30,510 C50,494 76,486 100,488 Z')
S_FLIP = 'M330,404 C292,396 240,394 196,404 C176,408 178,422 196,424 C240,428 290,432 336,438 Z'


def slide(team):
    def ok(x, y):
        return y < 470 - (x - 100) * 0.05 and ((x - 532) / 74) ** 2 + ((y - 352) / 66) ** 2 > 1.1
    face_g = f'''
  <ellipse cx="530" cy="350" rx="80" ry="66" fill="url(#faceG)" fill-opacity=".9" filter="url(#soft2)"/>
  <ellipse cx="478" cy="378" rx="22" ry="17" fill="{CHEEK}" fill-opacity=".9" filter="url(#soft2)"/>
  <ellipse cx="590" cy="378" rx="16" ry="16" fill="{CHEEK}" fill-opacity=".85" filter="url(#soft2)"/>
  {eyes('open', 500, 572, 330, 0.85)}
  <ellipse cx="530" cy="384" rx="26" ry="20" fill="#fbf6ee"/>
  <ellipse cx="566" cy="384" rx="26" ry="20" fill="#fbf6ee"/>
  {whiskers(548, 382, 0.8)}
  <path d="M534,364 C534,356 562,356 562,364 C562,372 552,377 548,377 C544,377 534,372 534,364 Z" fill="{INK}"/>
  <path d="M548,377 L548,388 M548,388 q-9,8 -17,2 M548,388 q9,8 18,1" stroke="{INK}" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M542,396 q6,7 12,0 z" fill="#ef8c98"/>'''
    body = f'''
  <clipPath id="sBody"><path d="{S_BODY}"/></clipPath>
  <clipPath id="sBelly"><path d="{S_BELLY}"/></clipPath>
  <path d="{S_TAIL}" fill="url(#flipG)"/>
  <path d="{S_BODY}" fill="url(#backG)"/>
  <g clip-path="url(#sBody)">
    {strokes(200, (70, 260, 610, 560), [BACK_D, '#4c6377', BACK_L, '#93a8b8', '#6b8296'], 8, 18, 30, 80, .15, .4, ang=0.12, angj=.3)}
    {seal_spots(ok, (90, 280, 600, 520), 38, 8)}
    <path d="M70,470 C70,404 170,380 290,372 C370,366 410,330 446,296" stroke="#b3c6d4" stroke-width="22" stroke-opacity=".45" fill="none" filter="url(#soft12)"/>
  </g>
  <path d="{S_BODY}" fill="none" stroke="#2c3d4a" stroke-width="8" stroke-opacity=".55" filter="url(#soft2)" clip-path="url(#sBody)"/>
  <path d="{S_BELLY}" fill="url(#bellyG)"/>
  <g clip-path="url(#sBelly)">
    <ellipse cx="470" cy="470" rx="90" ry="40" fill="#f4b842" fill-opacity=".85" filter="url(#soft12)"/>
    <ellipse cx="200" cy="520" rx="60" ry="22" fill="#f4b0bd" fill-opacity=".5" filter="url(#soft12)"/>
    <ellipse cx="330" cy="525" rx="60" ry="22" fill="#94d0c9" fill-opacity=".45" filter="url(#soft12)"/>
    {ticks(12, lambda x, y: True, (150, 488, 470, 520))}
  </g>
  <path d="{S_FLIP}" fill="url(#flipG)"/>
  <path d="M196,412 C240,404 290,404 330,412" stroke="#9cb0c0" stroke-width="5" stroke-opacity=".5" fill="none" stroke-linecap="round"/>'''
    front = ''
    if team == 'blue':
        front += scarf_slide()
    if team == 'red':
        front += beanie(cx=530, cy=296, rot=16, sc=0.6, pom_dx=-10, pom_dy=8)
    lines = ('<g stroke="#9fc2dc" stroke-width="7" stroke-linecap="round" stroke-opacity=".9">'
             '<path d="M0,560 l60,0"/><path d="M30,590 l90,0"/><path d="M8,375 l40,0"/></g>')
    return f'''<g transform="translate(320,330) scale(0.95) translate(-320,-330) translate(8,-6)">
<g filter="url(#rough)">{lines}{body}</g>
<g filter="url(#dry)">{face_g}</g>
<g filter="url(#rough)">{front}</g>
</g>'''


def build(team, pose):
    R.seed(7)
    inner = slide(team) if pose == 'slide' else upright(team, pose)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">\n'
            f'{DEFS}\n{inner}\n</svg>\n')


if __name__ == '__main__':
    team, pose, out = sys.argv[1], sys.argv[2], sys.argv[3]
    open(out, 'w').write(build(team, pose))
