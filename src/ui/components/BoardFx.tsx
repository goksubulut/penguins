// Board decorations: the 9-slice ice frame and the water splash (section 4.3).
import { motion } from 'framer-motion';
import { assetFrames, assetUrl } from '../assets/manifest';

/** Draws public/assets/tiles/board_frame as a 9-slice around a rectangle (SVG units). */
export function NineSliceFrame(props: {
  x: number;
  y: number;
  w: number;
  h: number;
  thickness: number;
}) {
  const url = assetUrl('board_frame');
  if (!url) return null;
  const SRC = 768; // source image size (import script output)
  const S = 150; // slice in source px (the frame's thickness in the image)
  const { x, y, w, h, thickness: T } = props;
  const cols = [
    { sx: 0, sw: S, dx: x, dw: T },
    { sx: S, sw: SRC - 2 * S, dx: x + T, dw: w - 2 * T },
    { sx: SRC - S, sw: S, dx: x + w - T, dw: T },
  ];
  const rows = [
    { sy: 0, sh: S, dy: y, dh: T },
    { sy: S, sh: SRC - 2 * S, dy: y + T, dh: h - 2 * T },
    { sy: SRC - S, sh: S, dy: y + h - T, dh: T },
  ];
  return (
    <g style={{ pointerEvents: 'none' }}>
      {rows.flatMap((r, ri) =>
        cols.map((c, ci) =>
          ri === 1 && ci === 1 ? null : (
            <svg
              key={`${ri}${ci}`}
              x={c.dx}
              y={r.dy}
              width={c.dw}
              height={r.dh}
              viewBox={`${c.sx} ${r.sy} ${c.sw} ${r.sh}`}
              preserveAspectRatio="none"
              overflow="hidden"
            >
              <image href={url} width={SRC} height={SRC} />
            </svg>
          ),
        ),
      )}
    </g>
  );
}

/** Water splash where a penguin falls in (fx_splash frames, or a ripple placeholder). */
export function Splash({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  const fr = assetFrames('fx_splash');
  const size = 192;
  const dur = 0.7;
  if (fr && 'frames' in fr) {
    const n = fr.frames.length;
    return (
      <g
        transform={`translate(${x - size / 2},${y - size * 0.62})`}
        style={{ pointerEvents: 'none' }}
      >
        {fr.frames.map((f, i) => (
          <motion.image
            key={f}
            href={f}
            width={size}
            height={size}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{
              delay: delay + (i * dur) / n,
              duration: dur / n + 0.02,
              times: [0, 0.01, 0.99, 1],
              ...(i === n - 1 ? { times: [0, 0.01, 0.5, 1], duration: 0.5 } : {}),
            }}
          />
        ))}
      </g>
    );
  }
  return (
    <g style={{ pointerEvents: 'none' }}>
      {[0, 0.15, 0.3].map((d) => (
        <motion.ellipse
          key={d}
          cx={x}
          cy={y}
          rx={20}
          ry={8}
          fill="none"
          stroke="var(--ice-100)"
          strokeWidth={4}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 2.2], opacity: [0.9, 0] }}
          transition={{ delay: delay + d, duration: 0.8 }}
        />
      ))}
    </g>
  );
}
