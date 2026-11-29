import type { Coord } from './types';

export const idx = (r: number, c: number, size: number): number => r * size + c;

export const inBounds = (r: number, c: number, size: number): boolean =>
  r >= 0 && c >= 0 && r < size && c < size;

export const sameCoord = (a: Coord, b: Coord): boolean => a.r === b.r && a.c === b.c;

export const createBroken = (size: number): Uint8Array => new Uint8Array(size * size);

const COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Chess-like tile name: columns A.., rows 1.. (section 6.4). e.g. {r:0,c:3} -> "D1" */
export const coordName = (c: Coord): string => `${COLS[c.c]}${c.r + 1}`;
