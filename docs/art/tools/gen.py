import random, math, sys

R = random.Random(7)
out = sys.argv[1] if len(sys.argv) > 1 else 'fok.svg'

# ---------- palette ----------
BACK_D = '#3f5566'
BACK = '#5d7489'
BACK_L = '#8399ab'
BELLY = '#f9efdc'
BELLY_W = '#f7dc9a'
CHEEK = '#f6a9b0'
NAVY = '#26333d'

# ---------- shapes ----------
BODY = ('M320,98 C412,98 470,165 472,255 C474,322 474,352 490,420 '
        'C512,500 512,575 452,610 C402,636 238,636 188,610 '
        'C128,575 128,500 150,420 C166,352 166,322 168,255 C170,165 228,98 320,98 Z')
BELLY_P = ('M320,288 C372,286 418,318 438,372 C458,428 460,520 428,568 C400,604 360,612 320,612 '
           'C280,612 240,604 212,568 C180,520 182,428 202,372 C222,318 268,290 320,288 Z')
FACE_P = ('M320,168 C382,168 420,205 420,250 C420,292 378,318 320,318 '
          'C262,318 220,292 220,250 C220,205 258,168 320,168 Z')
FLIP_L = ('M176,372 C150,392 118,440 104,492 C98,514 112,522 128,508 '
          'C150,486 176,452 194,420 Z')
FLIP_R = ('M464,372 C490,392 522,440 536,492 C542,514 528,522 512,508 '
          'C490,486 464,452 446,420 Z')
TAIL_L = ('M268,596 C236,600 186,598 150,606 C120,614 112,634 130,636 '
          'C168,640 214,636 242,630 C264,624 282,616 288,606 Z')
TAIL_R = ('M372,596 C404,600 454,598 490,606 C520,614 528,634 510,636 '
          'C472,640 426,636 398,630 C376,624 358,616 352,606 Z')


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


def contour_strokes(n, cx, cy, rx, ry, colors, w, op, y0=0, y1=640):
    """strokes following the body contour (vertical-ish on the sides)."""
    s = []
    for _ in range(n):
        t = R.uniform(0, 2 * math.pi)
        k = R.uniform(.78, 1.02)
        x = cx + math.cos(t) * rx * k; y = cy + math.sin(t) * ry * k
        if not (y0 < y < y1):
            continue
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
        rx = r * R.uniform(.8, 1.4)
        s.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{r:.1f}" '
                 f'transform="rotate({R.uniform(0,180):.0f} {x:.1f} {y:.1f})" fill="{R.choice(colors)}" '
                 f'fill-opacity="{R.uniform(opmin, opmax):.2f}"/>')
    return '\n'.join(s)


def seal_spots():
    # irregular darker blotches on back/sides, avoiding the belly
    def ok(x, y):
        bx = (x - 320) / 140; by = (y - 455) / 160
        fx = (x - 320) / 108; fy = (y - 243) / 82
        return bx * bx + by * by > 1.05 and fx * fx + fy * fy > 1.15
    s = []
    while len(s) < 46:
        x = R.uniform(160, 480); y = R.uniform(110, 600)
        if not ok(x, y):
            continue
        r = R.uniform(3.5, 8)
        pts = []
        m = 7
        for i in range(m):
            a = 2 * math.pi * i / m
            rr = r * R.uniform(.6, 1.3)
            pts.append((x + math.cos(a) * rr * 1.3, y + math.sin(a) * rr))
        # smooth closed blob through the points (quadratic midpoints)
        mids = [((pts[i][0]+pts[(i+1)%m][0])/2, (pts[i][1]+pts[(i+1)%m][1])/2) for i in range(m)]
        d = f'M{mids[-1][0]:.1f},{mids[-1][1]:.1f} ' + ' '.join(f'Q{pts[i][0]:.1f},{pts[i][1]:.1f} {mids[i][0]:.1f},{mids[i][1]:.1f}' for i in range(m)) + 'Z'
        col = R.choice([BACK_D, '#34495a', '#4a6175'])
        s.append(f'<path d="{d}" fill="{col}" fill-opacity="{R.uniform(.7,.95):.2f}"/>')
    # light ring-ish speckles
    while len(s) < 54:
        x = R.uniform(160, 480); y = R.uniform(110, 600)
        if not ok(x, y):
            continue
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{R.uniform(1.2,2.4):.1f}" fill="#b9c8d4" fill-opacity="{R.uniform(.3,.55):.2f}"/>')
    return '\n'.join(s)


