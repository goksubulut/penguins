// Ghost penguins (section 8.3): semi-transparent penguins replaying move sequences
// that the search really looked at. Phase 6 uses it for the tree hover preview.
import { motion } from 'framer-motion';
import { other, pathOf, type GameState, type Move, type Player } from '../../engine';
import { FEET, tileCenter } from './boardGeometry';
import { Penguin, type Species } from './Penguin';
import { PathDot } from './Tile';

/** Ghost penguins for a sequence of moves played from `from` (first mover = from.toMove). */
export function GhostMoves({
  from,
  moves,
  flash,
  species,
}: {
  from: GameState;
  moves: Move[];
  flash?: boolean;
  species?: Partial<Record<Player, Species>>;
}) {
  const items = moves.map((m, i) => {
    // movers alternate, starting with the side to move in `from`
    const p: Player = i % 2 === 0 ? from.toMove : other(from.toMove);
    const t = tileCenter(m.to);
    return (
      <motion.g
        key={i}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: i * 0.12 }}
      >
        {pathOf(m)
          .slice(0, -1)
          .map((c) => {
            const pc = tileCenter(c);
            return <PathDot key={`${c.r},${c.c}`} cx={pc.x} cy={pc.y} />;
          })}
        <g transform={`translate(${t.x},${t.y + FEET})`}>
          <Penguin player={p} pose="ghost" species={species?.[p]} />
          {flash && (
            <motion.circle
              cx={0}
              cy={-50}
              r={46}
              fill="var(--team-red)"
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          )}
        </g>
      </motion.g>
    );
  });
  return <g style={{ pointerEvents: 'none' }}>{items}</g>;
}
