// Builds the SENG 465 presentation: presentation/Penguin_Meltdown.pptx
// Style: inspired by the "Another World" reference — deep plum + pastel iridescent
// gradients, giant high-contrast serif caps with a script word laid over them,
// plum rounded cards, a centre circle with labelled boxes. Sticker spots are
// dashed placeholders (replace them with real stickers in PowerPoint).
const path = require('node:path');
const pptxgen = require('pptxgenjs');
const sharp = require('sharp');
const { applyTheme } = require('./apply_theme.cjs');

const A = (f) => path.join(__dirname, 'assets', f);
const OUT = path.join(__dirname, 'Penguin_Meltdown.pptx');

const THEME = {
  name: 'Penguin Meltdown',
  headFontFace: 'Playfair Display',
  bodyFontFace: 'Nunito',
  colors: {
    dk1: '2A0B3E', // plum ink
    lt1: 'FFFFFF',
    dk2: '4A1B63', // card plum
    lt2: 'F1ECFA',
    accent1: 'F7A8C4', // iridescent pink
    accent2: 'B9F0DF', // mint
    accent3: 'F5C66B', // gold (game accent)
    accent4: '1A0A76', // team blue
    accent5: '670626', // team red
    accent6: 'C9B8E8', // lilac
    hlink: '1A0A76',
    folHlink: '4A1B63',
  },
};
const HEX = THEME.colors;
const SCRIPT = 'Great Vibes';
const W = 13.333;
const H = 7.5;

