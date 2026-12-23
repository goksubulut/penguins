// The board (section 3.2): top-down tiles + front-facing penguin stickers, all in SVG.
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { territory } from '../../ai/territory';
import {
  idx,
  movesFor,
  pathOf,
  sameCoord,
  type Coord,
  type GameState,
  type Move,
  type Player,
} from '../../engine';
import { slideMs } from '../../state/gameStore';
import { S } from '../strings';
import { Penguin, type Pose, type Species } from './Penguin';
import { SpeechBubble } from './SpeechBubble';
import { NineSliceFrame, Splash } from './BoardFx';
import { assetUrl } from '../assets/manifest';
import { PathDot, TargetMarker, Tile } from './Tile';
import { TILE } from './boardGeometry';

import { FEET, PAD, TOP, tileCenter } from './boardGeometry';

interface BoardProps {
  state: GameState;
  /** The move that produced `state` (drives slide + crack animations). */
  lastMove: Move | null;
  /** Whose clicks are accepted (null = board is read-only). */
  interactive: Player | null;
  onMove?: (m: Move) => void;
  poses: Record<Player, Pose>;
  /** Character per side (default penguin): the Fok level plays as a seal. */
  species?: Partial<Record<Player, Species>>;
  sinking?: Player | null;
  bubble?: { player: Player; text: string } | null;
  showTerritory?: boolean;
  /** Extra SVG drawn under the penguins (ghost layer). */
  overlay?: React.ReactNode;
  /** Extra SVG drawn above everything (arrows). */
  topOverlay?: React.ReactNode;
  /** Tiles drawn with a faint ghost crack. */
  ghostCracks?: Set<number>;
  /** Melt mode: the tile that melted last (animated once per `meltKey`). */
  meltTile?: number | null;
  meltKey?: number;
  /** Extra classes on a tile (MCTS heat map, etc.). */
  heat?: Map<number, number>;
  className?: string;
}

/** MCTS heat map: how many playouts went to this destination (share of the best move). */
function HeatCell({ x, y, share }: { x: number; y: number; share: number }) {
  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect
        x={x + 6}
        y={y + 6}
        width={TILE - 12}
        height={TILE - 12}
        rx={10}
        fill="var(--team-red)"
        opacity={0.12 + 0.5 * share}
      />
      <text
        x={x + TILE / 2}
        y={y + TILE - 12}
        textAnchor="middle"
        fontSize={15}
        fontWeight={700}
        fill="#fff"
        style={{ paintOrder: 'stroke', stroke: 'rgba(11,46,69,0.6)', strokeWidth: 3 }}
      >
        {Math.round(share * 100)}
      </text>
    </g>
  );
}

function variantFor(i: number): number {
  // fixed pseudo-random spread of the 3 ice variations (the busy swirl one is rarer)
  const r = (i * 7919 + 13) % 20;
  return r < 12 ? 1 : r < 17 ? 2 : 3;
}