def belly_ticks():
    s = []
    def ok(x, y):
        bx = (x - 320) / 112; by = (y - 465) / 120
        return bx * bx + by * by < 1
    c = 0
    while c < 26:
        x = R.uniform(210, 430); y = R.uniform(350, 585)
        if not ok(x, y):
            continue
        L = R.uniform(7, 13)
        s.append(f'<path d="M{x:.1f},{y:.1f} q{R.uniform(-1.5,1.5):.1f},{L/2:.1f} {R.uniform(-1,1):.1f},{L:.1f}" '
                 f'stroke="#7f898e" stroke-width="{R.uniform(2,3):.1f}" stroke-opacity="{R.uniform(.55,.85):.2f}" '
                 f'stroke-linecap="round" fill="none"/>')
        c += 1
    return '\n'.join(s)


def whiskers(side):
    s = []
    sx = 1 if side > 0 else -1
    base_x = 320 + sx * 34
    for i, (dy, ang, L) in enumerate([(-5, -12, 50), (2, 0, 56), (9, 12, 48)]):
        x0 = base_x; y0 = 262 + dy
        a = math.radians(ang)
        x1 = x0 + sx * math.cos(a) * L; y1 = y0 + math.sin(a) * L
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2 - 7
        s.append(f'<path d="M{x0:.1f},{y0:.1f} Q{cx:.1f},{cy:.1f} {x1:.1f},{y1:.1f}" stroke="#ffffff" '
                 f'stroke-width="1.8" stroke-opacity=".7" stroke-linecap="round" fill="none"/>')
        s.append(f'<path d="M{x0:.1f},{y0+1:.1f} Q{cx:.1f},{cy+1:.1f} {x1:.1f},{y1+1:.1f}" stroke="#55626c" '
                 f'stroke-width="1.1" stroke-opacity=".45" stroke-linecap="round" fill="none"/>')
    return '\n'.join(s)


def die():
    # pseudo-3D die, tilted, sits on the head
    # front face square in local coords
    S = 62
    top = f'M0,0 L{S},0 L{S+20},-16 L20,-16 Z'
    side = f'M{S},0 L{S+20},-16 L{S+20},{S-16} L{S},{S} Z'
    front = f'M0,0 L{S},0 L{S},{S} L0,{S} Z'
    def pip(x, y, r=6.2, col=NAVY):
        return (f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.95}" fill="{col}" fill-opacity=".9"/>'
                f'<ellipse cx="{x-1.5}" cy="{y-1.8}" rx="{r*.35}" ry="{r*.3}" fill="#fff" fill-opacity=".35"/>')
    pips_front = ''.join(pip(x, y) for x, y in [(15, 15), (47, 15), (31, 31), (15, 47), (47, 47)])
    # top face: 2 pips (skewed)
    pips_top = (f'<ellipse cx="22" cy="-6" rx="5.5" ry="3" fill="{NAVY}" fill-opacity=".8"/>'
                f'<ellipse cx="58" cy="-10" rx="5.5" ry="3" fill="{NAVY}" fill-opacity=".8"/>')
    pips_side = (f'<ellipse cx="{S+10}" cy="{S/2-8}" rx="3.2" ry="5.5" fill="#c4434f" fill-opacity=".85"/>')
    return f'''
  <g transform="translate(284,34) rotate(-12) scale(1.02)">
    <path d="{side}" fill="url(#dieSide)"/>
    <path d="{top}" fill="url(#dieTop)"/>
    <path d="{front}" fill="url(#dieFront)"/>
    <g clip-path="url(#dieClip)">
      {strokes(26, (0, -16, S + 20, S), ['#ffffff', '#f2b9a6', '#f7d7b5', '#e89a8f'], 3, 8, 10, 30, .15, .4)}
    </g>
    {pips_front}{pips_top}{pips_side}
    <path d="{front}" fill="none" stroke="#c9827a" stroke-width="2" stroke-opacity=".5" stroke-linejoin="round"/>
    <path d="{top}" fill="none" stroke="#c9827a" stroke-width="1.6" stroke-opacity=".4" stroke-linejoin="round"/>
    <path d="{side}" fill="none" stroke="#b06e69" stroke-width="1.6" stroke-opacity=".45" stroke-linejoin="round"/>
  </g>
  <clipPath id="dieClip"><path d="{top}"/><path d="{side}"/><path d="{front}"/></clipPath>
'''


