// Talks to the AI Web Worker. `cancel` terminates the worker (a running search is
// synchronous inside it); a fresh worker is created on the next request.
import type { CompareSide, FromWorker, ToWorker } from '../ai/ai.worker';
import type { EvalName } from '../ai/evaluate';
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

/** The search threw, or the worker itself crashed: the caller has to move some other way. */
export class SearchFailed extends Error {}

/** Drop the worker after a crash; the next request starts a fresh one. */
function dropWorker(): void {
  worker?.terminate();
  worker = null;
}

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
      else if (m.type === 'result') {
        pending = null;
        resolve(m.result);
      } else if (m.type === 'error') {
        pending = null;
        dropWorker();
        reject(new SearchFailed(m.message));
      }
    };
    // The worker script failed to load or crashed outside the search's own try/catch.
    w.onerror = (ev: ErrorEvent) => {
      ev.preventDefault();
      if (pending?.id !== id) return;
      pending = null;
      dropWorker();
      reject(new SearchFailed(ev.message || 'AI worker crashed'));
    };
    w.onmessageerror = () => {
      if (pending?.id !== id) return;
      pending = null;
      dropWorker();
      reject(new SearchFailed('AI worker message could not be read'));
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

/** "Minimax ile karşılaştır": runs in a separate short-lived worker so it never blocks the game AI. */
export function requestCompare(
  state: GameState,
  depth: number,
  evalName: EvalName,
): Promise<{ minimax: CompareSide; alphabeta: CompareSide }> {
  const w = new Worker(new URL('../ai/ai.worker.ts', import.meta.url), { type: 'module' });
  return new Promise((resolve) => {
    w.onmessage = (ev: MessageEvent<FromWorker>) => {
      if (ev.data.type !== 'compared') return;
      resolve({ minimax: ev.data.minimax, alphabeta: ev.data.alphabeta });
      w.terminate();
    };
    w.postMessage({ type: 'compare', id: 0, state, depth, eval: evalName } satisfies ToWorker);
  });
}
