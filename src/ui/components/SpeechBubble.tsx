// Small white speech bubble drawn above a penguin (section 13). Rendered in SVG units.
import { motion } from 'framer-motion';

export function SpeechBubble({ text }: { text: string }) {
  const w = Math.max(90, text.length * 10 + 28);
  return (
    <motion.g
      initial={{ opacity: 0, y: 10, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      style={{ pointerEvents: 'none' }}
    >
      <rect
        x={-w / 2}
        y={-178}
        width={w}
        height={36}
        rx={18}
        fill="#fff"
        stroke="var(--ice-300)"
        strokeWidth={2}
      />
      <polygon points="-8,-143 8,-143 0,-130" fill="#fff" />
      <text
        x={0}
        y={-154}
        textAnchor="middle"
        fontSize={17}
        fontFamily="var(--font-heading)"
        fill="var(--text-900)"
      >
        {text}
      </text>
    </motion.g>
  );
}
