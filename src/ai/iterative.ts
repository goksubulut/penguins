// Slide 22: iterative deepening with a time limit. Depth 1, 2, 3, … until time runs out;
// the move of the LAST COMPLETED iteration is played.
import type { GameState, Move } from '../engine';
import { WIN } from '../engine';
import { alphaBeta } from './alphabeta';
import { now, type RootResult } from './context';
import type { Evaluator } from './evaluate';
import { Timeout, type SearchStats } from './stats';
import { Trace, type TraceMode } from './trace';
import type { TranspositionTable } from './transposition';

export interface IterativeOptions {
  timeMs: number;
  evaluator: Evaluator;
  ordering: boolean;
  tt: TranspositionTable | null;
  stats: SearchStats;
  traceMode: TraceMode;
  maxDepth?: number;
  onProgress?: (depth: number, res: RootResult, stats: SearchStats) => void;
}

export interface IterativeResult extends RootResult {
  trace: Trace;
}

export function iterativeDeepening(s: GameState, o: IterativeOptions): IterativeResult {
  const deadline = now() + o.timeMs;
  // A game can last at most (empty tiles) more moves.
  const emptyTiles = s.broken.reduce((n, b) => n + (b ? 0 : 1), 0) - 2;
  const maxDepth = Math.max(1, Math.min(o.maxDepth ?? 64, emptyTiles + 1));
  let last: IterativeResult | null = null;
  let prevBest: Move | null = null;
  for (let d = 1; d <= maxDepth; d++) {
    const trace = new Trace(o.traceMode);
    try {
      const res = alphaBeta(s, {
        depth: d,
        evaluator: o.evaluator,
        ordering: o.ordering,
        tt: o.tt,
        rootFirst: prevBest,
        stats: o.stats,
        trace,
        // Depth 1 always completes so there is always a move to play.
        deadline: d === 1 ? null : deadline,
      });
      o.stats.depth = d;
      last = { ...res, trace };
      prevBest = res.move;
      o.onProgress?.(d, res, o.stats);
      // Win/loss is certain: deeper search cannot change the outcome.
      if (Math.abs(res.value) > WIN / 2) break;
    } catch (e) {
      if (e instanceof Timeout) break;
      throw e;
    }
  }
  return last!;
}
