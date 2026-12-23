// Last resort when the AI worker fails: a small search on the main thread (depth 2,
// mobility eval, a few hundred nodes), and if even that throws, the first legal move.
// Playing *some* move keeps the game going instead of retrying the same crash forever.
import { actions, type GameState, type Move } from '../engine';
import { alphaBeta } from './alphabeta';
import { evaluate } from './evaluate';
import { emptyStats } from './stats';

/** A legal move for red (the side the search plays), or null when red has none. */
export function fallbackMove(s: GameState): Move | null {
  try {
    const r = alphaBeta(s, { depth: 2, evaluator: evaluate('E1'), stats: emptyStats() });
    if (r.move) return r.move;
  } catch {
    // fall through to the plain legal move
  }
  return actions(s)[0] ?? null;
}
