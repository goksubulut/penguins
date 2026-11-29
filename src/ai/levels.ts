// Section 7.9: difficulty levels.
import type { EvalName } from './evaluate';

export type LevelId = 'yavru' | 'penguen' | 'imparator';

export interface LevelConfig {
  id: LevelId;
  algorithm: 'minimax' | 'alphabeta' | 'iterative';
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
};

export const LEVEL_ORDER: LevelId[] = ['yavru', 'penguen', 'imparator'];