def motion_marks():
    # little sparkle/motion arcs around the die (playful "roll")
    return '''
  <g stroke="#f2a35e" stroke-width="4" stroke-linecap="round" fill="none" stroke-opacity=".8">
    <path d="M262,52 q-10,-14 -4,-30"/>
    <path d="M246,70 q-16,-6 -24,-20"/>
  </g>
  <g fill="#f7d36a" fill-opacity=".9">
    <path d="M430,40 l4,10 l10,4 l-10,4 l-4,10 l-4,-10 l-10,-4 l10,-4 z"/>
  </g>
  <circle cx="452" cy="82" r="4" fill="#9fd5cf" fill-opacity=".85"/>
  <circle cx="232" cy="36" r="3.5" fill="#f4a9b6" fill-opacity=".85"/>
'''


svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
<defs>
  <!-- painterly rough edges -->
  <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
    <!-- gentle low-frequency wobble of the whole painting -->
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n1"/>
    <feDisplacementMap in="SourceGraphic" in2="n1" scale="4" xChannelSelector="R" yChannelSelector="G" result="d1"/>
    <!-- dry-brush edge: displace only the alpha mask with fine noise -->
    <feTurbulence type="fractalNoise" baseFrequency="0.3" numOctaves="2" seed="9" result="n2"/>
    <feDisplacementMap in="d1" in2="n2" scale="8" xChannelSelector="R" yChannelSelector="G" result="edge"/>
    <feComposite in="d1" in2="edge" operator="in" result="d2"/>
    <!-- chalky paper tooth -->
    <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="4" seed="21" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.7  0 0 0 0 0.72  0 0 0 0 0.75  0 0 0 -0.9 0.5" result="gA"/>
    <feComposite in="gA" in2="d2" operator="in" result="grain"/>
    <feBlend in="grain" in2="d2" mode="multiply" result="b1"/>
    <feComposite in="b1" in2="b1" operator="over" result="b2"/>
    <feComposite in="b2" in2="d2" operator="in"/>
  </filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="soft12" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="dry" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="13" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="2"/>
  </filter>

  <radialGradient id="backG" cx="0.42" cy="0.28" r="0.85">
    <stop offset="0" stop-color="{BACK_L}"/>
    <stop offset="0.45" stop-color="{BACK}"/>
    <stop offset="1" stop-color="{BACK_D}"/>
  </radialGradient>
  <radialGradient id="bellyG" cx="0.45" cy="0.55" r="0.7">
    <stop offset="0" stop-color="#fffcf4"/>
    <stop offset="0.75" stop-color="#fbf3e2"/>
    <stop offset="1" stop-color="#f1e3c6"/>
  </radialGradient>
  <radialGradient id="faceG" cx="0.5" cy="0.62" r="0.6">
    <stop offset="0" stop-color="#e9eef1"/>
    <stop offset="0.6" stop-color="#c4d0da"/>
    <stop offset="1" stop-color="#a5b6c4" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="flipG" cx="0.4" cy="0.2" r="1">
    <stop offset="0" stop-color="#6e8599"/>
    <stop offset="1" stop-color="#3c5162"/>
  </radialGradient>
  <linearGradient id="dieFront" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff4ea"/><stop offset="1" stop-color="#f8d6c6"/>
  </linearGradient>
  <linearGradient id="dieTop" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#fffaf3"/><stop offset="1" stop-color="#ffffff"/>
  </linearGradient>
  <linearGradient id="dieSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#f3b9a9"/><stop offset="1" stop-color="#e6998f"/>
  </linearGradient>
  <clipPath id="bodyClip"><path d="{BODY}"/></clipPath>
  <clipPath id="bellyClip"><path d="{BELLY_P}"/></clipPath>
  <clipPath id="flipClip"><path d="{FLIP_L}"/><path d="{FLIP_R}"/><path d="{TAIL_L}"/><path d="{TAIL_R}"/></clipPath>
