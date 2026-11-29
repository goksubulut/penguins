// Layered layout of the FULL tree (section 8.5): children left → right in generation
// order, pruned (never generated) children included as placeholder slots.
import type { NodeKind, TraceEvent } from '../ai/trace';
import { buildTree, type TreeNode } from '../ai/tree';
import type { Move } from '../engine';

export interface LayoutNode {
  key: string;
  /** Real node id, or null for a pruned (never generated) child. */
  id: number | null;
  parentKey: string | null;
  /** For pruned slots: `${parentId}:${index}`. */
  prunedKey: string | null;
  depth: number;
  kind: NodeKind;
  move: Move | null;
  x: number;
  y: number;
}

export interface Layout {
  nodes: LayoutNode[];
  width: number;
  height: number;
  leafGap: number;
}

export function layoutTree(
  events: TraceEvent[],
  opts: { rowGap: number; leafGap?: number },
): Layout {
  const { root } = buildTree(events);
  if (!root) return { nodes: [], width: 0, height: 0, leafGap: 0 };
  const leaves = countLeaves(root);
  const leafGap = opts.leafGap ?? (leaves > 60 ? 32 : leaves > 30 ? 40 : 64);
  const out: LayoutNode[] = [];
  let nextX = leafGap / 2;
  let maxDepth = 0;

  const place = (n: TreeNode, parentKey: string | null): number => {
    maxDepth = Math.max(maxDepth, n.depth);
    const key = `n${n.id}`;
    const xs: number[] = [];
    for (const c of n.children) xs.push(place(c, key));
    n.skipped.forEach((m, j) => {
      const x = nextX;
      nextX += leafGap;
      xs.push(x);
      maxDepth = Math.max(maxDepth, n.depth + 1);
      out.push({
        key: `${key}s${j}`,
        id: null,
        parentKey: key,
        prunedKey: `${n.id}:${j}`,
        depth: n.depth + 1,
        kind: n.kind === 'MAX' ? 'MIN' : 'MAX',
        move: m,
        x,
        y: 0,
      });
    });
    let x: number;
    if (xs.length === 0) {
      x = nextX;
      nextX += leafGap;
    } else x = (xs[0] + xs[xs.length - 1]) / 2;
    out.push({
      key,
      id: n.id,
      parentKey,
      prunedKey: null,
      depth: n.depth,
      kind: n.kind,
      move: n.move,
      x,
      y: 0,
    });
    return x;
  };
  place(root, null);
  for (const n of out) n.y = 40 + n.depth * opts.rowGap;
  return {
    nodes: out,
    width: nextX - leafGap / 2 + leafGap / 2,
    height: 40 + maxDepth * opts.rowGap + 60,
    leafGap,
  };
}

function countLeaves(n: TreeNode): number {
  if (n.children.length === 0 && n.skipped.length === 0) return 1;
  return n.children.reduce((s, c) => s + countLeaves(c), 0) + n.skipped.length;
}
