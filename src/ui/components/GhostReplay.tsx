// Layer 3 (section 8.3): the current frame of the ghost replay + the final arrows.
import { motion } from 'framer-motion';
import type { GameState, Move, Player } from '../../engine';
import type { GhostTimeline } from '../../state/ghostTimeline';
import { tileCenter } from './boardGeometry';
import { GhostMoves } from './GhostLayer';
import type { Species } from './Penguin';

export function GhostReplay({
  root,
  timeline,
  frame,
  species,
}: {
  root: GameState;
  timeline: GhostTimeline;
  frame: number;
  /** Character per side, so a Fok side's ghosts are seals too. */
  species?: Partial<Record<Player, Species>>;
}) {
  const f = timeline.frames[frame];
  if (!f || f.seq === -1) return null;
  const seq = timeline.sequences[f.seq];
  const moves = seq.moves.slice(0, f.shown);
  const flash = seq.pruned && f.shown === seq.moves.length;
  return (
    <GhostMoves
      key={`${f.seq}-${f.shown}`}
      from={root}
      moves={moves}
      flash={flash}
      species={species}
    />
  );
}

/** The chosen line, drawn above the penguins: AI move = solid red arrow, expected reply = dashed blue. */
export function GhostArrows({ timeline, frame }: { timeline: GhostTimeline; frame: number }) {
  if (timeline.frames[frame]?.seq !== -1) return null;
  return (
    <g style={{ pointerEvents: 'none' }}>
      <ArrowDefs />
      {timeline.pv[1] && (
        <Arrow move={timeline.pv[1]} color="var(--team-blue)" dashed delay={0.25} />
      )}
      {timeline.pv[0] && <Arrow move={timeline.pv[0]} color="var(--team-red)" delay={0} />}
    </g>
  );
}

function ArrowDefs() {
  return (
    <defs>
      {(['red', 'blue'] as const).map((c) => (
        <marker
          key={c}
          id={`arrow-${c}`}
          viewBox="0 0 10 10"
          refX="6"
          refY="5"
          markerWidth="4"
          markerHeight="4"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 Z" fill={`var(--team-${c})`} />
        </marker>
      ))}
    </defs>
  );
}

function Arrow({
  move,
  color,
  dashed,
  delay,
}: {
  move: Move;
  color: string;
  dashed?: boolean;
  delay: number;
}) {
  const a = tileCenter(move.from);
  const b = tileCenter(move.to);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  // stop a bit before the target centre so the head sits inside the tile
  const k = Math.max(0, (len - 22) / len);
  const end = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  return (
    <motion.line
      x1={a.x}
      y1={a.y}
      x2={end.x}
      y2={end.y}
      stroke={color}
      strokeWidth={dashed ? 7 : 10}
      strokeLinecap="round"
      strokeDasharray={dashed ? '14 12' : undefined}
      markerEnd={`url(#arrow-${dashed ? 'blue' : 'red'})`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.9 }}
      transition={{ delay, duration: 0.2 }}
    />
  );
}
