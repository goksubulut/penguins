// Zobrist hashing (used by the transposition table, slide 16).
// Two independent 32-bit halves keep collisions negligible; `combine` packs them
// into a single JS number (20 + 32 bits) that is safe as a Map key.
import type { Player } from './types';

interface ZobristTable {
  broken: Uint32Array[]; // [0] = low half, [1] = high half
  blue: Uint32Array[];
  red: Uint32Array[];
  side: [number, number];
}

const tables = new Map<number, ZobristTable>();

/** Small deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

export function zobrist(size: number): ZobristTable {
  let t = tables.get(size);
  if (t) return t;
  const rnd = mulberry32(0x9e3779b9 ^ size);
  const n = size * size;
  const mk = () => [Uint32Array.from({ length: n }, rnd), Uint32Array.from({ length: n }, rnd)];
  t = { broken: mk(), blue: mk(), red: mk(), side: [rnd(), rnd()] };
  tables.set(size, t);
  return t;
}

export const combine = (h1: number, h2: number): number => (h2 & 0xfffff) * 4294967296 + (h1 >>> 0);

export function computeHash(
  size: number,
  broken: Uint8Array,
  blueIdx: number,
  redIdx: number,
  toMove: Player,
): [number, number] {
  const z = zobrist(size);
  let h1 = z.blue[0][blueIdx] ^ z.red[0][redIdx];
  let h2 = z.blue[1][blueIdx] ^ z.red[1][redIdx];
  for (let i = 0; i < broken.length; i++) {
    if (broken[i]) {
      h1 ^= z.broken[0][i];
      h2 ^= z.broken[1][i];
    }
  }
  if (toMove === 'red') {
    h1 ^= z.side[0];
    h2 ^= z.side[1];
  }
  return [h1 >>> 0, h2 >>> 0];
}
