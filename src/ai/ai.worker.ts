// Web Worker entry point (section 5.4): the AI runs here so the UI never freezes.
import type { GameState, Move } from '../engine';
import { LEVELS, type LevelId } from './levels';
import { resetTT, search, type SearchResult } from './search';
import type { SearchStats } from './stats';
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
  | { type: 'reset' };

export type FromWorker =
  | { type: 'progress'; id: number; depth: number; stats: SearchStats; best: Move | null }
  | { type: 'result'; id: number; result: SearchResult };

const post = (m: FromWorker) => postMessage(m);

onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data;
  if (msg.type === 'reset') {
    resetTT();
    return;
  }
  const result = search({
    state: msg.state,
    level: LEVELS[msg.level],
    traceMode: msg.traceMode,
    seed: msg.seed,
    onProgress: (depth, stats, best) =>
      post({ type: 'progress', id: msg.id, depth, stats: { ...stats }, best }),
  });
  post({ type: 'result', id: msg.id, result });
};
