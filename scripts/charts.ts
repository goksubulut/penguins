// Report charts (section 9, phase 10): static SVGs from docs/bench.csv and docs/tuning.csv.
// `npm run charts` → docs/charts/*.svg
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const C = {
  surface: '#ffffff',
  text: '#191919',
  text2: '#666666',
  grid: '#e6e6e6',
  s1: '#257de0', // categorical slot 1 (validated pair with slot 2)
  s2: '#f47230', // categorical slot 2 — low contrast on white, so every mark is labelled
};
const FONT = `font-family="Nunito, system-ui, sans-serif"`;
const tr = (n: number) => n.toLocaleString('tr-TR');
const short = (n: number) =>
  n < 1
    ? '0'
    : n >= 1e6
      ? `${(n / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} M`
      : n >= 1e3
        ? `${(n / 1e3).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} B`
        : tr(n);

function csv(path: string): Record<string, string>[] {
  const [head, ...lines] = readFileSync(path, 'utf8').trim().split('\n');
  const keys = head.split(',');
  return lines.map((l) => Object.fromEntries(l.split(',').map((v, i) => [keys[i], v])));
}

const svg = (w: number, h: number, body: string, title: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}">
<rect width="${w}" height="${h}" fill="${C.surface}"/>
${body}
</svg>
`;

/** Horizontal bar with a 4 px rounded data end (left end square on the baseline). */
const hbar = (x: number, y: number, w: number, h: number, fill: string) => {
  const r = Math.min(4, w / 2, h / 2);
  return `<path d="M${x},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x} Z" fill="${fill}"/>`;
};

/** Log10 axis ticks between two powers of ten. */
function logAxis(x0: number, x1: number, lo: number, hi: number, yTop: number, yBottom: number) {
  const X = (v: number) => x0 + ((Math.log10(v) - lo) / (hi - lo)) * (x1 - x0);
  let out = '';
  for (let p = lo; p <= hi; p++) {
    const x = X(10 ** p);
    out += `<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBottom}" stroke="${C.grid}" stroke-width="1"/>`;
    out += `<text x="${x}" y="${yBottom + 18}" text-anchor="middle" font-size="12" fill="${C.text2}" ${FONT}>${short(10 ** p)}</text>`;
  }
  return { X, out };
}

mkdirSync('docs/charts', { recursive: true });

// ---------------------------------------------------------------- 1. total nodes per variant
const bench = csv('docs/bench.csv');
const depth = bench[0].depth;
const variants = [
  ['minimax', 'Minimax'],
  ['alphabeta', 'Alpha-beta'],
  ['alphabeta+ordering', 'Alpha-beta + move ordering'],
  ['alphabeta+ordering+tt', 'Alpha-beta + ordering + TT'],
] as const;
const totals = variants.map(([k, label]) => ({
  label,
  nodes: bench.filter((r) => r.variant === k).reduce((s, r) => s + Number(r.nodes), 0),
  ms: bench.filter((r) => r.variant === k).reduce((s, r) => s + Number(r.time_ms), 0),
}));
{
  const W = 760;
  const H = 300;
  const x0 = 230;
  const x1 = W - 150;
  const { X, out: axis } = logAxis(x0, x1, 4, 8, 64, 64 + totals.length * 44 - 8);
  let body = `<text x="24" y="30" font-size="18" font-weight="700" fill="${C.text}" ${FONT}>Toplam düğüm sayısı (20 pozisyon, derinlik ${depth})</text>`;
  body += `<text x="24" y="50" font-size="13" fill="${C.text2}" ${FONT}>Logaritmik eksen. Hepsi aynı puanı buluyor; her adım aramayı küçültüyor.</text>`;
  body += axis;
  totals.forEach((t, i) => {
    const y = 70 + i * 44;
    body += `<text x="${x0 - 12}" y="${y + 17}" text-anchor="end" font-size="14" fill="${C.text}" ${FONT}>${t.label}</text>`;
    body += hbar(x0, y, X(t.nodes) - x0, 26, C.s1);
    const pct = (100 * t.nodes) / totals[0].nodes;
    body += `<text x="${X(t.nodes) + 8}" y="${y + 18}" font-size="13" font-weight="700" fill="${C.text}" ${FONT}>${short(t.nodes)} <tspan font-weight="400" fill="${C.text2}">(%${pct.toLocaleString('tr-TR', { maximumFractionDigits: 1 })})</tspan></text>`;
  });
  body += `<line x1="${x0}" y1="64" x2="${x0}" y2="${64 + totals.length * 44 - 8}" stroke="${C.text2}" stroke-width="1"/>`;
  writeFileSync('docs/charts/bench-total.svg', svg(W, H, body, 'Toplam düğüm sayısı'));
}

