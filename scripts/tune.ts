// Section 7.4: tune the E4 weights (w1 = 1, w2 = territory weight) by self-play.
// Each candidate plays iterative deepening + ordering + TT against the same search with
// E1 (mobility only). Games start from 2 seeded random plies so they are not identical.
// `npm run tune [games] [timeMs]` → docs/tuning.csv
import { writeFileSync } from 'node:fs';
import {
  emptyStats,
  evaluate,
  iterativeDeepening,
  TranspositionTable,
  type Evaluator,
} from '../src/ai';
import {
  actions,
  initialState,
  isTerminal,
  makeState,
  mulberry32,
  result,
  type GameState,
} from '../src/engine';

const games = Number(process.argv[2] ?? 12);
const timeMs = Number(process.argv[3] ?? 250);
const W2 = [0, 0.25, 0.5, 1, 2];

function swapColors(s: GameState): GameState {
  const broken = [...s.broken].flatMap((b, i) =>
    b ? [{ r: Math.floor(i / s.size), c: i % s.size }] : [],
  );
  return makeState(
    s.size,
    s.pos.red,
    s.pos.blue,
    s.toMove === 'blue' ? 'red' : 'blue',
    broken,
    s.ply,
  );
}

function play(evA: Evaluator, evB: Evaluator, aIsBlue: boolean, seed: number): boolean {
  const ttA = new TranspositionTable();
  const ttB = new TranspositionTable();
  const rnd = mulberry32(seed);
  let s = initialState(7, 'blue');
  for (let i = 0; i < 2; i++) {
    const as = actions(s);
    s = result(s, as[rnd() % as.length]);
  }
  while (!isTerminal(s)) {
    const isA = (s.toMove === 'blue') === aIsBlue;
    const view = s.toMove === 'red' ? s : swapColors(s);
    const r = iterativeDeepening(view, {
      timeMs,
      evaluator: isA ? evA : evB,
      ordering: true,
      tt: isA ? ttA : ttB,
      stats: emptyStats(),
      traceMode: 'off',
    });
    s = result(s, r.move!);
  }
  const blueWon = s.toMove === 'red';
  return blueWon === aIsBlue;
}

const rows = ['w1,w2,games,wins_vs_E1,win_rate'];
const E1 = evaluate('E1');
for (const w2 of W2) {
  const ev = evaluate('E4', { w1: 1, w2 });
  let wins = 0;
  for (let g = 0; g < games; g++) if (play(ev, E1, g % 2 === 0, 1000 + Math.floor(g / 2))) wins++;
  rows.push(`1,${w2},${games},${wins},${(wins / games).toFixed(2)}`);
  console.log(`w2=${w2}: ${wins}/${games} vs E1`);
}
writeFileSync('docs/tuning.csv', rows.join('\n') + '\n');
console.log('wrote docs/tuning.csv');
