import { createBroken, idx } from './board';
import { combine, computeHash, zobrist } from './hash';
import { actions, countMoves } from './moves';
import { afterMoveMelt } from './melt';
import type { GameState, Move, Player } from './types';
import { other } from './types';

/** Terminal score magnitude. Evaluation values always stay far below this. */
export const WIN = 10_000;

/** Slide 4: S0 — penguins in opposite corners, no broken tiles. */
export function initialState(size: number, firstPlayer: Player = 'blue'): GameState {
  const broken = createBroken(size);
  const blue = { r: 0, c: 0 };
  const red = { r: size - 1, c: size - 1 };
  const [h1, h2] = computeHash(size, broken, 0, idx(red.r, red.c, size), firstPlayer);
  return {
    size,
    broken,
    pos: { blue, red },
    toMove: firstPlayer,
    ply: 0,
    h1,
    h2,
    hash: combine(h1, h2),
  };
}

/** Build an arbitrary position (used by tests and Training Mode presets). */
export function makeState(
  size: number,
  blue: { r: number; c: number },
  red: { r: number; c: number },
  toMove: Player,
  brokenList: { r: number; c: number }[] = [],
  ply = brokenList.length,
): GameState {
  const broken = createBroken(size);
  for (const b of brokenList) broken[idx(b.r, b.c, size)] = 1;
  const [h1, h2] = computeHash(
    size,
    broken,
    idx(blue.r, blue.c, size),
    idx(red.r, red.c, size),
    toMove,
  );
  return {
    size,
    broken,
    pos: { blue: { ...blue }, red: { ...red } },
    toMove,
    ply,
    h1,
    h2,
    hash: combine(h1, h2),
  };
}

/** Slide 4: TO-MOVE(s). */
export const toMove = (s: GameState): Player => s.toMove;

/**
 * Slide 4: RESULT(s, a). Returns a NEW state: the penguin moves to `to`,
 * its starting tile breaks (rule 6), the turn passes, the hash is updated incrementally.
 */
export function result(s: GameState, a: Move): GameState {
  const p = s.toMove;
  const n = s.size;
  const fromI = idx(a.from.r, a.from.c, n);
  const toI = idx(a.to.r, a.to.c, n);
  const broken = s.broken.slice();
  broken[fromI] = 1;
  const z = zobrist(n);
  const tbl = p === 'blue' ? z.blue : z.red;
  const h1 = (s.h1 ^ z.broken[0][fromI] ^ tbl[0][fromI] ^ tbl[0][toI] ^ z.side[0]) >>> 0;
  const h2 = (s.h2 ^ z.broken[1][fromI] ^ tbl[1][fromI] ^ tbl[1][toI] ^ z.side[1]) >>> 0;
  const pos =
    p === 'blue' ? { blue: { ...a.to }, red: s.pos.red } : { blue: s.pos.blue, red: { ...a.to } };
  const next: GameState = {
    size: n,
    broken,
    pos,
    toMove: other(p),
    ply: s.ply + 1,
    h1,
    h2,
    hash: combine(h1, h2),
  };
  return s.cracked ? afterMoveMelt(s.cracked, next, fromI) : next;
}

/**
 * Slide 4: IS-TERMINAL(s) — the player to move has no legal move.
 * Melt mode: a penguin that sank also ends the game; a pending chance event never does
 * (the melt has to happen first).
 */
export const isTerminal = (s: GameState): boolean =>
  !!s.sunk || (!s.meltPending && countMoves(s, s.toMove) === 0);

/** The player who lost a terminal state. */
export const loserOf = (s: GameState): Player => s.sunk ?? s.toMove;

/**
 * Slide 4: UTILITY(s, p). At a terminal state the player to move loses
 * (in melt mode: the penguin that sank).
 * Score is WIN − ply so that faster wins (and slower losses) are preferred.
 */
export function utility(s: GameState, p: Player): number {
  const v = WIN - s.ply;
  return loserOf(s) === p ? -v : v;
}

/** Number of legal target tiles for p, whoever is to move (helper for evaluation). */
export const mobility = (s: GameState, p: Player): number => countMoves(s, p);

/** Winner of a terminal state. */
export const winner = (s: GameState): Player => other(loserOf(s));

export { actions };