export function Board(props: BoardProps) {
  const {
    state,
    lastMove,
    interactive,
    onMove,
    poses,
    sinking,
    bubble,
    showTerritory,
    overlay,
    ghostCracks,
    species,
  } = props;
  const n = state.size;
  const W = n * TILE + PAD * 2;
  const hasFrame = !!assetUrl('board_frame');
  const [hover, setHover] = useState<Coord | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  // The mover shows its slide pose while its slide animation runs.
  const [slideDone, setSlideDone] = useState<Move | null>(null);
  useEffect(() => {
    if (!lastMove) return;
    const t = setTimeout(() => setSlideDone(lastMove), slideMs(lastMove));
    return () => clearTimeout(t);
  }, [lastMove]);
  // Idle penguins blink now and then (~150 ms, section 4.2).
  const [blink, setBlink] = useState<Player | null>(null);
  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];
    const loop = (p: Player, wait: number) => {
      ts.push(
        setTimeout(() => {
          setBlink(p);
          ts.push(setTimeout(() => setBlink(null), 150));
          loop(p, 3200 + Math.random() * 2600);
        }, wait),
      );
    };
    loop('blue', 2500);
    loop('red', 4100);
    return () => ts.forEach(clearTimeout);
  }, []);
  const sliding: Player | null =
    lastMove && slideDone !== lastMove ? (state.toMove === 'blue' ? 'red' : 'blue') : null;

  const legal = useMemo(
    () => (interactive && state.toMove === interactive ? movesFor(state, interactive) : []),
    [state, interactive],
  );
  const hoverMove = hover ? legal.find((m) => sameCoord(m.to, hover)) : undefined;
  const terr = useMemo(() => (showTerritory ? territory(state) : null), [state, showTerritory]);
  const crackIdx = lastMove ? idx(lastMove.from.r, lastMove.from.c, n) : -1;

  const tiles = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = idx(r, c, n);
      const cracking = i === crackIdx;
      const melting = i === props.meltTile;
      tiles.push(
        <g
          key={melting ? `${i}-m${props.meltKey}` : cracking ? `${i}-${state.ply}` : i}
          onMouseEnter={(e) => {
            setHover({ r, c });
            if (state.broken[i]) setTip({ x: e.clientX, y: e.clientY });
          }}
          onMouseMove={(e) => state.broken[i] && setTip({ x: e.clientX, y: e.clientY })}
          onMouseLeave={() => {
            setHover(null);
            setTip(null);
          }}
          onClick={() => {
            const m = legal.find((mv) => mv.to.r === r && mv.to.c === c);
            if (m && onMove) onMove(m);
          }}
          style={{
            cursor: legal.some((m) => m.to.r === r && m.to.c === c) ? 'pointer' : 'default',
          }}
        >
          <Tile
            x={PAD + c * TILE}
            y={PAD + r * TILE}
            broken={!!state.broken[i]}
            variant={variantFor(i)}
            cracking={cracking}
            crackDelay={lastMove ? 60 : 0}
            ghostCrack={ghostCracks?.has(i)}
            cracked={!!state.cracked?.[i]}
            melting={melting}
          />
          {props.heat?.has(i) && (
            <HeatCell x={PAD + c * TILE} y={PAD + r * TILE} share={props.heat.get(i)!} />
          )}
          {terr && terr.owner[i] !== 2 && (
            <motion.rect
              x={PAD + c * TILE + 4}
              y={PAD + r * TILE + 4}
              width={TILE - 8}
              height={TILE - 8}
              rx={8}
              style={{ pointerEvents: 'none' }}
              animate={{
                fill:
                  terr.owner[i] === 1
                    ? 'var(--team-red-light)'
                    : terr.owner[i] === -1
                      ? 'var(--team-blue-light)'
                      : 'var(--pruned)',
                opacity: 0.55,
              }}
              stroke={
                terr.owner[i] === 1
                  ? 'var(--team-red)'
                  : terr.owner[i] === -1
                    ? 'var(--team-blue)'
                    : 'none'
              }
              strokeWidth={2}
            />
          )}
        </g>,
      );
    }
  }

  const renderPenguin = (p: Player) => {
    const c = tileCenter(state.pos[p]);
    const isSliding = sliding === p && lastMove;
    const pose: Pose = isSliding
      ? 'slide'
      : blink === p && poses[p] === 'idle'
        ? 'blink'
        : poses[p];
    const flip = isSliding ? lastMove.to.c < lastMove.from.c : false;
    const dur = isSliding ? slideMs(lastMove) / 1000 : 0.25;
    return (
      <motion.g
        key={p}
        initial={false}
        animate={{ x: c.x, y: c.y + FEET }}
        transition={{ duration: dur, ease: [0.2, 0.7, 0.3, 1] }}
        style={{ pointerEvents: 'none' }}
      >
        <motion.g
          animate={
            sinking === p
              ? { y: [0, -6, 40], scale: [1, 1.05, 0.2], opacity: [1, 1, 0], rotate: 0, scaleY: 1 }
              : {
                  // Every pose resets what the others animate: otherwise a penguin that sank
                  // (opacity 0, scale 0.2) stays invisible in the next game.
                  opacity: 1,
                  scale: 1,
                  ...(poses[p] === 'win'
                    ? { y: [0, -18, 0], rotate: 0, scaleY: 1 }
                    : poses[p] === 'panic'
                      ? { y: 0, rotate: [-6, 6, -6], scaleY: 1 }
                      : { y: 0, rotate: 0, scaleY: [1, 1.03, 1] }),
                }
          }
          transition={
            sinking === p
              ? { duration: 0.9, ease: 'easeIn' }
              : {
                  repeat: Infinity,
                  duration: poses[p] === 'panic' ? 0.35 : poses[p] === 'win' ? 0.6 : 2.4,
                  opacity: { duration: 0.2 },
                  scale: { duration: 0.2 },
                }
          }
        >
          <Penguin player={p} pose={pose} flip={flip} species={species?.[p]} />
        </motion.g>
        <AnimatePresence>
          {bubble?.player === p && <SpeechBubble key={bubble.text} text={bubble.text} />}
        </AnimatePresence>
      </motion.g>
    );
  };

  // Draw the lower penguin last so it overlaps correctly.
  const order: Player[] = state.pos.blue.r > state.pos.red.r ? ['red', 'blue'] : ['blue', 'red'];

  return (
    <div className={`board ${props.className ?? ''}`}>
      <svg viewBox={`0 ${-TOP} ${W} ${W + TOP}`} role="img" aria-label="Oyun tahtası">
        {hasFrame ? (
          <rect
            x={PAD + 4}
            y={PAD + 4}
            width={n * TILE - 8}
            height={n * TILE - 8}
            fill="var(--sea-900)"
            opacity={0.5}
          />
        ) : (
          <rect
            x={PAD - 24}
            y={PAD - 24}
            width={n * TILE + 48}
            height={n * TILE + 48}
            rx={28}
            fill="var(--ice-300)"
            opacity={0.85}
          />
        )}
        {tiles}
        <NineSliceFrame
          x={PAD - 58}
          y={PAD - 58}
          w={n * TILE + 116}
          h={n * TILE + 116}
          thickness={62}
        />
        {legal.map((m) => {
          const t = tileCenter(m.to);
          return <TargetMarker key={`${m.to.r},${m.to.c}`} x={t.x - TILE / 2} y={t.y - TILE / 2} />;
        })}
        {hoverMove &&
          pathOf(hoverMove).map((p) => {
            const t = tileCenter(p);
            return <PathDot key={`${p.r},${p.c}`} cx={t.x} cy={t.y} />;
          })}
        {overlay}
        {order.map(renderPenguin)}
        {sinking && (
          <Splash
            x={tileCenter(state.pos[sinking]).x}
            y={tileCenter(state.pos[sinking]).y + FEET}
            delay={0.45}
          />
        )}
        {props.topOverlay}
      </svg>
      {tip && (
        <div className="tooltip" style={{ left: tip.x + 14, top: tip.y + 14 }}>
          {S.puns.noFloe}
        </div>
      )}
    </div>
  );
}
