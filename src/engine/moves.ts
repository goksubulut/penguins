import { idx, inBounds } from './board';
import type { Coord, GameState, Move, Player } from './types';
import { other } from './types';

/** The 8 queen-like directions, fixed order 0..7: N, NE, E, SE, S, SW, W, NW. */
export const DIRS: readonly [number, number][] = [
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
];

/** All legal moves for player p, regardless of whose turn it is. */
export function movesFor(s: GameState, p: Player): Move[] {
  const from = s.pos[p];
  const opp = s.pos[other(p)];
  const out: Move[] = [];
  for (let d = 0; d < 8; d++) {
    const [dr, dc] = DIRS[d];
    let r = from.r + dr;
    let c = from.c + dc;
    let dist = 1;
    // Rule 5: slide stops at the board edge, a broken tile or the other penguin.
    while (
      inBounds(r, c, s.size) &&
      !s.broken[idx(r, c, s.size)] &&
      !(r === opp.r && c === opp.c)
    ) {
      out.push({ from, to: { r, c }, dir: d, dist });
      r += dr;
      c += dc;
      dist++;
    }
  }
  return out;
}

/** Number of legal target tiles for p (mobility), without allocating moves. */
export function countMoves(s: GameState, p: Player): number {
  const from = s.pos[p];
  const opp = s.pos[other(p)];
  let n = 0;
  for (let d = 0; d < 8; d++) {
    const [dr, dc] = DIRS[d];
    let r = from.r + dr;
    let c = from.c + dc;
    while (
      inBounds(r, c, s.size) &&
      !s.broken[idx(r, c, s.size)] &&
      !(r === opp.r && c === opp.c)
    ) {
      n++;
      r += dr;
      c += dc;
    }
  }
  return n;
}

/** Slide 4: ACTIONS(s). Order is fixed: direction 0..7, distance 1..n. */
export const actions = (s: GameState): Move[] => movesFor(s, s.toMove);

/** Tiles passed over by a move, excluding `from`, including `to`. */
export function pathOf(m: Move): Coord[] {
  const [dr, dc] = DIRS[m.dir];
  const out: Coord[] = [];
  for (let k = 1; k <= m.dist; k++) out.push({ r: m.from.r + dr * k, c: m.from.c + dc * k });
  return out;
}
