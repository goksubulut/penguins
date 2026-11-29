// Slides 14–15: move ordering. With good ordering alpha-beta approaches O(b^(m/2)).
import { countMoves, other, result, sameCoord, type GameState, type Move } from '../engine';

export const sameMove = (a: Move | null | undefined, b: Move | null | undefined): boolean =>
  !!a && !!b && sameCoord(a.from, b.from) && sameCoord(a.to, b.to);

/**
 * Order: (1) transposition-table best move, (2) previous iteration's best move (root),
 * (3) the rest, moves that leave the opponent with the fewest moves first.
 * Ties keep the fixed ACTIONS order, so the result is deterministic.
 */
export function orderMoves(
  s: GameState,
  moves: Move[],
  ttMove: Move | null | undefined,
  firstMove: Move | null | undefined,
): Move[] {
  const opp = other(s.toMove);
  const scored = moves.map((m, i) => {
    let key: number;
    if (sameMove(m, ttMove)) key = -2;
    else if (sameMove(m, firstMove)) key = -1;
    else key = countMoves(result(s, m), opp);
    return { m, i, key };
  });
  scored.sort((a, b) => a.key - b.key || a.i - b.i);
  return scored.map((x) => x.m);
}
