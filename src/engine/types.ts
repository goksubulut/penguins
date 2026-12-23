// Slide 4: the formal game definition (S0, TO-MOVE, ACTIONS, RESULT, IS-TERMINAL, UTILITY)
// is implemented on top of these types.

/** blue = human player (MIN), red = AI (MAX). */
export type Player = 'blue' | 'red';

export interface Coord {
  r: number;
  c: number;
}

export interface GameState {
  /** Board edge length (7 in normal play, 4 in Training Mode). */
  readonly size: number;
  /** Broken tiles, row-major, 1 = broken. Never mutated after creation. */
  readonly broken: Uint8Array;
  readonly pos: { readonly blue: Coord; readonly red: Coord };
  readonly toMove: Player;
  /** Number of moves played so far. */
  readonly ply: number;
  /** Zobrist hash halves (see hash.ts). */
  readonly h1: number;
  readonly h2: number;
  /** Combined numeric hash, safe to use as a Map key. */
  readonly hash: number;
  /**
   * Melt mode (slides 32–33, stochastic games): tiles that are cracked and may melt.
   * Absent in classic play. Never mutated after creation.
   */
  readonly cracked?: Uint8Array;
  /** Melt mode: a chance event (one cracked tile melts) happens before `toMove` plays. */
  readonly meltPending?: boolean;
  /** Melt mode: a penguin whose tile melted under it. It sank and lost. */
  readonly sunk?: Player;
}

export interface Move {
  from: Coord;
  to: Coord;
  /** Direction index 0..7, see DIRS in moves.ts. */
  dir: number;
  /** Slide length, >= 1. */
  dist: number;
}

export const other = (p: Player): Player => (p === 'blue' ? 'red' : 'blue');
