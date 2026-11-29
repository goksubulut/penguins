// Timing of the ghost-penguin replay (section 8.3). Pure, shared by the store
// (how long to wait before the real move) and the GhostPlayback component.
import type { GhostSequence } from '../ai/ghosts';
import type { Move } from '../engine';

export type GhostSpeed = 'slow' | 'normal' | 'fast';

const TEMPO: Record<GhostSpeed, { move: number; gap: number; arrows: number }> = {
  slow: { move: 210, gap: 230, arrows: 950 },
  normal: { move: 90, gap: 90, arrows: 450 },
  fast: { move: 55, gap: 55, arrows: 350 },
};
/** Sequences replayed per AI move (≈ 1.5–2 s at normal speed). */
const PLAYED = 4;

export interface GhostFrame {
  /** Which sequence and how many of its moves are visible; seq -1 = only the final arrows. */
  seq: number;
  shown: number;
  at: number;
}

export interface GhostTimeline {
  sequences: GhostSequence[];
  frames: GhostFrame[];
  /** The chosen line: AI move (solid red arrow) and the reply it expects (dashed blue). */
  pv: Move[];
  arrowsAt: number;
  total: number;
}

export function ghostTimeline(all: GhostSequence[], pv: Move[], speed: GhostSpeed): GhostTimeline {
  const t = TEMPO[speed];
  const sequences = choose(all);
  const frames: GhostFrame[] = [];
  let at = 0;
  sequences.forEach((s, i) => {
    for (let k = 1; k <= s.moves.length; k++) {
      frames.push({ seq: i, shown: k, at });
      at += t.move;
    }
    at += t.gap + (s.pruned ? t.move * 2 : 0); // a pruned ghost flashes a little longer
  });
  const arrowsAt = at;
  frames.push({ seq: -1, shown: 0, at });
  return { sequences, frames, pv: pv.slice(0, 2), arrowsAt, total: at + t.arrows };
}

/** Spread over the search order; include the first pruned sequence if there is one. */
function choose(all: GhostSequence[]): GhostSequence[] {
  if (all.length <= PLAYED) return all;
  const idx = new Set<number>();
  for (let i = 0; i < PLAYED; i++) idx.add(Math.floor((i * all.length) / PLAYED));
  const p = all.findIndex((s) => s.pruned);
  if (p >= 0 && ![...idx].some((i) => all[i].pruned)) {
    idx.delete([...idx].sort((a, b) => a - b)[PLAYED - 1]);
    idx.add(p);
  }
  return [...idx].sort((a, b) => a - b).map((i) => all[i]);
}
