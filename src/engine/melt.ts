// Melt mode ("Erime"): the stochastic variant of the game (slides 32–33, games with chance).
//
// A few tiles start CRACKED and are visible to both players. After every full round
// (when the move counter becomes even) a chance event happens: one of the remaining
// cracked tiles melts, every one with the same probability 1/k. A penguin standing on
// the tile that melts sinks and loses. Cracked tiles are placed point-symmetrically,
// so neither side starts with an advantage.
import { createBroken, idx } from './board';
import { combine, computeHash, mulberry32, zobrist } from './hash';
import { initialState } from './rules';
import type { Coord, GameState, Player } from './types';
import { other } from './types';

/** Number of cracked tiles at the start: 6×6 → 6, 7×7 → 8, 8×8 → 8, 9×9 → 10. */
export const crackCount = (size: number): number => 2 * ((size + 1) >> 1);

/** S0 of melt mode: the classic start plus `crackCount(size)` cracked tiles. */
export function initialMeltState(size: number, first: Player, seed: number): GameState {
  const s = initialState(size, first);
  const rnd = mulberry32(seed ^ 0x5bd1e995);
  const n = size * size;
  const cracked = new Uint8Array(n);
  // Never crack a start tile, its neighbours, or the centre (it is its own mirror).
  const banned = new Set<number>();
  for (const corner of [s.pos.blue, s.pos.red]) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = corner.r + dr;
        const c = corner.c + dc;
        if (r >= 0 && c >= 0 && r < size && c < size) banned.add(idx(r, c, size));
      }
    }
  }
  const mirror = (i: number) => n - 1 - i;
  if (size % 2 === 1) banned.add((n - 1) / 2);
  const candidates = [...Array(n).keys()].filter((i) => !banned.has(i) && i < mirror(i));
  let pairs = crackCount(size) / 2;
  while (pairs > 0 && candidates.length > 0) {
    const k = rnd() % candidates.length;
    const i = candidates.splice(k, 1)[0];
    cracked[i] = 1;
    cracked[mirror(i)] = 1;
    pairs--;
  }
  return { ...s, cracked };
}

/** Called by RESULT in melt mode: the tile just left broke anyway; maybe a melt is due. */
export function afterMoveMelt(prevCracked: Uint8Array, next: GameState, fromI: number): GameState {
  let cracked = prevCracked;
  if (cracked[fromI]) {
    cracked = cracked.slice();
    cracked[fromI] = 0;
  }
  const due = next.ply % 2 === 0 && meltCandidates(next.broken, cracked).length > 0;
  return { ...next, cracked, meltPending: due };
}

function meltCandidates(broken: Uint8Array, cracked: Uint8Array): number[] {
  const out: number[] = [];
  for (let i = 0; i < cracked.length; i++) if (cracked[i] && !broken[i]) out.push(i);
  return out;
}

/** Slide 32: the outcomes of a chance node and their probabilities. */
export function meltOutcomes(s: GameState): { tile: number; p: number }[] {
  if (!s.meltPending || !s.cracked) return [];
  const tiles = meltCandidates(s.broken, s.cracked);
  return tiles.map((tile) => ({ tile, p: 1 / tiles.length }));
}

/** RESULT of a chance node: `tile` melts. A penguin standing on it sinks. */
export function applyMelt(s: GameState, tile: number): GameState {
  const n = s.size;
  const broken = s.broken.slice();
  broken[tile] = 1;
  const cracked = s.cracked!.slice();
  cracked[tile] = 0;
  const z = zobrist(n);
  const h1 = (s.h1 ^ z.broken[0][tile]) >>> 0;
  const h2 = (s.h2 ^ z.broken[1][tile]) >>> 0;
  let sunk: Player | undefined;
  for (const p of ['blue', 'red'] as const) {
    if (idx(s.pos[p].r, s.pos[p].c, n) === tile) sunk = p;
  }
  return {
    ...s,
    broken,
    cracked,
    meltPending: false,
    h1,
    h2,
    hash: combine(h1, h2),
    ...(sunk ? { sunk } : {}),
  };
}

/** Rolls the dice for a pending chance event (the game uses this, the search does not). */
export function randomMelt(s: GameState, rnd: () => number = Math.random): number {
  const o = meltOutcomes(s);
  return o[Math.min(o.length - 1, Math.floor(rnd() * o.length))].tile;
}

/** Test/Training helper: add cracked tiles (and optionally a pending melt) to a position. */
export function withCracks(s: GameState, tiles: Coord[], meltPending = false): GameState {
  const cracked = new Uint8Array(s.size * s.size);
  for (const t of tiles) cracked[idx(t.r, t.c, s.size)] = 1;
  return { ...s, cracked, meltPending };
}

/**
 * The same position with the colours swapped. The search always plays red (MAX);
 * this lets an AI play blue (AI vs AI arena, self-play scripts).
 */
export function swapColors(s: GameState): GameState {
  const n = s.size;
  const [h1, h2] = computeHash(
    n,
    s.broken,
    idx(s.pos.red.r, s.pos.red.c, n),
    idx(s.pos.blue.r, s.pos.blue.c, n),
    other(s.toMove),
  );
  const out: GameState = {
    ...s,
    broken: s.broken.length ? s.broken : createBroken(n),
    pos: { blue: { ...s.pos.red }, red: { ...s.pos.blue } },
    toMove: other(s.toMove),
    h1,
    h2,
    hash: combine(h1, h2),
  };
  if (s.sunk) return { ...out, sunk: other(s.sunk) };
  return out;
}