</defs>

<g transform="translate(320,636) scale(1.06,1.0) translate(-320,-636)">
<g filter="url(#rough)">
  <!-- hind (tail) flippers -->
  <path d="{TAIL_L}" fill="url(#flipG)"/>
  <path d="{TAIL_R}" fill="url(#flipG)"/>
  <!-- body -->
  <path d="{BODY}" fill="url(#backG)"/>
  <g clip-path="url(#bodyClip)">
    {contour_strokes(260, 320, 370, 160, 270, [BACK_D, '#4c6377', BACK_L, '#93a8b8', '#6b8296'], 14, .45)}
    {strokes(120, (150, 100, 490, 630), [BACK_L, '#a3b6c4', BACK_D, '#7088a0', '#5f7a8c'], 6, 16, 20, 60, .12, .35, ang=math.pi/2, angj=.5)}
    <!-- warm/cool pastel glazes like the penguin cards -->
    <ellipse cx="200" cy="430" rx="26" ry="80" fill="#8fc7c4" fill-opacity=".22" filter="url(#soft12)"/>
    <ellipse cx="452" cy="470" rx="24" ry="70" fill="#d79bb1" fill-opacity=".2" filter="url(#soft12)"/>
    <ellipse cx="330" cy="130" rx="90" ry="28" fill="#b3c6d4" fill-opacity=".45" filter="url(#soft12)"/>
    <ellipse cx="322" cy="104" rx="46" ry="10" fill="#2c3e4c" fill-opacity=".35" filter="url(#soft2)"/>
    {seal_spots()}
    <!-- shading on the sides -->
    <path d="M150,420 C160,520 170,590 220,620 L130,640 Z" fill="#2c3e4c" fill-opacity=".35" filter="url(#soft12)"/>
    <path d="M490,420 C480,520 470,590 420,620 L510,640 Z" fill="#2c3e4c" fill-opacity=".35" filter="url(#soft12)"/>
  </g>
  <path d="{BODY}" fill="none" stroke="#2c3d4a" stroke-width="7" stroke-opacity=".55" filter="url(#soft2)" clip-path="url(#bodyClip)"/>
  <!-- belly -->
  <path d="{BELLY_P}" fill="url(#bellyG)"/>
  <g clip-path="url(#bellyClip)">
    <!-- warm yellow neck tint -->
    <ellipse cx="320" cy="306" rx="120" ry="34" fill="{BELLY_W}" fill-opacity=".9" filter="url(#soft12)"/>
    <ellipse cx="212" cy="390" rx="26" ry="70" fill="#f4b842" fill-opacity=".9" filter="url(#soft12)"/>
    <ellipse cx="428" cy="390" rx="26" ry="70" fill="#f4b842" fill-opacity=".9" filter="url(#soft12)"/>
    <ellipse cx="320" cy="300" rx="90" ry="22" fill="#f6c050" fill-opacity=".7" filter="url(#soft12)"/>
    <ellipse cx="320" cy="470" rx="85" ry="100" fill="#fffbf1" fill-opacity=".85" filter="url(#soft12)"/>
    <g filter="url(#soft2)">{strokes(40, (190, 320, 450, 610), ['#ffffff', '#fbf3e3', '#f3e4c8'], 8, 16, 50, 110, .2, .4, ang=math.pi/2, angj=.2)}</g>
    <!-- pastel blotches -->
    <ellipse cx="232" cy="520" rx="24" ry="40" fill="#f4b0bd" fill-opacity=".5" filter="url(#soft12)"/>
    <ellipse cx="412" cy="490" rx="20" ry="46" fill="#94d0c9" fill-opacity=".48" filter="url(#soft12)"/>
    <ellipse cx="300" cy="580" rx="60" ry="20" fill="#e9d9bc" fill-opacity=".6" filter="url(#soft12)"/>
    {dots(15, (200, 380, 440, 600), ['#f4a9b6', '#9fd5cf', '#f7d36a', '#c5b5e4'], 2.2, 4, .5, .85, inside=lambda x, y: ((x-320)/115)**2+((y-470)/125)**2 < 1)}
    {belly_ticks()}
    <path d="{BELLY_P}" fill="none" stroke="#e6d4b4" stroke-width="10" stroke-opacity=".5" filter="url(#soft2)"/>
  </g>
  <!-- front flippers -->
  <path d="{FLIP_L}" fill="url(#flipG)"/>
  <path d="{FLIP_R}" fill="url(#flipG)"/>
  <g clip-path="url(#flipClip)">
    {strokes(80, (100, 360, 540, 640), [BACK_L, '#9cb0c0', '#33485a', BACK], 3, 7, 14, 34, .2, .5)}
    {dots(10, (110, 400, 530, 520), [BACK_D, '#2f4253'], 1.8, 3.5, .5, .8)}
    <!-- claws/toe lines -->
    <g stroke="#2e3f4c" stroke-width="2" stroke-opacity=".55" stroke-linecap="round" fill="none">
      <path d="M140,616 q-8,6 -10,14"/><path d="M168,612 q-6,8 -6,18"/><path d="M198,610 q-2,8 0,18"/>
      <path d="M500,616 q8,6 10,14"/><path d="M472,612 q6,8 6,18"/><path d="M442,610 q2,8 0,18"/>
      <path d="M112,500 l-4,6"/><path d="M120,505 l-2,7"/>
      <path d="M528,500 l4,6"/><path d="M520,505 l2,7"/>
    </g>
  </g>

