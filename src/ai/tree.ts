// Slide 5: rebuilds the game tree from the search trace (summary or full mode).
// Used by the Mind Panel tree (layer 2) and later by Training Mode.
import type { Move } from '../engine';
import type { LeafReason, NodeKind, TraceEvent } from './trace';

export interface TreeNode {
  id: number;
  parentId: number;
  move: Move | null;
  depth: number;
  kind: NodeKind;
  /** α / β as last seen for this node (enter, then every update). */
  alpha: number | null;
  beta: number | null;
  /** Final value (exit), null if the trace was cut before the node finished. */
  value: number | null;
  reason: LeafReason | null;
  bestMove: Move | null;
  children: TreeNode[];
  /** Children never generated because of pruning (slides 10–13). */
  skipped: Move[];
  /** Index of the node's `enter` event (search order). */
  order: number;
  /** Index of the `prune` event, if this node cut off its remaining children. */
  pruneOrder: number | null;
  /** Child of a chance node: the tile that melted and its probability. */
  melt: number | null;
  p: number | null;
}

export function buildTree(events: TraceEvent[]): {
  root: TreeNode | null;
  nodes: Map<number, TreeNode>;
  steps: number;
} {
  const nodes = new Map<number, TreeNode>();
  let root: TreeNode | null = null;
  events.forEach((e, i) => {
    switch (e.type) {
      case 'enter': {
        const n: TreeNode = {
          id: e.nodeId,
          parentId: e.parentId,
          move: e.move,
          depth: e.depth,
          kind: e.kind,
          alpha: e.alpha,
          beta: e.beta,
          value: null,
          reason: null,
          bestMove: null,
          children: [],
          skipped: [],
          order: i,
          pruneOrder: null,
          melt: e.melt ?? null,
          p: e.p ?? null,
        };
        nodes.set(n.id, n);
        const parent = nodes.get(e.parentId);
        if (parent) parent.children.push(n);
        else if (e.depth === 0) root = n;
        break;
      }
      case 'leaf': {
        const n = nodes.get(e.nodeId);
        if (n) n.reason = e.reason;
        break;
      }
      case 'update': {
        const n = nodes.get(e.nodeId);
        if (n) {
          n.alpha = e.alpha;
          n.beta = e.beta;
        }
        break;
      }
      case 'prune': {
        const n = nodes.get(e.nodeId);
        if (n) {
          n.skipped = e.skippedMoves;
          n.pruneOrder = i;
        }
        break;
      }
      case 'exit': {
        const n = nodes.get(e.nodeId);
        if (n) {
          n.value = e.value;
          n.bestMove = e.bestMove;
        }
        break;
      }
    }
  });
  return { root, nodes, steps: events.length };
}

/** Pruned children visible in the top `maxDepth` levels of the tree. */
export function countSkipped(root: TreeNode | null, maxDepth = 1): number {
  if (!root || root.depth > maxDepth) return 0;
  return root.skipped.length + root.children.reduce((n, c) => n + countSkipped(c, maxDepth), 0);
}
