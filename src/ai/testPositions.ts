// 20 fixed positions (opening / middlegame / endgame) used by tests and `npm run bench`.
import { actions, initialState, isTerminal, mulberry32, result, type GameState } from '../engine';

/** Play `plies` seeded random moves from the start; red is always to move at the end. */
function randomPosition(seed: number, plies: number, size = 7): GameState {
  const rnd = mulberry32(seed);
  for (let attempt = 0; ; attempt++) {
    let s = initialState(size, 'blue');
    let ok = true;
    for (let i = 0; i < plies; i++) {
      if (isTerminal(s)) {
        ok = false;
        break;
      }
      const as = actions(s);
      s = result(s, as[rnd() % as.length]);
    }
    if (ok && s.toMove === 'red' && !isTerminal(s)) return s;
    if (attempt > 1000) throw new Error('could not build position');
  }
}

export const TEST_POSITIONS: { name: string; state: GameState }[] = [
  ...[1, 3, 5, 7, 9, 11].map((p, i) => ({
    name: `açılış-${i + 1}`,
    state: randomPosition(100 + i, p),
  })),
  ...[13, 15, 17, 19, 21, 23, 25].map((p, i) => ({
    name: `orta-${i + 1}`,
    state: randomPosition(200 + i, p),
  })),
  ...[27, 29, 31, 33, 35, 37, 39].map((p, i) => ({
    name: `son-${i + 1}`,
    state: randomPosition(300 + i, p),
  })),
];
