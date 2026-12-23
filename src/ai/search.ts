// Single entry point used by the Web Worker, the benchmark and the tests.
import { mulberry32, type GameState, type Move } from '../engine';
import { alphaBeta } from './alphabeta';
import { now, type RootResult } from './context';
import { evaluate } from './evaluate';
import { expectiDeepening } from './expectiminimax';
import { mcts, type MctsChild } from './mcts';
import { iterativeDeepening } from './iterative';
import { MELT_TIME_CAP_MS, type LevelConfig } from './levels';
import { minimax } from './minimax';
import { emptyStats, type SearchStats } from './stats';
import { Trace, type TraceEvent, type TraceMode } from './trace';
import { TranspositionTable } from './transposition';

export type AlgorithmUsed = 'minimax' | 'alphabeta' | 'iterative' | 'expectiminimax' | 'mcts';

export interface SearchResult {
  move: Move | null;
  value: number;
  pv: Move[];
  stats: SearchStats;
  trace: TraceEvent[];
  traceOverflow: boolean;
  algorithm: AlgorithmUsed;
  /** Expectiminimax only: the result holds whatever the melts do (see RootResult). */
  certain?: boolean;
  /** MCTS only: playouts and win rate of every root move. */
  mcts?: { winRate: number; children: MctsChild[] };
}

/** MCTS win rate (0..1) shown on the same scale as the evaluation scores. */
export const winRateToValue = (w: number): number => Math.round((w - 0.5) * 400) / 10;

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
  let algorithm: AlgorithmUsed = level.algorithm;

  if (level.algorithm === 'mcts') {
    // Slides 28–31.
    const r = mcts(state, {
      timeMs: level.timeMs,
      seed: req.seed,
      stats,
      onProgress: (st, best) => req.onProgress?.(st.depth, st, best),
    });
    stats.timeMs = now() - t0;
    return {
      move: r.move,
      value: winRateToValue(r.winRate),
      pv: r.move ? [r.move] : [],
      stats,
      trace: [],
      traceOverflow: false,
      algorithm,
      mcts: { winRate: r.winRate, children: r.children },
    };
  }

  if (state.cracked) {
    // Melt mode (slides 32–33): the game has chance nodes → expectiminimax.
    algorithm = 'expectiminimax';
    const it = expectiDeepening(state, {
      timeMs: level.algorithm === 'iterative' ? level.timeMs : MELT_TIME_CAP_MS,
      maxDepth: level.algorithm === 'iterative' ? 0 : level.depth,
      evaluator,
      ordering: level.ordering,
      // Yavru picks at random among the best root moves: their values must be exact.
      exactRoot: level.randomTies,
      stats,
      traceMode: req.traceMode,
      onProgress: (d, r, st) => req.onProgress?.(d, st, r.move),
    });
    res = it;
    trace = it.trace;
  } else if (level.algorithm === 'iterative') {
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
    algorithm,
    ...(res.certain !== undefined ? { certain: res.certain } : {}),
  };
}
