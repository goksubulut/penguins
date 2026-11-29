// A penguin "sticker" (section 4.2). Uses the designer's file for the pose when it
// exists, otherwise draws a placeholder: coloured circle body + accessory
// (blue: striped scarf, red: beanie with pompom) so the two differ by shape too.
import type { Player } from '../../engine';
import { assetUrl } from '../assets/manifest';

export type Pose =
  'idle' | 'ready' | 'slide' | 'think' | 'win' | 'panic' | 'ghost' | 'smug' | 'blink';

/** Size of the penguin canvas in SVG units (128 px canvas, pivot at bottom centre). */
export const PENGUIN_SIZE = 150;
/** Plan says 40 %; the delivered ghost art is already pale, so 60 % keeps it readable on ice. */
const GHOST_OPACITY = 0.6;

function fileFor(player: Player, pose: Pose): string | null {
  if (pose === 'ghost') return assetUrl(`penguin_ghost_${player}`);
  const direct = assetUrl(`penguin_${player}_${pose}`);
  if (direct) return direct;
  // Fallbacks for optional poses
  if (pose === 'think' || pose === 'smug' || pose === 'blink')
    return assetUrl(`penguin_${player}_idle`);
  return null;
}

interface Props {
  player: Player;
  pose: Pose;
  /** Mirror horizontally (slide pose looks right by default). */
  flip?: boolean;
}

/** Rendered inside an SVG <g> whose origin is the penguin's feet (bottom centre). */
export function Penguin({ player, pose, flip }: Props) {
  const url = fileFor(player, pose);
  const transform = flip ? 'scale(-1,1)' : undefined;
  if (url) {
    return (
      <g transform={transform}>
        <image
          href={url}
          x={-PENGUIN_SIZE / 2}
          y={-PENGUIN_SIZE}
          width={PENGUIN_SIZE}
          height={PENGUIN_SIZE}
          opacity={pose === 'ghost' ? GHOST_OPACITY : 1}
          style={
            pose === 'ghost' ? { filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.9))' } : undefined
          }
        />
      </g>
    );
  }
  return (
    <g transform={transform} opacity={pose === 'ghost' ? 0.4 : 1}>
      <PlaceholderPenguin player={player} pose={pose} />
    </g>
  );
}

function PlaceholderPenguin({ player, pose }: { player: Player; pose: Pose }) {
  const main = player === 'blue' ? 'var(--team-blue)' : 'var(--team-red)';
  const light = player === 'blue' ? 'var(--team-blue-light)' : 'var(--team-red-light)';
  if (pose === 'ghost') {
    return (
      <g>
        <ellipse
          cx={0}
          cy={-46}
          rx={30}
          ry={40}
          fill={light}
          stroke={main}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
        <circle
          cx={0}
          cy={-92}
          r={20}
          fill={light}
          stroke={main}
          strokeWidth={2}
          strokeDasharray="5 4"
        />
      </g>
    );
  }
  if (pose === 'slide') {
    return (
      <g>
        <ellipse cx={0} cy={-22} rx={50} ry={22} fill={main} />
        <ellipse cx={4} cy={-16} rx={38} ry={13} fill="#fff" />
        <circle cx={40} cy={-34} r={16} fill={main} />
        <circle cx={46} cy={-38} r={4} fill="#fff" />
        <polygon points="56,-34 68,-30 56,-27" fill="var(--accent)" />
        {player === 'blue' ? (
          <rect
            x={22}
            y={-26}
            width={12}
            height={20}
            rx={3}
            fill={light}
            stroke={main}
            strokeWidth={2}
          />
        ) : (
          <g>
            <path d="M26,-44 Q40,-62 54,-44 Z" fill={light} stroke={main} strokeWidth={2} />
            <circle cx={40} cy={-58} r={5} fill={light} />
          </g>
        )}
      </g>
    );
  }
  const panic = pose === 'panic';
  const eyeR = panic ? 7 : 4.5;
  const wingUp = pose === 'win';
  const wingOut = pose === 'ready' || panic;
  return (
    <g transform={panic ? 'rotate(-8)' : undefined}>
      <ellipse cx={0} cy={-4} rx={26} ry={6} fill="rgba(11,46,69,0.25)" />
      {/* wings */}
      <ellipse
        cx={-34}
        cy={wingUp ? -84 : -48}
        rx={9}
        ry={24}
        fill={main}
        transform={`rotate(${wingUp ? 30 : wingOut ? 35 : 10} -34 ${wingUp ? -84 : -48})`}
      />
      <ellipse
        cx={34}
        cy={wingUp ? -84 : pose === 'think' ? -70 : -48}
        rx={9}
        ry={24}
        fill={main}
        transform={`rotate(${wingUp ? -30 : wingOut ? -35 : pose === 'think' ? -60 : -10} 34 ${wingUp ? -84 : pose === 'think' ? -70 : -48})`}
      />
      {/* body + belly */}
      <ellipse cx={0} cy={-46} rx={32} ry={40} fill={main} />
      <ellipse cx={0} cy={-40} rx={22} ry={30} fill="#fff" />
      {/* head */}
      <circle cx={0} cy={-90} r={22} fill={main} />
      <circle cx={-8} cy={-92} r={eyeR} fill="#fff" />
      <circle cx={8} cy={-92} r={eyeR} fill="#fff" />
      {pose !== 'blink' && (
        <>
          <circle cx={-8} cy={-92} r={eyeR / 2} fill="var(--text-900)" />
          <circle cx={8} cy={-92} r={eyeR / 2} fill="var(--text-900)" />
        </>
      )}
      <polygon points="-6,-84 6,-84 0,-76" fill="var(--accent)" />
      {/* feet */}
      <ellipse cx={-12} cy={-6} rx={10} ry={5} fill="var(--accent)" />
      <ellipse cx={12} cy={-6} rx={10} ry={5} fill="var(--accent)" />
      {/* accessory */}
      {player === 'blue' ? (
        <g>
          <rect
            x={-24}
            y={-74}
            width={48}
            height={10}
            rx={5}
            fill={light}
            stroke={main}
            strokeWidth={2}
          />
          <rect
            x={10}
            y={-68}
            width={10}
            height={24}
            rx={3}
            fill={light}
            stroke={main}
            strokeWidth={2}
          />
          <line x1={10} y1={-58} x2={20} y2={-58} stroke={main} strokeWidth={2} />
        </g>
      ) : (
        <g>
          <path d="M-22,-100 Q0,-130 22,-100 Z" fill={light} stroke={main} strokeWidth={2} />
          <rect
            x={-23}
            y={-104}
            width={46}
            height={8}
            rx={4}
            fill={light}
            stroke={main}
            strokeWidth={2}
          />
          <circle cx={0} cy={-122} r={7} fill={light} stroke={main} strokeWidth={2} />
        </g>
      )}
      {pose === 'think' && (
        <text x={30} y={-112} fontSize={22} fill="var(--text-500)">
          …
        </text>
      )}
    </g>
  );
}
