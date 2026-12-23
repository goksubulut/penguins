// AI vs AI arena (headless): two levels play each other, each starting half of the games.
// `npm run arena -- [games] [levelA] [levelB] [--melt] [--size N] [--csv file]`
// e.g. `npm run arena -- 20 fok imparator --melt --size 8`
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { LEVELS, resetTT, search, type LevelId } from '../src/ai';
import {
  applyMelt,
  initialMeltState,
  initialState,
  isTerminal,
  mulberry32,
  randomMelt,
  result,
  swapColors,
  winner,
} from '../src/engine';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const opt = (name: string, def: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const games = Number(positional[0] ?? 10);
const A = (positional[1] ?? 'fok') as LevelId;
const B = (positional[2] ?? 'imparator') as LevelId;
const melt = flag('--melt');
const size = Number(opt('--size', '7'));
const csv = opt('--csv', '');

let winsA = 0;
let plies = 0;
let timeA = 0;
let movesA = 0;
for (let g = 0; g < games; g++) {
  resetTT();
  const aIsBlue = g % 2 === 0;
  const dice = mulberry32(1000 + g);
  let s = melt ? initialMeltState(size, 'blue', 77 + g) : initialState(size, 'blue');
  while (!isTerminal(s)) {
    if (s.meltPending) {
      s = applyMelt(
        s,
        randomMelt(s, () => dice() / 2 ** 32),
      );
      continue;
    }
    const isA = (s.toMove === 'blue') === aIsBlue;
    const lvl = isA ? A : B;
    const view = s.toMove === 'red' ? s : swapColors(s);
    const t0 = performance.now();
    const r = search({ state: view, level: LEVELS[lvl], traceMode: 'off', seed: g * 7919 + s.ply });
    if (isA) {
      timeA += performance.now() - t0;
      movesA++;
    }
    s = result(s, r.move!);
  }
  const aWon = (winner(s) === 'blue') === aIsBlue;
  if (aWon) winsA++;
  plies += s.ply;
  console.log(
    `game ${g + 1}: ${aIsBlue ? A : B} started, winner ${aWon ? A : B} in ${s.ply} moves${s.sunk ? ' (sank)' : ''}`,
  );
}
const mode = melt ? 'erime' : 'klasik';
console.log(
  `\n${A} vs ${B} (${mode}, ${size}x${size}): ${A} won ${winsA}/${games}, avg ${(plies / games).toFixed(1)} moves, ${A} avg ${(timeA / Math.max(1, movesA)).toFixed(0)} ms/move`,
);
if (csv) {
  if (!existsSync(csv)) writeFileSync(csv, 'a,b,mode,size,games,a_wins,avg_moves\n');
  appendFileSync(
    csv,
    `${A},${B},${mode},${size},${games},${winsA},${(plies / games).toFixed(1)}\n`,
  );
}
