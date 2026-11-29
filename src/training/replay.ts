// Steps through a full trace one event at a time (section 8.5). `snapshotAt(i)` is a pure
// function of the events, so ◀ Back is just "recompute at i − 1".
import type { TraceEvent } from '../ai/trace';
import { result, type GameState, type Move } from '../engine';

export type NodeStatus = 'unvisited' | 'open' | 'done' | 'pruned';

export interface NodeView {
  status: NodeStatus;
  value: number | null;
  alpha: number | null;
  beta: number | null;
}

export interface Snapshot {
  /** Node id of the current event. */
  activeId: number;
  nodes: Map<number, NodeView>;
  /** Skipped (pruned) children revealed so far, keyed `${parentId}:${index}`. */
  prunedRevealed: Set<string>;
  visited: number;
  prunedCount: number;
}

export function snapshotAt(events: TraceEvent[], i: number): Snapshot {
  const nodes = new Map<number, NodeView>();
  const prunedRevealed = new Set<string>();
  let visited = 0;
  let prunedCount = 0;
  let activeId = -1;
  for (let k = 0; k <= i && k < events.length; k++) {
    const e = events[k];
    activeId = e.nodeId;
    switch (e.type) {
      case 'enter':
        visited++;
        nodes.set(e.nodeId, { status: 'open', value: null, alpha: e.alpha, beta: e.beta });
        break;
      case 'leaf': {
        const n = nodes.get(e.nodeId)!;
        n.value = e.value;
        break;
      }
      case 'update': {
        const n = nodes.get(e.nodeId)!;
        n.value = e.value;
        n.alpha = e.alpha;
        n.beta = e.beta;
        break;
      }
      case 'prune':
        e.skippedMoves.forEach((_, j) => prunedRevealed.add(`${e.nodeId}:${j}`));
        prunedCount += e.skippedMoves.length;
        break;
      case 'exit': {
        const n = nodes.get(e.nodeId)!;
        n.status = 'done';
        n.value = e.value;
        break;
      }
    }
  }
  return { activeId, nodes, prunedRevealed, visited, prunedCount };
}

/** Moves from the root to every node (to show the active node's position on the board). */
export function pathsFromRoot(events: TraceEvent[]): Map<number, Move[]> {
  const paths = new Map<number, Move[]>();
  for (const e of events) {
    if (e.type !== 'enter') continue;
    const parent = paths.get(e.parentId) ?? [];
    paths.set(e.nodeId, e.move ? [...parent, e.move] : []);
  }
  return paths;
}

export function stateAt(root: GameState, path: Move[]): GameState {
  return path.reduce((s, m) => result(s, m), root);
}
