// Slide 16: transposition table keyed by the Zobrist hash.
import type { Move } from '../engine';

export type TTFlag = 'EXACT' | 'LOWER' | 'UPPER';

export interface TTEntry {
  /** Remaining search depth the value was computed with. */
  depth: number;
  value: number;
  flag: TTFlag;
  bestMove: Move | null;
}

export class TranspositionTable {
  private map = new Map<number, TTEntry>();
  readonly limit: number;
  constructor(limit = 200_000) {
    this.limit = limit;
  }

  get size(): number {
    return this.map.size;
  }

  get(hash: number): TTEntry | undefined {
    return this.map.get(hash);
  }

  set(hash: number, e: TTEntry): void {
    const old = this.map.get(hash);
    if (old && old.depth > e.depth) return; // keep the deeper result
    if (!old && this.map.size >= this.limit) this.evict();
    this.map.set(hash, e);
  }

  /** Drop shallow entries until the table is at most 75% full. */
  private evict(): void {
    for (let d = 0; this.map.size > this.limit * 0.75; d++) {
      for (const [k, v] of this.map) if (v.depth <= d) this.map.delete(k);
    }
  }

  clear(): void {
    this.map.clear();
  }
}
