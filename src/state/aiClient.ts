// Talks to the AI Web Worker. `cancel` terminates the worker (a running search is
// synchronous inside it); a fresh worker is created on the next request.
import type { FromWorker, ToWorker } from '../ai/ai.worker';
import type { LevelId } from '../ai/levels';
import type { SearchResult } from '../ai/search';
import type { SearchStats } from '../ai/stats';
import type { TraceMode } from '../ai/trace';
import type { GameState, Move } from '../engine';

let worker: Worker | null = null;
let nextId = 1;
let pending: { id: number; reject: (e: Error) => void } | null = null;

function getWorker(): Worker {
  worker ??= new Worker(new URL('../ai/ai.worker.ts', import.meta.url), { type: 'module' });
  return worker;
}

export class SearchCancelled extends Error {}

export function requestSearch(
  state: GameState,
  level: LevelId,
  traceMode: TraceMode,
  seed: number,
  onProgress?: (depth: number, stats: SearchStats, best: Move | null) => void,
): Promise<SearchResult> {
  const w = getWorker();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending = { id, reject };
    w.onmessage = (ev: MessageEvent<FromWorker>) => {
      const m = ev.data;
      if (m.id !== id) return;
      if (m.type === 'progress') onProgress?.(m.depth, m.stats, m.best);
      else {
        pending = null;
        resolve(m.result);
      }
    };
    w.postMessage({ type: 'search', id, state, level, traceMode, seed } satisfies ToWorker);
  });
}

export function cancelSearch(): void {
  if (pending) {
    pending.reject(new SearchCancelled('cancelled'));
    pending = null;
    worker?.terminate();
    worker = null;
  }
}

/** New game: forget the transposition table. */
export function resetAI(): void {
  worker?.postMessage({ type: 'reset' } satisfies ToWorker);
}
