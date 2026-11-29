// Runs a Training Mode search with a FULL trace (synchronous: 4×4 trees are tiny).
import { alphaBeta } from '../ai/alphabeta';
import { evaluate } from '../ai/evaluate';
import { minimax } from '../ai/minimax';
import { emptyStats, type SearchStats } from '../ai/stats';
import { Trace, type TraceEvent } from '../ai/trace';
import type { GameState, Move } from '../engine';

export type Algorithm = 'minimax' | 'alphabeta';

export interface TrainingRun {
  events: TraceEvent[];
  stats: SearchStats;
  move: Move | null;
  value: number;
  overflow: boolean;
}

export function runTraining(
  state: GameState,
  algo: Algorithm,
  depth: number,
  ordering: boolean,
): TrainingRun {
  const trace = new Trace('full');
  const stats = emptyStats();
  const evaluator = evaluate('E1');
  const r =
    algo === 'minimax'
      ? minimax(state, { depth, evaluator, stats, trace })
      : alphaBeta(state, { depth, evaluator, stats, trace, ordering });
  return { events: trace.events, stats, move: r.move, value: r.value, overflow: trace.overflow };
}
