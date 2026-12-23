// Section 7.9: difficulty levels.
import type { EvalName } from './evaluate';

export type LevelId = 'yavru' | 'penguen' | 'imparator' | 'fok';

export interface LevelConfig {
  id: LevelId;
  /** In melt mode every non-MCTS level runs expectiminimax instead (see search.ts). */
  algorithm: 'minimax' | 'alphabeta' | 'iterative' | 'mcts';
  /** Fixed depth (minimax / alphabeta). */
  depth: number;
  /** Time limit for iterative deepening. */
  timeMs: number;
  eval: EvalName;
  ordering: boolean;
  tt: boolean;
  /** Seeded random choice among equally good moves. */
  randomTies: boolean;
  undo: boolean;
}

export const LEVELS: Record<LevelId, LevelConfig> = {
  yavru: {
    id: 'yavru',
    algorithm: 'minimax',
    depth: 2,
    timeMs: 0,
    eval: 'E1',
    ordering: false,
    tt: false,
    randomTies: true,
    undo: true,
  },
  penguen: {
    id: 'penguen',
    algorithm: 'alphabeta',
    depth: 4,
    timeMs: 0,
    eval: 'E1',
    ordering: false,
    tt: false,
    randomTies: false,
    undo: false,
  },
  imparator: {
    id: 'imparator',
    algorithm: 'iterative',
    depth: 0,
    timeMs: 1500,
    eval: 'E4',
    ordering: true,
    tt: true,
    randomTies: false,
    undo: false,
  },
  // Slides 28–31: Monte Carlo tree search (UCT). No evaluation function, no depth.
  fok: {
    id: 'fok',
    algorithm: 'mcts',
    depth: 0,
    timeMs: 1500,
    eval: 'E1',
    ordering: false,
    tt: false,
    randomTies: false,
    undo: false,
  },
};

// By strength: in the arena Fok beats Penguen and loses to İmparator (docs/arena.csv).
export const LEVEL_ORDER: LevelId[] = ['yavru', 'penguen', 'fok', 'imparator'];

/** Melt mode: time cap for the fixed-depth levels, so a wide chance tree cannot freeze them. */
export const MELT_TIME_CAP_MS = 2500;
