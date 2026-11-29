// Single entry point used by the Web Worker, the benchmark and the tests.
import { mulberry32, type GameState, type Move } from '../engine';
import { alphaBeta } from './alphabeta';
import { now, type RootResult } from './context';
import { evaluate } from './evaluate';
import { iterativeDeepening } from './iterative';
import type { LevelConfig } from './levels';
import { minimax } from './minimax';
import { emptyStats, type SearchStats } from './stats';
import { Trace, type TraceEvent, type TraceMode } from './trace';
import { TranspositionTable } from './transposition';

export interface SearchResult {
  move: Move | null;
  value: number;
  pv: Move[];
  stats: SearchStats;
  trace: TraceEvent[];
  traceOverflow: boolean;
}

export interface SearchRequest {
  state: GameState;
  level: LevelConfig;
  traceMode: TraceMode;
  /** Extra seed mixed into Yavru's tie-break. */
  seed?: number;
  onProgress?: (depth: number, stats: SearchStats, best: Move | null) => void;
}

/** One TT per game; the worker keeps it between moves and clears it on a new game. */
let sharedTT: TranspositionTable | null = null;
export function resetTT(): void {
  sharedTT?.clear();
}

export function search(req: SearchRequest): SearchResult {
  const { state, level } = req;
  const stats = emptyStats();
  const t0 = now();
  const evaluator = evaluate(level.eval);
  let res: RootResult;
  let trace = new Trace(req.traceMode);

  if (level.algorithm === 'iterative') {
    sharedTT ??= new TranspositionTable();
    const it = iterativeDeepening(state, {
      timeMs: level.timeMs,
      evaluator,
      ordering: level.ordering,
      tt: level.tt ? sharedTT : null,
      stats,
      traceMode: req.traceMode,
      onProgress: (d, r, st) => req.onProgress?.(d, st, r.move),
    });
    res = it;
    trace = it.trace;
  } else if (level.algorithm === 'minimax') {
    res = minimax(state, { depth: level.depth, evaluator, stats, trace });
  } else {
    res = alphaBeta(state, {
      depth: level.depth,
      evaluator,
      ordering: level.ordering,
      tt: level.tt ? new TranspositionTable() : null,
      stats,
      trace,
    });
  }

  let move = res.move;
  if (level.randomTies && res.rootChildren.length > 0) {
    const best = res.rootChildren.filter((c) => c.value === res.value);
    const rnd = mulberry32(state.h1 ^ (req.seed ?? 0));
    move = best[rnd() % best.length].move;
  }
  stats.timeMs = now() - t0;
  return {
    move,
    value: res.value,
    pv: move === res.move ? res.pv : [move!],
    stats,
    trace: trace.events,
    traceOverflow: trace.overflow,
  };
}
