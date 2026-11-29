// Phase 4 acceptance: İmparator vs Penguen, 20 games (İmparator starts 10 of them).
// `npm run selfplay [games] [levelA] [levelB]`
import { LEVELS, resetTT, search, type LevelId } from '../src/ai';
import { initialState, isTerminal, makeState, result, type GameState } from '../src/engine';

/** The search always plays red (MAX); to let a level play blue we swap the colours. */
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

const games = Number(process.argv[2] ?? 20);
const A = (process.argv[3] ?? 'imparator') as LevelId;
const B = (process.argv[4] ?? 'penguen') as LevelId;
let winsA = 0;
let maxOver = 0;
for (let g = 0; g < games; g++) {
  resetTT();
  const aIsBlue = g % 2 === 0; // blue moves first → A starts in even games
  let s = initialState(7, 'blue');
  while (!isTerminal(s)) {
    const lvl = (s.toMove === 'blue') === aIsBlue ? A : B;
    const view = s.toMove === 'red' ? s : swapColors(s);
    const t0 = performance.now();
    const r = search({ state: view, level: LEVELS[lvl], traceMode: 'off', seed: g });
    const ms = performance.now() - t0;
    if (LEVELS[lvl].timeMs) maxOver = Math.max(maxOver, ms - LEVELS[lvl].timeMs);
    s = result(s, r.move!);
  }
  const blueWon = s.toMove === 'red';
  const aWon = blueWon === aIsBlue;
  if (aWon) winsA++;
  console.log(
    `game ${g + 1}: ${aIsBlue ? A : B} started, winner ${aWon ? A : B} in ${s.ply} moves`,
  );
}
console.log(`\n${A} won ${winsA}/${games}. Max time-limit overshoot: ${maxOver.toFixed(1)} ms`);
