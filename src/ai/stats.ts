export interface SearchStats {
  /** Visited nodes (every `enter`). */
  nodes: number;
  /** Number of times the remaining children of a node were cut off. */
  pruneEvents: number;
  /** Children that were never generated/visited because of pruning. */
  prunedChildren: number;
  /** Transposition table hits that answered a node without searching it. */
  ttHits: number;
  /** Deepest fully completed search depth (MCTS: deepest tree node). */
  depth: number;
  timeMs: number;
  /** Expectiminimax: chance nodes averaged (slides 32–33). */
  chanceNodes: number;
  /** MCTS: simulations played (slides 28–31). */
  playouts: number;
}

export const emptyStats = (): SearchStats => ({
  nodes: 0,
  pruneEvents: 0,
  prunedChildren: 0,
  ttHits: 0,
  depth: 0,
  timeMs: 0,
  chanceNodes: 0,
  playouts: 0,
});

/** Thrown inside the search when the time limit is hit (slide 22). */
export class Timeout extends Error {
  constructor() {
    super('search timeout');
  }
}