</g>
<g filter="url(#dry)">
  <!-- face: pale mask -->
  <path d="{FACE_P}" fill="url(#faceG)" fill-opacity=".9" filter="url(#soft2)"/>
  <!-- cheeks -->
  <ellipse cx="236" cy="262" rx="27" ry="20" fill="{CHEEK}" fill-opacity=".85" filter="url(#soft2)"/>
  <ellipse cx="404" cy="262" rx="27" ry="20" fill="{CHEEK}" fill-opacity=".85" filter="url(#soft2)"/>
  <!-- eyes -->
  <g>
    <ellipse cx="262" cy="214" rx="17" ry="19" fill="{NAVY}"/>
    <ellipse cx="378" cy="214" rx="17" ry="19" fill="{NAVY}"/>
    <ellipse cx="268" cy="206" rx="6" ry="6.5" fill="#fff"/>
    <ellipse cx="384" cy="206" rx="6" ry="6.5" fill="#fff"/>
    <circle cx="256" cy="223" r="2.6" fill="#fff" fill-opacity=".8"/>
    <circle cx="372" cy="223" r="2.6" fill="#fff" fill-opacity=".8"/>
    <!-- playful brows -->
    <path d="M244,184 q16,-10 32,-3" stroke="{BACK_D}" stroke-width="4" stroke-linecap="round" fill="none" stroke-opacity=".75"/>
    <path d="M364,180 q18,-8 32,4" stroke="{BACK_D}" stroke-width="4" stroke-linecap="round" fill="none" stroke-opacity=".75"/>
  </g>
  <!-- muzzle -->
  <ellipse cx="300" cy="266" rx="30" ry="23" fill="#fbf6ee"/>
  <ellipse cx="340" cy="266" rx="30" ry="23" fill="#fbf6ee"/>
  <ellipse cx="320" cy="262" rx="50" ry="22" fill="#ffffff" fill-opacity=".45" filter="url(#soft2)"/>
  {dots(14, (278, 258, 362, 282), ['#7c8a94'], 1.4, 2, .6, .85, inside=lambda x, y: abs(x-320) > 10)}
  {whiskers(1)}{whiskers(-1)}
  <!-- nose -->
  <path d="M306,244 C306,236 334,236 334,244 C334,252 324,258 320,258 C316,258 306,252 306,244 Z" fill="#3a2f33"/>
  <ellipse cx="315" cy="242" rx="5" ry="2.6" fill="#fff" fill-opacity=".55"/>
  <!-- mouth: little smirk -->
  <path d="M320,258 L320,272 M320,272 q-10,10 -20,3 M320,272 q11,10 22,1" stroke="#3a2f33" stroke-width="2.6" stroke-linecap="round" fill="none"/>
  <path d="M314,280 q6,8 13,0 z" fill="#ef8c98" fill-opacity=".85"/>
</g>

<g filter="url(#rough)">
  {die()}
  {motion_marks()}
</g>
</g>
</svg>
'''
open(out, 'w').write(svg)
print('wrote', out)
