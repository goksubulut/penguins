// Slide 5: the game tree. The search only *records* what it does here;
// all visualisations (Mind Panel, ghosts, Training Mode) read these events.
import type { Move } from '../engine';

/** CHANCE = a chance node of expectiminimax (melt mode, slides 32–33). */
export type NodeKind = 'MAX' | 'MIN' | 'CHANCE';
export type TraceMode = 'off' | 'summary' | 'full';
export type LeafReason = 'terminal' | 'cutoff' | 'tt';

export type TraceEvent =
  | {
      type: 'enter';
      nodeId: number;
      parentId: number;
      move: Move | null;
      depth: number;
      kind: NodeKind;
      alpha: number | null;
      beta: number | null;
      /** Child of a chance node: the tile that melted and its probability. */
      melt?: number;
      p?: number;
    }
  | {
      type: 'leaf';
      nodeId: number;
      value: number;
      reason: LeafReason;
      my?: number;
      opp?: number;
    }
  | { type: 'update'; nodeId: number; value: number; alpha: number | null; beta: number | null }
  | {
      type: 'prune';
      nodeId: number;
      kind: 'MAX' | 'MIN';
      value: number;
      alpha: number;
      beta: number;
      skippedMoves: Move[];
    }
  | { type: 'exit'; nodeId: number; value: number; bestMove: Move | null };

/** Events of nodes deeper than this are dropped in `summary` mode (root = depth 0). */
export const SUMMARY_DEPTH = 2;
export const FULL_LIMIT = 5000;

export class Trace {
  readonly events: TraceEvent[] = [];
  overflow = false;
  readonly mode: TraceMode;
  readonly limit: number;
  constructor(mode: TraceMode, limit = FULL_LIMIT) {
    this.mode = mode;
    this.limit = limit;
  }

  /** True if an event for a node at `depth` would be stored (lets callers skip work). */
  wants(depth: number): boolean {
    if (this.mode === 'off') return false;
    if (this.mode === 'summary') return depth <= SUMMARY_DEPTH;
    return !this.overflow;
  }

  emit(e: TraceEvent, depth: number): void {
    if (!this.wants(depth)) return;
    if (this.mode === 'full' && this.events.length >= this.limit) {
      this.overflow = true;
      return;
    }
    this.events.push(e);
  }
}
