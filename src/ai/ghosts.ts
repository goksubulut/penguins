// Section 8.3: move sequences for the ghost penguins, taken ONLY from the trace.
// A sequence is ≤ 3 moves: AI option → player reply → AI's best answer to it
// (the best answer comes from the depth-2 node's `exit` event, so it was really found).
import type { Move } from '../engine';
import type { TraceEvent } from './trace';
import { buildTree } from './tree';

export interface GhostSequence {
  moves: Move[];
  /** The last move was never searched: alpha-beta pruned it. */
  pruned: boolean;
}

/** Up to `max` sequences in search order (the order the AI really looked at them). */
export function ghostSequences(events: TraceEvent[], max = 40): GhostSequence[] {
  const { root } = buildTree(events);
  if (!root) return [];
  const out: GhostSequence[] = [];
  for (const c of root.children) {
    if (!c.move) continue;
    for (const g of c.children) {
      if (!g.move) continue;
      const moves = [c.move, g.move];
      if (g.bestMove) moves.push(g.bestMove);
      out.push({ moves, pruned: false });
    }
    for (const m of c.skipped) out.push({ moves: [c.move, m], pruned: true });
    if (c.children.length === 0 && c.skipped.length === 0)
      out.push({ moves: [c.move], pruned: false });
  }
  return pick(out, max);
}

/** Evenly spread selection that keeps search order and always keeps a pruned one if any. */
function pick(all: GhostSequence[], max: number): GhostSequence[] {
  if (all.length <= max) return all;
  const chosen = new Set<number>();
  for (let i = 0; i < max; i++) chosen.add(Math.floor((i * all.length) / max));
  const firstPruned = all.findIndex((s) => s.pruned);
  if (firstPruned >= 0 && ![...chosen].some((i) => all[i].pruned)) {
    chosen.delete(Math.max(...chosen));
    chosen.add(firstPruned);
  }
  return [...chosen].sort((a, b) => a - b).map((i) => all[i]);
}
