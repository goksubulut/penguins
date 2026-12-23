import { mobility, type GameState, type Move } from '../engine';
import type { Evaluator } from './evaluate';
import { Timeout, type SearchStats } from './stats';
import type { Trace } from './trace';

/** Shared bookkeeping for one depth-limited search (minimax or alpha-beta). */
export class SearchContext {
  nextId = 0;
  /** Triangular principal-variation table: pv[d] = best line from depth d. */
  pv: Move[][] = [];
  private ticks = 0;
  readonly depthLimit: number;
  readonly evaluator: Evaluator;
  readonly stats: SearchStats;
  readonly trace: Trace;
  readonly deadline: number | null;
  constructor(
    depthLimit: number,
    evaluator: Evaluator,
    stats: SearchStats,
    trace: Trace,
    deadline: number | null,
  ) {
    this.depthLimit = depthLimit;
    this.evaluator = evaluator;
    this.stats = stats;
    this.trace = trace;
    this.deadline = deadline;
  }

  /**
   * Slide 22: time check every 64 nodes. A node with E4 + move ordering costs ~60 µs,
   * so checking every 1024 nodes let the search overrun its deadline by 60–80 ms.
   */
  tick(): void {
    if (this.deadline !== null && (++this.ticks & 63) === 0 && now() > this.deadline) {
      throw new Timeout();
    }
  }

  /** Slide 22: IS-CUTOFF(s, d) — the terminal test is checked separately by the caller. */
  isCutoff(depth: number): boolean {
    return depth >= this.depthLimit;
  }

  leafEval(s: GameState, nodeId: number, depth: number): number {
    const v = this.evaluator(s);
    if (this.trace.wants(depth)) {
      this.trace.emit(
        {
          type: 'leaf',
          nodeId,
          value: v,
          reason: 'cutoff',
          my: mobility(s, 'red'),
          opp: mobility(s, 'blue'),
        },
        depth,
      );
    }
    return v;
  }

  setPv(depth: number, m: Move): void {
    this.pv[depth] = [m, ...(this.pv[depth + 1] ?? [])];
  }
}

export const kindOf = (s: GameState): 'MAX' | 'MIN' => (s.toMove === 'red' ? 'MAX' : 'MIN');

export const now = (): number =>
  typeof performance !== 'undefined' ? performance.now() : Date.now();

export interface RootResult {
  move: Move | null;
  value: number;
  pv: Move[];
  /** Value of every root child in search order (needed for Yavru's random tie-break). */
  rootChildren: { move: Move; value: number }[];
  /**
   * Expectiminimax only: the result is certain, i.e. that side wins (or loses) whatever
   * the melts do. Averages near ±WIN are not enough to say that.
   */
  certain?: boolean;
}
