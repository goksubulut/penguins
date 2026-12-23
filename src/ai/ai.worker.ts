// Web Worker entry point (section 5.4): the AI runs here so the UI never freezes.
import type { GameState, Move } from '../engine';
import { alphaBeta } from './alphabeta';
import { evaluate, type EvalName } from './evaluate';
import { LEVELS, type LevelId } from './levels';
import { minimax } from './minimax';
import { resetTT, search, type SearchResult } from './search';
import { emptyStats, type SearchStats } from './stats';
import type { TraceMode } from './trace';

export type ToWorker =
  | {
      type: 'search';
      id: number;
      state: GameState;
      level: LevelId;
      traceMode: TraceMode;
      seed: number;
    }
  | { type: 'reset' }
  | { type: 'compare'; id: number; state: GameState; depth: number; eval: EvalName };

export interface CompareSide {
  move: Move | null;
  value: number;
  nodes: number;
  timeMs: number;
}

export type FromWorker =
  | { type: 'progress'; id: number; depth: number; stats: SearchStats; best: Move | null }
  | { type: 'result'; id: number; result: SearchResult }
  | { type: 'error'; id: number; message: string }
  | { type: 'compared'; id: number; minimax: CompareSide; alphabeta: CompareSide };

const post = (m: FromWorker) => postMessage(m);

onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data;
  if (msg.type === 'reset') {
    resetTT();
    return;
  }
  if (msg.type === 'compare') {
    // Section 8.1: solve the same position with minimax and alpha-beta at the same depth.
    const run = (algo: 'minimax' | 'alphabeta'): CompareSide => {
      const stats = emptyStats();
      const t0 = performance.now();
      const o = { depth: msg.depth, evaluator: evaluate(msg.eval), stats };
      const r = algo === 'minimax' ? minimax(msg.state, o) : alphaBeta(msg.state, o);
      return { move: r.move, value: r.value, nodes: stats.nodes, timeMs: performance.now() - t0 };
    };
    post({ type: 'compared', id: msg.id, minimax: run('minimax'), alphabeta: run('alphabeta') });
    return;
  }
  // A search that throws must still answer, or the game would wait on "thinking" forever.
  try {
    const level = LEVELS[msg.level];
    if (!level) throw new Error(`unknown level: ${String(msg.level)}`);
    const result = search({
      state: msg.state,
      level,
      traceMode: msg.traceMode,
      seed: msg.seed,
      onProgress: (depth, stats, best) =>
        post({ type: 'progress', id: msg.id, depth, stats: { ...stats }, best }),
    });
    post({ type: 'result', id: msg.id, result });
  } catch (e) {
    post({ type: 'error', id: msg.id, message: e instanceof Error ? e.message : String(e) });
  }
};