// ---------------------------------------------------------------- 2. per position: minimax vs best
{
  const positions = [...new Set(bench.map((r) => r.position))];
  const get = (p: string, v: string) =>
    Number(bench.find((r) => r.position === p && r.variant === v)!.nodes);
  const W = 760;
  const rowH = 22;
  const top = 92;
  const H = top + positions.length * rowH + 50;
  const x0 = 120;
  const x1 = W - 40;
  const { X, out: axis } = logAxis(x0, x1, 0, 8, top - 10, top + positions.length * rowH);
  let body = `<text x="24" y="30" font-size="18" font-weight="700" fill="${C.text}" ${FONT}>Pozisyon başına düğüm sayısı (derinlik ${depth})</text>`;
  body += `<text x="24" y="50" font-size="13" fill="${C.text2}" ${FONT}>Logaritmik eksen. Oyun ilerledikçe ağaç küçülür; fark her pozisyonda korunur.</text>`;
  // legend (≥ 2 series → always present)
  body += `<circle cx="30" cy="70" r="5" fill="${C.s1}"/><text x="42" y="74" font-size="13" fill="${C.text}" ${FONT}>Minimax</text>`;
  body += `<circle cx="130" cy="70" r="5" fill="${C.s2}" stroke="${C.surface}" stroke-width="2"/><text x="142" y="74" font-size="13" fill="${C.text}" ${FONT}>Alpha-beta + ordering + TT</text>`;
  body += axis;
  positions.forEach((p, i) => {
    const y = top + i * rowH + rowH / 2;
    const a = get(p, 'minimax');
    const b = get(p, 'alphabeta+ordering+tt');
    body += `<text x="${x0 - 10}" y="${y + 4}" text-anchor="end" font-size="12" fill="${C.text2}" ${FONT}>${p}</text>`;
    body += `<line x1="${X(b)}" y1="${y}" x2="${X(a)}" y2="${y}" stroke="#bdbdbd" stroke-width="2"/>`;
    // minimax drawn larger so equal values still show both marks
    body += `<circle cx="${X(a)}" cy="${y}" r="8" fill="${C.s1}" stroke="${C.surface}" stroke-width="2"/>`;
    body += `<circle cx="${X(b)}" cy="${y}" r="4" fill="${C.s2}" stroke="${C.surface}" stroke-width="1.5"/>`;
  });
  // direct labels on the first row only (selective, not every point)
  const p0 = positions[0];
  body += `<text x="${X(get(p0, 'minimax'))}" y="${top - 16}" text-anchor="middle" font-size="12" fill="${C.text}" ${FONT}>${short(get(p0, 'minimax'))}</text>`;
  body += `<text x="${X(get(p0, 'alphabeta+ordering+tt'))}" y="${top - 16}" text-anchor="middle" font-size="12" fill="${C.text}" ${FONT}>${short(get(p0, 'alphabeta+ordering+tt'))}</text>`;
  writeFileSync('docs/charts/bench-positions.svg', svg(W, H, body, 'Pozisyon başına düğüm sayısı'));
}

// ---------------------------------------------------------------- 3. E4 weight tuning
if (existsSync('docs/tuning.csv')) {
  const rows = csv('docs/tuning.csv');
  const W = 760;
  const H = 300;
  const x0 = 120;
  const x1 = W - 80;
  const X = (v: number) => x0 + v * (x1 - x0);
  let body = `<text x="24" y="30" font-size="18" font-weight="700" fill="${C.text}" ${FONT}>E4 ağırlık ayarı: E1'e karşı kazanma oranı</text>`;
  body += `<text x="24" y="50" font-size="13" fill="${C.text2}" ${FONT}>E4 = w1·(hareket farkı) + w2·(bölge farkı), w1 = 1. Her ayar ${rows[0].games} oyun, ${''}aynı arama.</text>`;
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    body += `<line x1="${X(v)}" y1="64" x2="${X(v)}" y2="${64 + rows.length * 40}" stroke="${v === 0.5 ? '#9e9e9e' : C.grid}" stroke-width="1" ${v === 0.5 ? 'stroke-dasharray="4 4"' : ''}/>`;
    body += `<text x="${X(v)}" y="${64 + rows.length * 40 + 18}" text-anchor="middle" font-size="12" fill="${C.text2}" ${FONT}>%${v * 100}</text>`;
  }
  rows.forEach((r, i) => {
    const y = 70 + i * 40;
    const rate = Number(r.win_rate);
    body += `<text x="${x0 - 12}" y="${y + 16}" text-anchor="end" font-size="14" fill="${C.text}" ${FONT}>w2 = ${Number(r.w2).toLocaleString('tr-TR')}</text>`;
    if (rate > 0) body += hbar(x0, y, X(rate) - x0, 24, C.s1);
    body += `<text x="${X(rate) + 8}" y="${y + 17}" font-size="13" font-weight="700" fill="${C.text}" ${FONT}>${r.wins_vs_E1}/${r.games}</text>`;
  });
  body += `<line x1="${x0}" y1="64" x2="${x0}" y2="${64 + rows.length * 40}" stroke="${C.text2}" stroke-width="1"/>`;
  writeFileSync('docs/charts/tuning.svg', svg(W, H + 10, body, 'E4 ağırlık ayarı'));
}
console.log('wrote docs/charts/*.svg');