async function main() {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'Penguin Meltdown';
  pres.subject = 'SENG 465 · Adversarial Search and Games';
  pres.author = 'Göksu Bulut & Zeynep Yağmur Tokmakcı';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  // image sizes, for aspect-correct placement
  const dims = {};
  const size = async (f) => (dims[f] ??= await sharp(A(f)).metadata());
  const img = async (slide, f, o) => {
    const m = await size(f);
    const r = m.width / m.height;
    const w = o.w ?? o.h * r;
    const h = o.h ?? o.w / r;
    slide.addImage({ path: A(f), x: o.x, y: o.y, w, h, altText: o.alt, objectName: o.name ?? o.alt });
    return { w, h };
  };

  // ------------------------------------------------------------ layouts
  const footer = (color) => ({
    text: {
      text: 'PENGUIN MELTDOWN · SENG 465',
      options: { x: 0.6, y: H - 0.5, w: 5, h: 0.3, fontSize: 9, charSpacing: 3, color, bold: true, margin: 0 },
    },
  });
  const slideNumber = (color) => ({ x: W - 1.1, y: H - 0.5, w: 0.5, h: 0.3, fontSize: 9, color, align: 'right' });
  const titlePh = (color) => ({
    placeholder: {
      options: {
        name: 'title',
        type: 'title',
        x: 0.6,
        y: 0.42,
        w: 9.5,
        h: 0.95,
        fontFace: THEME.headFontFace,
        fontSize: 38,
        bold: true,
        color,
        charSpacing: 1,
        margin: 0,
        valign: 'middle',
        align: 'left',
      },
      text: 'TITLE',
    },
  });

  pres.defineSlideMaster({ title: 'Cover', background: { path: A('bg_dark.jpg') } });
  pres.defineSlideMaster({ title: 'Divider', background: { path: A('bg_divider.jpg') }, slideNumber: slideNumber(HEX.lt2) });
  pres.defineSlideMaster({
    title: 'Light content',
    background: { path: A('bg_light.jpg') },
    objects: [footer(HEX.dk2), titlePh(HEX.dk1)],
    slideNumber: slideNumber(HEX.dk2),
  });
  pres.defineSlideMaster({
    title: 'Dark content',
    background: { path: A('bg_dark_content.jpg') },
    objects: [footer(HEX.accent6), titlePh(HEX.lt1)],
    slideNumber: slideNumber(HEX.accent6),
  });

  // ------------------------------------------------------------ helpers
  let stickerNo = 0;
  const sticker = (slide, x, y, s = 0.9, dark = false) =>
    slide.addText('sticker', {
      shape: pres.ShapeType.roundRect,
      x,
      y,
      w: s,
      h: s,
      rectRadius: 0.2,
      fill: { color: dark ? '2A0B3E' : 'FFFFFF', transparency: 70 },
      line: { color: dark ? HEX.accent1 : HEX.dk2, width: 1, dashType: 'dash' },
      fontSize: 9,
      italic: true,
      color: dark ? HEX.accent1 : HEX.dk2,
      align: 'center',
      valign: 'middle',
      objectName: `Sticker placeholder ${++stickerNo}`,
    });
  const script = (slide, text, o) =>
    slide.addText(text, {
      isTextBox: true,
      fontFace: SCRIPT,
      margin: 0,
      valign: 'middle',
      objectName: `Script accent: ${text}`,
      ...o,
    });
  const card = (slide, x, y, w, h, fill = C.text2, name = 'Card') =>
    slide.addShape(pres.ShapeType.roundRect, {
      x,
      y,
      w,
      h,
      rectRadius: 0.18,
      fill: { color: fill },
      line: { type: 'none' },
      shadow: { type: 'outer', color: '2A0B3E', blur: 12, offset: 4, angle: 90, opacity: 0.25 },
      objectName: name,
    });
  const pill = (slide, text, x, y, w, o = {}) =>
    slide.addText(text, {
      shape: pres.ShapeType.roundRect,
      x,
      y,
      w,
      h: 0.36,
      rectRadius: 0.18,
      fill: { color: o.fill ?? C.background1, transparency: o.transparency ?? 0 },
      line: o.line ? { color: o.line, width: 1 } : { type: 'none' },
      fontSize: 11,
      bold: true,
      color: o.color ?? C.text1,
      align: 'center',
      valign: 'middle',
      margin: 0,
      objectName: `Pill: ${text}`,
    });
  const body = (slide, text, o) =>
    slide.addText(text, { isTextBox: true, fontSize: 15, color: C.text1, margin: 0, valign: 'top', ...o });

  // ============================================================ 1. COVER
  pres.addSection({ title: 'Intro' });
  {
    const s = pres.addSlide({ masterName: 'Cover', sectionTitle: 'Intro' });
    pill(s, 'SENG 465 · ADVERSARIAL SEARCH & GAMES', 0.6, 0.45, 4.3, {
      fill: '2A0B3E',
      transparency: 30,
      line: HEX.accent6,
      color: C.background1,
    });
    s.addText('PENGUIN', {
      isTextBox: true,
      x: 0.45,
      y: 1.05,
      w: 12.4,
      h: 2.4,
      fontFace: THEME.headFontFace,
      fontSize: 150,
      bold: true,
      color: C.background1,
      charSpacing: 2,
      margin: 0,
      valign: 'middle',
      objectName: 'Cover title',
    });
    script(s, 'Meltdown', { x: 4.6, y: 2.75, w: 8.2, h: 1.9, fontSize: 130, color: C.accent1, align: 'left' });
    body(s, 'A turn-based strategy game on melting ice,\nplayed against an alpha-beta search.', {
      x: 0.65,
      y: 4.75,
      w: 6,
      h: 0.9,
      fontSize: 18,
      color: C.background2,
      italic: true,
      fontFace: THEME.headFontFace,
    });
    s.addText(
      [
        { text: 'Göksu Bulut', options: { bold: true } },
        { text: '  &  ', options: { color: C.accent1 } },
        { text: 'Zeynep Yağmur Tokmakcı', options: { bold: true } },
      ],
      { isTextBox: true, x: 0.65, y: 5.95, w: 7.4, h: 0.5, fontSize: 22, color: C.background1, margin: 0, objectName: 'Authors' },
    );
    body(s, 'goksubulut.github.io/penguins', { x: 0.65, y: 6.5, w: 5, h: 0.35, fontSize: 13, color: C.accent2, bold: true });
    await img(s, 'penguin_red_smug.png', { x: 8.35, y: 4.15, h: 3.0, alt: 'Red AI penguin with a beanie' });
    await img(s, 'penguin_blue_ready.png', { x: 10.5, y: 3.85, h: 3.3, alt: 'Blue player penguin with a scarf' });
    sticker(s, 11.9, 0.45, 0.9, true);
    sticker(s, 7.25, 5.95, 0.8, true);
    s.addNotes(
      'Hi everyone, we are Göksu Bulut and Zeynep Yağmur Tokmakcı. Our project is Penguin Meltdown: a browser game where you play against an AI whose main algorithm is alpha-beta pruning from the Adversarial Search lectures. We will introduce the game, explain the algorithms and the technologies we used, and finish with a live demo.',
    );
  }

  // ============================================================ 2. WHAT'S THE GAME?
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'Intro' });
    s.addText('WHAT’S', {
      isTextBox: true,
      x: 0.6,
      y: 0.55,
      w: 6,
      h: 1.3,
      fontFace: THEME.headFontFace,
      fontSize: 72,
      bold: true,
      color: C.text1,
      margin: 0,
    });
    script(s, 'the', { x: 0.75, y: 1.65, w: 2, h: 1.4, fontSize: 96, color: C.text2 });
    s.addText('GAME?', {
      isTextBox: true,
      x: 2.25,
      y: 1.75,
      w: 5,
      h: 1.3,
      fontFace: THEME.headFontFace,
      fontSize: 72,
      bold: true,
      color: C.text1,
      margin: 0,
    });
    body(
      s,
      'Two penguins share a 7 × 7 sheet of ice. You are blue, the AI is red. Penguins slide like a chess queen, and every move cracks the tile they leave. The ice melts away until somebody is stuck — and falls into the sea.',
      { x: 0.65, y: 3.35, w: 5.6, h: 1.6, fontSize: 17, lineSpacingMultiple: 1.15 },
    );
    pill(s, 'Browser game', 0.65, 5.15, 1.7, { fill: C.text2, color: C.background1 });
    pill(s, 'Human vs AI', 2.5, 5.15, 1.6, { fill: C.text2, color: C.background1 });
    pill(s, 'Built-in AI explainer', 4.25, 5.15, 2.3, { fill: C.text2, color: C.background1 });
    card(s, 6.85, 0.75, 5.85, 3.55, C.background1, 'Screenshot frame');
    await img(s, 'shot_game.jpg', { x: 7.0, y: 0.9, w: 5.55, alt: 'Game screen with the board and the AI Mind Panel' });
    await img(s, 'penguin_blue_slide.png', { x: 8.1, y: 4.55, w: 3.4, alt: 'Blue penguin sliding on its belly' });
    sticker(s, 12.05, 4.6, 0.8);
    sticker(s, 5.6, 0.55, 0.8);
    s.addNotes(
      'The game in one sentence: two penguins on melting ice. Each turn you slide your penguin in a straight line, any distance, in one of eight directions. The tile you start from breaks. If it is your turn and you cannot move, you lose. It runs in the browser, and on the right of the screen the AI explains what it is thinking.',
    );
  }

  // ============================================================ 3. HOW TO PLAY
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'Intro' });
    s.addText('HOW TO PLAY', { placeholder: 'title' });
    const steps = [
      ['01', 'Slide', 'Move in one of 8 directions, as far as you like. Broken tiles, the edge and the other penguin stop you.', 'howto_1.png'],
      ['02', 'Crack', 'The tile you leave breaks for the rest of the game. The board shrinks every turn.', 'howto_2.png'],
      ['03', 'Trap', 'No legal move on your turn? Your penguin falls into the sea. No draws: a game lasts at most 47 moves.', 'howto_3.png'],
    ];
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * 4.1;
      card(s, x, 1.65, 3.85, 5.0, C.text2, `Step card ${i + 1}`);
      await img(s, steps[i][3], { x: x + 0.25, y: 1.9, w: 3.35, alt: `How to play: ${steps[i][1]}` });
      s.addText(steps[i][0], { isTextBox: true, x: x + 0.3, y: 4.6, w: 0.8, h: 0.5, fontFace: THEME.headFontFace, italic: true, fontSize: 20, color: C.accent1, margin: 0 });
      script(s, steps[i][1], { x: x + 1.05, y: 4.45, w: 2.6, h: 0.8, fontSize: 40, color: C.background1 });
      body(s, steps[i][2], { x: x + 0.3, y: 5.3, w: 3.3, h: 1.2, fontSize: 13.5, color: C.background2 });
    }
    sticker(s, 11.95, 0.45, 0.8);
    s.addNotes(
      'Three rules. One: you slide like a queen until something stops you. Two: the tile you start from cracks, so the board gets smaller every turn. Three: if you have no legal move on your turn, you lose. Because one tile breaks per move, a 7 by 7 game can last at most 47 moves, and there are no draws.',
    );
  }

  // ============================================================ 4. GAME AS A SEARCH PROBLEM
  {
    const s = pres.addSlide({ masterName: 'Dark content', sectionTitle: 'Intro' });
    s.addText('A GAME FOR SEARCH', { placeholder: 'title' });
    body(s, 'Exactly the kind of game the lectures are about:', { x: 0.6, y: 1.45, w: 5.6, h: 0.4, color: C.background2, fontSize: 15 });
    ['Two players', 'Zero-sum', 'Deterministic', 'Perfect information'].forEach((t, i) =>
      pill(s, t, 0.6 + (i % 2) * 2.7, 2.0 + Math.floor(i / 2) * 0.5, 2.5, { fill: C.accent2, color: C.text1 }),
    );
    const stats = [
      ['17', 'legal moves at the start'],
      ['≤ 47', 'moves in a 7 × 7 game'],
      ['±(10 000 − ply)', 'utility: win sooner, lose later'],
    ];
    stats.forEach(([big, small], i) => {
      s.addText(big, { isTextBox: true, x: 0.6, y: 3.3 + i * 1.15, w: 3.6, h: 0.65, fontFace: THEME.headFontFace, fontSize: i === 2 ? 26 : 40, bold: true, color: C.accent1, margin: 0, valign: 'bottom' });
      body(s, small, { x: 0.6, y: 3.97 + i * 1.15, w: 4.6, h: 0.35, color: C.background2, fontSize: 13 });
    });
    card(s, 6.4, 1.45, 6.35, 5.25, '3A1150', 'Slide 4 definition card');
    s.addText('Slide 4, in code', { isTextBox: true, x: 6.75, y: 1.65, w: 5.5, h: 0.45, fontFace: THEME.headFontFace, italic: true, fontSize: 20, color: C.accent2, margin: 0 });
    const rows = [
      ['S0', 'initialState()', 'penguins in opposite corners'],
      ['TO-MOVE(s)', 'toMove(s)', 'blue = MIN, red = MAX (AI)'],
      ['ACTIONS(s)', 'actions(s)', '8 directions × every free tile'],
      ['RESULT(s, a)', 'result(s, a)', 'new state, start tile breaks'],
      ['IS-TERMINAL(s)', 'isTerminal(s)', 'player to move is stuck'],
      ['UTILITY(s, p)', 'utility(s, p)', '+ / − (10 000 − ply)'],
    ];
    rows.forEach(([a, b, c], i) => {
      const y = 2.3 + i * 0.68;
      s.addText(a, { isTextBox: true, x: 6.75, y, w: 1.85, h: 0.5, fontSize: 13, bold: true, color: C.background1, margin: 0, valign: 'middle' });
      s.addText(b, { isTextBox: true, x: 8.6, y, w: 1.75, h: 0.5, fontSize: 12.5, fontFace: 'Courier New', color: C.accent3, margin: 0, valign: 'middle' });
      s.addText(c, { isTextBox: true, x: 10.4, y, w: 2.2, h: 0.5, fontSize: 11.5, color: C.background2, margin: 0, valign: 'middle' });
    });
    s.addNotes(
      'Penguin Meltdown is a two-player, zero-sum, deterministic game with perfect information, so minimax and alpha-beta apply directly — no chance nodes, no hidden information. Our game engine is a one-to-one translation of the formal definition on slide 4: initial state, to-move, actions, result, is-terminal and utility, even with the same function names. Utility is ten thousand minus the move number, so the AI prefers faster wins and slower losses.',
    );
  }

  // ============================================================ 5. THREE OPPONENTS
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'Intro' });
    s.addText('THREE OPPONENTS', { placeholder: 'title' });
    const lv = [
      ['Chick', 'Yavru', 'card_level_yavru.png', 'Minimax', 'depth 2 · mobility eval · undo allowed · random among equal moves'],
      ['Penguin', 'Penguen', 'card_level_penguen.png', 'Alpha-beta', 'depth 4 · mobility eval'],
      ['Emperor', 'İmparator', 'card_level_imparator.png', 'Alpha-beta +', 'iterative deepening (1.5 s) · move ordering · transposition table · weighted eval'],
    ];
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * 4.1;
      card(s, x, 1.65, 3.85, 5.05, C.text2, `Opponent card ${lv[i][0]}`);
      await img(s, lv[i][2], { x: x + 0.85, y: 1.85, h: 2.45, alt: `${lv[i][0]} opponent art` });
      script(s, lv[i][0], { x: x + 0.3, y: 4.35, w: 2.4, h: 0.85, fontSize: 44, color: C.background1 });
      body(s, lv[i][1], { x: x + 2.5, y: 4.62, w: 1.15, h: 0.35, fontSize: 11, italic: true, color: C.accent6, align: 'right' });
      pill(s, lv[i][3], x + 0.3, 5.3, 1.75, { fill: C.accent1, color: C.text1 });
      body(s, lv[i][4], { x: x + 0.3, y: 5.8, w: 3.3, h: 0.8, fontSize: 12.5, color: C.background2 });
    }
    sticker(s, 11.95, 0.45, 0.8);
    s.addNotes(
      'There are three difficulty levels, each a step through the lecture material. The Chick uses plain depth-2 minimax. The Penguin uses alpha-beta at depth 4. The Emperor adds everything on top: iterative deepening with a 1.5 second limit, move ordering, a transposition table and a weighted evaluation function.',
    );
  }

  // ============================================================ 6. DIVIDER: UNDER THE HOOD
  pres.addSection({ title: 'The AI' });
  {
    const s = pres.addSlide({ masterName: 'Divider', sectionTitle: 'The AI' });
    script(s, 'Under the', { x: 0.75, y: 1.7, w: 7, h: 1.6, fontSize: 100, color: C.accent1 });
    s.addText('HOOD', { isTextBox: true, x: 0.6, y: 2.95, w: 7.5, h: 2.1, fontFace: THEME.headFontFace, fontSize: 150, bold: true, color: C.background1, margin: 0 });
    body(s, 'Minimax, alpha-beta and the tricks that make it fast', { x: 0.7, y: 5.15, w: 7, h: 0.5, fontSize: 18, italic: true, fontFace: THEME.headFontFace, color: C.background2 });
    await img(s, 'penguin_red_think.png', { x: 9.1, y: 1.3, h: 4.9, alt: 'Red penguin thinking' });
    sticker(s, 8.2, 1.0, 0.9, true);
    sticker(s, 12.1, 5.7, 0.8, true);
    s.addNotes('Now let us look at how the AI actually decides.');
  }

  // ============================================================ 7. MINIMAX -> ALPHA-BETA
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'The AI' });
    s.addText('MINIMAX → ALPHA-BETA', { placeholder: 'title' });
    const pts = [
      ['Minimax', 'The AI (red) is MAX, the player (blue) is MIN. Search to a depth limit; score cut-off leaves with an evaluation function.'],
      ['α and β', 'α = the best MAX can already guarantee ("at least"). β = the best MIN can guarantee ("at most").'],
      ['Pruning', 'At a MAX node stop when v ≥ β, at a MIN node when v ≤ α. The remaining children are never generated.'],
      ['Same answer', 'Alpha-beta always returns the minimax value — our tests check it on 20 positions.'],
    ];
    pts.forEach(([h, t], i) => {
      const y = 1.6 + i * 1.25;
      s.addText(String(i + 1).padStart(2, '0'), { isTextBox: true, x: 0.6, y, w: 0.7, h: 0.5, fontFace: THEME.headFontFace, italic: true, fontSize: 22, color: C.accent5, margin: 0 });
      s.addText(h, { isTextBox: true, x: 1.35, y, w: 3.9, h: 0.45, fontFace: THEME.headFontFace, fontSize: 20, bold: true, color: C.text1, margin: 0 });
      body(s, t, { x: 1.35, y: y + 0.45, w: 4.3, h: 0.75, fontSize: 13.5 });
    });
    card(s, 6.1, 1.5, 6.65, 4.15, C.background1, 'Training screenshot frame');
    await img(s, 'shot_training.jpg', { x: 6.25, y: 1.65, w: 6.35, alt: 'Training Mode at the moment alpha-beta prunes node C' });
    body(s, 'Training Mode, step 21: node C can be at most −∞, MAX already has −1 → its last two replies are pruned ✂', {
      x: 6.15,
      y: 5.8,
      w: 6.6,
      h: 0.6,
      fontSize: 12,
      italic: true,
      color: C.text2,
    });
    s.addNotes(
      'Minimax: red is MAX, blue is MIN, and we search to a depth limit, scoring the leaves with an evaluation function. Alpha-beta keeps two bounds, exactly as on slide 13: alpha is what MAX can already guarantee, beta is what MIN can guarantee. When a node cannot change the decision any more, we stop looking at its remaining children. The screenshot is our Training Mode reproducing the example from slide 11: the second option is cut off after its first reply.',
    );
  }

  // ============================================================ 8. SEARCH UPGRADES (centre circle)
  {
    const s = pres.addSlide({ masterName: 'Dark content', sectionTitle: 'The AI' });
    s.addText('THE EMPEROR’S TOOLKIT', { placeholder: 'title' });
    const cx = W / 2;
    const cy = 4.2;
    const R = 1.75;
    s.addShape(pres.ShapeType.ellipse, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, fill: { color: C.background2, transparency: 10 }, line: { color: HEX.accent1, width: 2 }, objectName: 'Centre circle' });
    await img(s, 'card_level_imparator.png', { x: cx - 1.05, y: cy - 1.45, h: 2.75, alt: 'Emperor penguin' });
    const boxes = [
      ['Move ordering', 'slides 14–15', 'try the move that leaves the opponent fewest options first'],
      ['Transposition table', 'slide 16', 'Zobrist hash → remember positions reached by different move orders'],
      ['Iterative deepening', 'slide 22', 'depth 1, 2, 3 … play the last finished depth'],
      ['Time limit', 'slide 22', '1.5 s per move, checked every 1 024 nodes'],
      ['Weighted evaluation', 'slide 19', 'w1 · mobility + w2 · territory'],
      ['BFS territory', 'search lectures', 'which tiles each penguin reaches first'],
    ];
    const pos = [
      [0.6, 1.6], [0.6, 3.35], [0.6, 5.1],
      [W - 4.2, 1.6], [W - 4.2, 3.35], [W - 4.2, 5.1],
    ];
    boxes.forEach(([h, ref, t], i) => {
      const [x, y] = pos[i];
      s.addShape(pres.ShapeType.roundRect, { x, y, w: 3.6, h: 1.45, rectRadius: 0.12, fill: { color: '2A0B3E', transparency: 35 }, line: { color: HEX.accent6, width: 1 }, objectName: `Toolkit box ${h}` });
      s.addText(h, { isTextBox: true, x: x + 0.2, y: y + 0.12, w: 2.35, h: 0.4, fontSize: 15, bold: true, color: C.background1, margin: 0 });
      s.addText(ref, { isTextBox: true, x: x + 2.4, y: y + 0.14, w: 1.05, h: 0.35, fontSize: 9.5, color: C.accent2, align: 'right', margin: 0 });
      body(s, t, { x: x + 0.2, y: y + 0.55, w: 3.25, h: 0.8, fontSize: 12, color: C.background2 });
      const lx = i < 3 ? x + 3.6 : x;
      s.addShape(pres.ShapeType.line, {
        x: Math.min(lx, i < 3 ? cx - R * 0.95 : cx + R * 0.95),
        y: Math.min(y + 0.72, cy),
        w: Math.abs((i < 3 ? cx - R * 0.95 : cx + R * 0.95) - lx),
        h: Math.abs(y + 0.72 - cy) * 0.35,
        line: { color: HEX.accent6, width: 1, dashType: 'dash' },
        flipV: y + 0.72 > cy,
        flipH: i >= 3,
        objectName: `Connector ${i + 1}`,
      });
    });
    s.addNotes(
      'The Emperor stacks the remaining techniques from the slides on top of alpha-beta. Move ordering tries the most promising move first, which makes pruning much more effective. The transposition table remembers positions; in our game a transposition needs a penguin to visit the same tiles in a different order, so it starts to matter at six plies. Iterative deepening searches depth 1, 2, 3 and so on until the 1.5 second limit, and always plays the last finished depth. The evaluation is a weighted linear function of mobility and territory, where territory comes from a breadth-first search from each penguin.',
    );
  }

  // ============================================================ 9. EVALUATION
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'The AI' });
    s.addText('JUDGING A POSITION', { placeholder: 'title' });
    const evals = [
      ['E1', 'my − opp', 'mobility difference (Chick, Penguin)'],
      ['E2', '2·my − opp', 'cautious variant'],
      ['E3', 'my − 2·opp', 'aggressive variant'],
      ['E4', 'w1·(my − opp) + w2·(territory)', 'weighted linear function (Emperor)'],
    ];
    evals.forEach(([n, f, d], i) => {
      const y = 1.65 + i * 1.08;
      s.addShape(pres.ShapeType.roundRect, { x: 0.6, y, w: 5.6, h: 0.9, rectRadius: 0.12, fill: { color: i === 3 ? C.text2 : C.background1 }, line: { type: 'none' }, objectName: `Eval row ${n}` });
      s.addText(n, { isTextBox: true, x: 0.8, y: y + 0.1, w: 0.7, h: 0.7, fontFace: THEME.headFontFace, fontSize: 24, bold: true, color: i === 3 ? C.accent1 : C.accent5, margin: 0, valign: 'middle' });
      s.addText(f, { isTextBox: true, x: 1.55, y: y + 0.08, w: 4.5, h: 0.4, fontFace: 'Courier New', fontSize: 13, bold: true, color: i === 3 ? C.background1 : C.text1, margin: 0 });
      body(s, d, { x: 1.55, y: y + 0.5, w: 4.5, h: 0.35, fontSize: 12, color: i === 3 ? C.background2 : C.text2 });
    });
    body(s, 'my / opp = number of tiles the red / blue penguin can slide to.', { x: 0.6, y: 6.05, w: 5.6, h: 0.4, fontSize: 12, italic: true, color: C.text2 });
    s.addChart(
      pres.ChartType.bar,
      [{ name: 'Win rate vs E1', labels: ['w2 = 0', 'w2 = 0.25', 'w2 = 0.5', 'w2 = 1', 'w2 = 2'], values: [38, 56, 63, 56, 63] }],
      {
        x: 6.6,
        y: 1.55,
        w: 6.1,
        h: 4.4,
        barDir: 'col',
        chartColors: [HEX.dk2],
        showValue: true,
        dataLabelPosition: 'outEnd',
        dataLabelFormatCode: '0"%"',
        dataLabelColor: HEX.dk1,
        dataLabelFontSize: 12,
        dataLabelFontFace: '+mn-lt',
        valAxisMinVal: 0,
        valAxisMaxVal: 100,
        valAxisMajorUnit: 25,
        valAxisLabelFormatCode: '0"%"',
        valAxisLabelColor: HEX.dk2,
        catAxisLabelColor: HEX.dk1,
        valAxisLabelFontFace: '+mn-lt',
        catAxisLabelFontFace: '+mn-lt',
        catAxisLabelFontSize: 11,
        valAxisLabelFontSize: 10,
        valGridLine: { color: 'CFC4E6', size: 0.5 },
        catGridLine: { style: 'none' },
        showLegend: false,
        showTitle: true,
        title: 'Tuning w2 by self-play: Emperor (E4) vs the same search with E1, 16 games each',
        titleFontFace: '+mn-lt',
        titleFontSize: 12,
        titleColor: HEX.dk1,
        objectName: 'Chart: E4 weight tuning',
      },
    );
    body(s, 'Territory helps a little but consistently; 0.5 and 2 are indistinguishable with 16 games, so we kept w1 = 1, w2 = 0.5.', {
      x: 6.65,
      y: 6.05,
      w: 6.05,
      h: 0.6,
      fontSize: 12,
      italic: true,
      color: C.text2,
    });
    s.addNotes(
      'At the depth limit we need an evaluation function. The simplest one, E1, is the mobility difference: how many tiles red can reach minus how many blue can reach. E4 is the weighted linear function from slide 19: mobility plus a territory term from BFS. We tuned the territory weight by self-play against the same search using only mobility. With weight zero it is basically a mirror match; adding territory raises the win rate to around 56 to 63 percent. With 16 games per setting we cannot separate 0.5 from 2, so we kept 0.5.',
    );
  }

  // ============================================================ 10. RESULTS
  {
    const s = pres.addSlide({ masterName: 'Dark content', sectionTitle: 'The AI' });
    s.addText('DOES IT PAY OFF?', { placeholder: 'title' });
    s.addChart(
      pres.ChartType.bar,
      [
        {
          name: 'Nodes searched',
          labels: ['Minimax', 'Alpha-beta', '+ move ordering', '+ ordering + TT'],
          values: [38946497, 815686, 141479, 140748],
        },
      ],
      {
        x: 0.5,
        y: 1.5,
        w: 7.6,
        h: 4.9,
        barDir: 'bar',
        catAxisOrientation: 'maxMin',
        valAxisLogScaleBase: 10,
        valAxisMinVal: 10000,
        valAxisMaxVal: 100000000,
        chartColors: [HEX.accent1],
        showValue: true,
        dataLabelPosition: 'outEnd',
        dataLabelFormatCode: '#,##0',
        dataLabelColor: HEX.lt1,
        dataLabelFontSize: 12,
        dataLabelFontFace: '+mn-lt',
        valAxisLabelFormatCode: '#,##0',
        valAxisLabelColor: HEX.accent6,
        catAxisLabelColor: HEX.lt1,
        valAxisLabelFontFace: '+mn-lt',
        catAxisLabelFontFace: '+mn-lt',
        catAxisLabelFontSize: 13,
        valAxisLabelFontSize: 10,
        valGridLine: { color: '5B2E78', size: 0.5 },
        catGridLine: { style: 'none' },
        showLegend: false,
        showTitle: true,
        title: 'Nodes searched · 20 fixed positions · depth 6 · log scale',
        titleFontFace: '+mn-lt',
        titleFontSize: 13,
        titleColor: HEX.lt1,
        objectName: 'Chart: benchmark nodes',
      },
    );
    const stats = [
      ['−99.6%', 'nodes vs minimax,\nsame value on every position'],
      ['12.8 → 5.0', 'effective branching factor\n(perfect ordering: √12.8 ≈ 3.6)'],
      ['20 / 20', 'Emperor beats Penguin,\nnever more than 28 ms over 1.5 s'],
    ];
    stats.forEach(([big, small], i) => {
      const y = 1.6 + i * 1.65;
      s.addText(big, { isTextBox: true, x: 8.6, y, w: 4.2, h: 0.75, fontFace: THEME.headFontFace, fontSize: 40, bold: true, color: C.accent2, margin: 0, valign: 'bottom' });
      body(s, small, { x: 8.6, y: y + 0.8, w: 4.2, h: 0.7, fontSize: 13, color: C.background2 });
    });
    s.addNotes(
      'Does it pay off? We ran all four variants on 20 fixed positions at depth 6. All of them find exactly the same value, but minimax needs almost 39 million nodes, alpha-beta 816 thousand, and with move ordering only 141 thousand — 99.6 percent less work. The effective branching factor drops from 12.8 to 5.0; perfect ordering would give the square root, about 3.6, which is the O(b to the m over 2) result from slide 15. The table adds little at depth 6 because transpositions only start at six plies. And in 20 games the Emperor beat the Penguin every time, always within the time limit.',
    );
  }

  // ============================================================ 11. MAKING THE AI VISIBLE
  pres.addSection({ title: 'The Experience' });
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'The Experience' });
    s.addText('WATCH IT THINK', { placeholder: 'title' });
    body(s, '“Everything on screen is something the AI really computed.” The search only writes a trace; every view reads it.', {
      x: 0.6,
      y: 1.38,
      w: 12.1,
      h: 0.45,
      fontSize: 14,
      italic: true,
      color: C.text2,
      fontFace: THEME.headFontFace,
    });
    const tiles = [
      ['shot_panel.jpg', 'Mind Panel', 'nodes, pruned branches, depth, score, minimax comparison, search tree'],
      ['shot_ghosts.jpg', 'Ghost penguins', 'replays real lines from the search before the AI moves'],
      ['shot_arrows.jpg', 'Chosen line', 'AI move (solid) and the reply it expects (dashed)'],
      ['shot_territory.jpg', 'Territory map', 'BFS: which penguin reaches each tile first'],
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + i * 3.08;
      card(s, x, 2.0, 2.88, 4.75, C.background1, `Feature card ${tiles[i][1]}`);
      const m = await size(tiles[i][0]);
      const h = 2.8;
      const w = Math.min(2.6, (h * m.width) / m.height);
      await img(s, tiles[i][0], { x: x + (2.88 - w) / 2, y: 2.15, w, alt: tiles[i][1] });
      script(s, tiles[i][1], { x: x + 0.2, y: 5.0, w: 2.6, h: 0.65, fontSize: 30, color: C.text2 });
      body(s, tiles[i][2], { x: x + 0.2, y: 5.65, w: 2.5, h: 0.95, fontSize: 12 });
    }
    sticker(s, 11.95, 0.45, 0.8);
    s.addNotes(
      'A big part of the project is making the AI visible. The search algorithms never draw anything; they only record a trace of events — enter, leaf, update, prune, exit. The Mind Panel shows the counters, the score and the top of the search tree. Ghost penguins replay real lines from the search before the AI moves, flashing red when they enter a pruned branch, and finish with arrows for the chosen move and the expected reply. The territory map shows the breadth-first search used in the evaluation.',
    );
  }

  // ============================================================ 12. TRAINING MODE
  {
    const s = pres.addSlide({ masterName: 'Dark content', sectionTitle: 'The Experience' });
    s.addText('TRAINING MODE', { placeholder: 'title' });
    card(s, 0.6, 1.5, 8.1, 4.75, C.background1, 'Training screenshot frame');
    await img(s, 'shot_training.jpg', { x: 0.75, y: 1.65, w: 7.8, alt: 'Training Mode with the full alpha-beta tree' });
    const pts = [
      ['Step through alpha-beta', 'event by event on a 4 × 4 board, forwards and back'],
      ['Explained in plain words', 'one sentence per step: α, β and why a branch is cut'],
      ['Slide 11, reproduced', 'a preset position where node C is pruned after its first reply'],
      ['Minimax vs alpha-beta', 'same position, node counts side by side; move ordering switch'],
    ];
    pts.forEach(([h, t], i) => {
      const y = 1.55 + i * 1.18;
      s.addShape(pres.ShapeType.ellipse, { x: 9.1, y: y + 0.08, w: 0.32, h: 0.32, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: `Bullet ${i + 1}` });
      s.addText(h, { isTextBox: true, x: 9.6, y, w: 3.2, h: 0.45, fontSize: 15, bold: true, color: C.background1, margin: 0 });
      body(s, t, { x: 9.6, y: y + 0.45, w: 3.2, h: 0.65, fontSize: 12.5, color: C.background2 });
    });
    body(s, 'Unvisited nodes are faint, the active node is gold, pruned children are dashed boxes, the final best path turns green.', {
      x: 0.6,
      y: 6.35,
      w: 8.1,
      h: 0.4,
      fontSize: 11.5,
      italic: true,
      color: C.accent6,
    });
    s.addNotes(
      'Training Mode is our teaching tool. On a 4 by 4 board you can step through alpha-beta one trace event at a time, forwards and backwards, and every step is explained in one sentence. One preset reproduces the example from slide 11, and another shows why move ordering matters: without ordering nothing is pruned, with ordering pruning appears. You can also switch to minimax and compare the node counts.',
    );
  }

  // ============================================================ 13. TECH STACK
  pres.addSection({ title: 'Build' });
  {
    const s = pres.addSlide({ masterName: 'Light content', sectionTitle: 'Build' });
    s.addText('HOW WE BUILT IT', { placeholder: 'title' });
    const flow = [
      ['Engine', 'pure TypeScript\nslide-4 functions'],
      ['Search', 'minimax · alpha-beta\nin a Web Worker'],
      ['Trace', 'enter · leaf · update\nprune · exit'],
      ['Interface', 'React + SVG\nboard, panel, tree, ghosts'],
    ];
    flow.forEach(([h, t], i) => {
      const x = 0.6 + i * 3.15;
      s.addShape(pres.ShapeType.roundRect, { x, y: 1.6, w: 2.7, h: 1.55, rectRadius: 0.14, fill: { color: i === 2 ? C.accent1 : C.text2 }, line: { type: 'none' }, objectName: `Architecture ${h}` });
      script(s, h, { x: x + 0.2, y: 1.65, w: 2.3, h: 0.7, fontSize: 32, color: i === 2 ? C.text1 : C.background1, align: 'center' });
      s.addText(t, { isTextBox: true, x: x + 0.15, y: 2.35, w: 2.4, h: 0.7, fontSize: 12, color: i === 2 ? C.text1 : C.background2, align: 'center', margin: 0 });
      if (i < 3) s.addText('→', { isTextBox: true, x: x + 2.72, y: 2.05, w: 0.4, h: 0.6, fontSize: 24, bold: true, color: C.text2, align: 'center', margin: 0 });
    });
    const tech = [
      ['TypeScript', 'type-safe engine and AI'],
      ['React + Vite', 'screens and fast builds'],
      ['Web Worker', 'AI thinks, UI stays smooth'],
      ['Zustand', 'one small game store'],
      ['Framer Motion', 'slides, cracks, splashes'],
      ['Vitest', '54 automated tests'],
      ['Playwright', 'scripted browser checks'],
      ['GitHub Actions', 'test, build, deploy to Pages'],
      ['Python art pipeline', 'cleans + compresses designs: 90 MB → 2 MB'],
    ];
    tech.forEach(([h, t], i) => {
      const x = 0.6 + (i % 3) * 4.1;
      const y = 3.6 + Math.floor(i / 3) * 0.98;
      s.addShape(pres.ShapeType.roundRect, { x, y, w: 3.85, h: 0.8, rectRadius: 0.12, fill: { color: C.background1 }, line: { type: 'none' }, objectName: `Tech ${h}` });
      s.addText(h, { isTextBox: true, x: x + 0.2, y: y + 0.07, w: 3.5, h: 0.35, fontSize: 14, bold: true, color: C.text1, margin: 0 });
      body(s, t, { x: x + 0.2, y: y + 0.42, w: 3.5, h: 0.32, fontSize: 11.5, color: C.text2 });
    });
    s.addNotes(
      'The architecture has four layers. The engine is pure TypeScript that mirrors slide 4. The AI runs in a Web Worker, so the interface never freezes while it thinks. The AI only emits a trace, and the React and SVG interface reads that trace for every visualisation. Around it: Vite for builds, Zustand for state, Framer Motion for animation, 54 Vitest tests, Playwright for browser checks, and GitHub Actions that test, build and deploy to GitHub Pages on every merge. The illustrations are our own; a Python pipeline cleans and compresses them from about 90 megabytes to 2.',
    );
  }

  // ============================================================ 14. TESTED
  {
    const s = pres.addSlide({ masterName: 'Dark content', sectionTitle: 'Build' });
    s.addText('TESTED, NOT GUESSED', { placeholder: 'title' });
    s.addText('54', { isTextBox: true, x: 0.6, y: 1.45, w: 3.6, h: 1.9, fontFace: THEME.headFontFace, fontSize: 130, bold: true, color: C.accent1, margin: 0 });
    body(s, 'automated tests run on every pull request', { x: 0.65, y: 3.4, w: 3.6, h: 0.7, fontSize: 15, color: C.background2 });
    const groups = [
      ['Engine', '17 opening moves · blocking · immutability · hashing · 1 000 random games end in ≤ 47 moves'],
      ['Correctness', 'minimax = alpha-beta = + ordering = + TT on 20 positions; alpha-beta never searches more'],
      ['Honest visuals', 'trace enter count = node counter; green path = played move; every ghost line exists in the tree'],
      ['Teaching', 'slide-11 pruning happens at node C; stepping back = recomputing; minimax ≥ alpha-beta everywhere'],
    ];
    groups.forEach(([h, t], i) => {
      const y = 1.55 + i * 1.22;
      s.addShape(pres.ShapeType.roundRect, { x: 4.9, y, w: 7.85, h: 1.05, rectRadius: 0.12, fill: { color: '2A0B3E', transparency: 35 }, line: { color: HEX.accent6, width: 1 }, objectName: `Test group ${h}` });
      script(s, h, { x: 5.1, y: y + 0.12, w: 2.4, h: 0.8, fontSize: 30, color: C.accent2 });
      body(s, t, { x: 7.55, y: y + 0.17, w: 5.0, h: 0.75, fontSize: 12.5, color: C.background1, valign: 'middle' });
    });
    await img(s, 'penguin_blue_win.png', { x: 1.0, y: 4.35, h: 2.5, alt: 'Blue penguin celebrating' });
    s.addNotes(
      'We test what matters for an algorithms course. The engine tests check the rules and play a thousand random games. The AI tests check that minimax, alpha-beta, ordering and the transposition table all return the same value. We also test that the visuals are honest: the number of nodes in the trace equals the counter, the green path is the move that was played, and every ghost line really exists in the search tree.',
    );
  }

  // ============================================================ 15. LIVE DEMO
  pres.addSection({ title: 'Demo' });
  {
    const s = pres.addSlide({ masterName: 'Divider', sectionTitle: 'Demo' });
    script(s, 'Live', { x: 0.75, y: 1.0, w: 4, h: 1.5, fontSize: 100, color: C.accent1 });
    s.addText('DEMO', { isTextBox: true, x: 0.6, y: 2.15, w: 7, h: 2.0, fontFace: THEME.headFontFace, fontSize: 140, bold: true, color: C.background1, margin: 0 });
    const steps = [
      'Menu: pick an opponent',
      'Play the Penguin — watch the ghost penguins',
      'Mind Panel: tree, hover preview, minimax comparison',
      'Territory map',
      'Training Mode: slide 11, step by step',
    ];
    steps.forEach((t, i) => {
      const y = 4.35 + i * 0.47;
      s.addText(String(i + 1), { isTextBox: true, x: 0.7, y, w: 0.4, h: 0.4, fontFace: THEME.headFontFace, italic: true, fontSize: 18, color: C.accent1, margin: 0, valign: 'middle' });
      body(s, t, { x: 1.15, y: y + 0.04, w: 6.5, h: 0.38, fontSize: 15, color: C.background1, valign: 'middle' });
    });
    s.addShape(pres.ShapeType.roundRect, { x: 9.15, y: 1.35, w: 3.4, h: 4.25, rectRadius: 0.2, fill: { color: C.background1 }, line: { type: 'none' }, objectName: 'QR card' });
    await img(s, 'qr.png', { x: 9.45, y: 1.6, w: 2.8, alt: 'QR code to goksubulut.github.io/penguins' });
    s.addText('Play along', { isTextBox: true, x: 9.15, y: 4.5, w: 3.4, h: 0.45, fontFace: SCRIPT, fontSize: 30, color: C.text2, align: 'center', margin: 0 });
    s.addText('goksubulut.github.io/penguins', { isTextBox: true, x: 9.15, y: 4.98, w: 3.4, h: 0.35, fontSize: 12, bold: true, color: C.text1, align: 'center', margin: 0 });
    sticker(s, 8.3, 5.9, 0.9, true);
    s.addNotes(
      'Demo plan: one, the menu and the three opponents. Two, a game against the Penguin with ghost penguins on, so you can see the search replayed before each AI move. Three, the Mind Panel: the tree, hovering a node to preview it on the board, and the minimax comparison button. Four, the territory map. Five, Training Mode on the slide 11 position, stepping until the pruning. Everyone can play along with the QR code.',
    );
  }

  // ============================================================ 16. THANK YOU
  {
    const s = pres.addSlide({ masterName: 'Cover', sectionTitle: 'Demo' });
    s.addText('THANK', { isTextBox: true, x: 0.5, y: 1.0, w: 8, h: 2.2, fontFace: THEME.headFontFace, fontSize: 140, bold: true, color: C.background1, margin: 0 });
    script(s, 'you', { x: 4.2, y: 2.55, w: 4.5, h: 1.8, fontSize: 130, color: C.accent1 });
    body(s, 'Questions?', { x: 0.65, y: 4.55, w: 5, h: 0.6, fontSize: 26, italic: true, fontFace: THEME.headFontFace, color: C.background2 });
    s.addText(
      [
        { text: 'Göksu Bulut', options: { bold: true } },
        { text: '  &  ', options: { color: C.accent1 } },
        { text: 'Zeynep Yağmur Tokmakcı', options: { bold: true } },
      ],
      { isTextBox: true, x: 0.65, y: 5.55, w: 7.4, h: 0.5, fontSize: 20, color: C.background1, margin: 0, objectName: 'Authors' },
    );
    body(s, 'Play: goksubulut.github.io/penguins  ·  Code: github.com/goksubulut/penguins', { x: 0.65, y: 6.1, w: 8, h: 0.4, fontSize: 13, color: C.accent2, bold: true });
    await img(s, 'penguin_blue_win.png', { x: 8.4, y: 2.6, h: 3.9, alt: 'Blue penguin celebrating' });
    await img(s, 'penguin_red_win.png', { x: 10.6, y: 2.9, h: 3.6, alt: 'Red penguin celebrating' });
    sticker(s, 11.9, 0.5, 0.9, true);
    s.addNotes('Thank you for listening — we are happy to take questions.');
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
