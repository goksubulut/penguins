import { idx, type GameState, type Move } from '../../engine';

/** Tile indices left with a faint crack by a ghost sequence. */
export function ghostCrackSet(from: GameState, moves: Move[]): Set<number> {
  return new Set(moves.map((m) => idx(m.from.r, m.from.c, from.size)));
}
