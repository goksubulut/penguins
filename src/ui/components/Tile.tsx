// One ice tile (section 4.3). Placeholders: flat ice square, dark-water hole,
// pulsing target ring, crack animation drawn with lines.
import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';
import { assetFrames, assetUrl } from '../assets/manifest';
import { TILE } from './boardGeometry';

interface TileProps {
  x: number;
  y: number;
  broken: boolean;
  /** Variation 1..3 for intact ice. */
  variant: number;
  /** Play the crack animation after `crackDelay` ms (the tile just broke). */
  cracking?: boolean;
  crackDelay?: number;
  /** Faint "ghost" crack (ghost penguin layer). */
  ghostCrack?: boolean;
}

export function Tile({ x, y, broken, variant, cracking, crackDelay = 0, ghostCrack }: TileProps) {
  const ice = assetUrl(`tile_ice_${variant}`) ?? assetUrl('tile_ice_1');
  const hole = assetUrl('tile_hole');
  const intact = ice ? (
    <image href={ice} x={0} y={0} width={TILE} height={TILE} />
  ) : (
    <g>
      <rect
        width={TILE}
        height={TILE}
        rx={10}
        fill="var(--ice-100)"
        stroke="var(--ice-300)"
        strokeWidth={3}
      />
      <path
        d={variant === 2 ? 'M18,22 L38,18' : variant === 3 ? 'M60,70 L78,62' : 'M16,70 L30,78'}
        stroke="var(--ice-300)"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
  const holeEl = hole ? (
    <image href={hole} x={0} y={0} width={TILE} height={TILE} />
  ) : (
    <g>
      <rect width={TILE} height={TILE} rx={10} fill="var(--sea-900)" />
      <rect
        x={10}
        y={10}
        width={TILE - 20}
        height={TILE - 20}
        rx={14}
        fill="var(--sea-700)"
        opacity={0.55}
      />
      <polygon points="4,4 18,4 6,16" fill="var(--ice-300)" opacity={0.8} />
      <polygon points="92,92 78,92 90,80" fill="var(--ice-300)" opacity={0.8} />
    </g>
  );

  return (
    <g transform={`translate(${x},${y})`}>
      {broken ? (
        cracking ? (
          <CrackThenHole intact={intact} hole={holeEl} delay={crackDelay} />
        ) : (
          holeEl
        )
      ) : (
        intact
      )}
      {ghostCrack && !broken && (
        <path
          d="M20,30 L45,48 L38,62 L70,74 M45,48 L66,26"
          stroke="var(--sea-700)"
          strokeWidth={3}
          fill="none"
          opacity={0.35}
        />
      )}
    </g>
  );
}

const CRACK_MS = 300;

function CrackThenHole({
  intact,
  hole,
  delay,
}: {
  intact: ReactNode;
  hole: ReactNode;
  delay: number;
}) {
  const frames = assetFrames('tile_crack');
  const d = delay / 1000;
  return (
    <g>
      {hole}
      <motion.g
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: d + CRACK_MS / 1000, duration: 0.15 }}
      >
        {intact}
        {frames && 'frames' in frames ? (
          frames.frames.map((f, i) => (
            <motion.image
              key={f}
              href={f}
              width={TILE}
              height={TILE}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1] }}
              transition={{
                delay: d + (i * CRACK_MS) / frames.frames.length / 1000,
                duration: 0.01,
              }}
            />
          ))
        ) : frames ? (
          <StripFrames strip={frames.strip} count={frames.count} delay={d} />
        ) : (
          <motion.path
            d="M48,48 L20,22 M48,48 L80,30 M48,48 L36,84 M48,48 L84,70 M30,34 L16,50"
            stroke="var(--sea-700)"
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: d, duration: CRACK_MS / 1000 }}
          />
        )}
      </motion.g>
    </g>
  );
}

function StripFrames({ strip, count, delay }: { strip: string; count: number; delay: number }) {
  const id = `clip${useId().replace(/:/g, '')}`;
  return (
    <g>
      <clipPath id={id}>
        <rect width={TILE} height={TILE} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <motion.image
          href={strip}
          width={TILE * count}
          height={TILE}
          initial={{ x: 0 }}
          animate={{ x: Array.from({ length: count }, (_, i) => -i * TILE) }}
          transition={{ delay, duration: CRACK_MS / 1000, ease: 'linear' }}
        />
      </g>
    </g>
  );
}

/** Pulsing target marker on legal destination tiles. */
export function TargetMarker({ x, y }: { x: number; y: number }) {
  const url = assetUrl('tile_target');
  return (
    <g transform={`translate(${x},${y})`} style={{ pointerEvents: 'none' }}>
      <motion.g
        animate={{ opacity: [0.75, 1, 0.75], scale: [0.94, 1.02, 0.94] }}
        transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
        style={{ transformOrigin: 'center', transformBox: 'fill-box' }}
      >
        {url ? (
          <image
            href={url}
            width={TILE}
            height={TILE}
            style={{ filter: 'drop-shadow(0 0 3px rgba(11,46,69,0.55))' }}
          />
        ) : (
          <circle
            cx={TILE / 2}
            cy={TILE / 2}
            r={18}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={5}
          />
        )}
      </motion.g>
    </g>
  );
}

export function PathDot({ cx, cy }: { cx: number; cy: number }) {
  const url = assetUrl('path_dot');
  return url ? (
    <image
      href={url}
      x={cx - 12}
      y={cy - 12}
      width={24}
      height={24}
      style={{ pointerEvents: 'none' }}
    />
  ) : (
    <circle
      cx={cx}
      cy={cy}
      r={6}
      fill="var(--accent)"
      opacity={0.9}
      style={{ pointerEvents: 'none' }}
    />
  );
}
