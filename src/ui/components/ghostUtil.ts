import { idx, type GameState, type Move } from '../../engine';
import type { GhostTimeline } from '../../state/ghostTimeline';

/** Tile indices left with a faint crack by a ghost sequence. */
export function ghostCrackSet(from: GameState, moves: Move[]): Set<number> {
  return new Set(moves.map((m) => idx(m.from.r, m.from.c, from.size)));
}

/** Moves visible in the current ghost-replay frame. */
export function ghostFrameMoves(timeline: GhostTimeline | null, frame: number): Move[] {
  const f = timeline?.frames[frame];
  if (!timeline || !f || f.seq === -1) return [];
  return timeline.sequences[f.seq].moves.slice(0, f.shown);
}
