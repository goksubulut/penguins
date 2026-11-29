import type { Coord } from '../../engine';

/** Tile size in SVG units (96 px tiles, section 4.3). */
export const TILE = 96;
export const PAD = 64;
/** Room above row 0 for penguin heads and speech bubbles. */
export const TOP = 110;
/** Penguin feet sit a bit below the tile centre. */
export const FEET = 30;

export const tileCenter = (c: Coord) => ({
  x: PAD + c.c * TILE + TILE / 2,
  y: PAD + c.r * TILE + TILE / 2,
});
