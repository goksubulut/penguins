// Training Mode tree (section 8.5): the whole tree, layered, children left → right in
// generation order. Unvisited nodes are faint, the active node has a yellow frame,
// pruned (never generated) children are dashed faint boxes.
import { useEffect, useMemo, useRef } from 'react';
import type { TraceEvent } from '../../ai/trace';
import { buildTree } from '../../ai/tree';
import { sameMove } from '../../ai/ordering';
import { coordName, WIN } from '../../engine';
import type { Snapshot } from '../../training/replay';
import { layoutTree, type LayoutNode } from '../../training/treeLayout';
import { assetUrl } from '../assets/manifest';

const ROW = 110;

const fmt = (v: number | null) => {
  if (v === null) return '';
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (Math.abs(v) > WIN / 2) return v > 0 ? '+∞' : '−∞';
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`;
};

export function TrainingTree({
  events,
  snap,
  finished,
}: {
  events: TraceEvent[];
  snap: Snapshot;
  finished: boolean;
}) {
  const layout = useMemo(() => layoutTree(events, { rowGap: ROW }), [events]);
  const full = useMemo(() => buildTree(events), [events]);
  const byKey = useMemo(() => new Map(layout.nodes.map((n) => [n.key, n])), [layout]);
  const small = layout.leafGap >= 40;
  const scroller = useRef<HTMLDivElement>(null);
  const scissors = assetUrl('icon_scissors');

  // Best path (green) once the search has finished.
  const best = useMemo(() => {
    const keys = new Set<string>();
    if (!finished || !full.root) return keys;
    let n = full.root;
    keys.add(`n${n.id}`);
    while (n.bestMove) {
      const next = n.children.find((c) => sameMove(c.move, n.bestMove));
      if (!next) break;
      keys.add(`n${next.id}`);
      n = next;
    }
    return keys;
  }, [finished, full]);

  // Keep the active node in view.
  const active = layout.nodes.find((n) => n.id === snap.activeId);
  useEffect(() => {
    const el = scroller.current;
    if (!el || !active) return;
    const target = active.x - el.clientWidth / 2;
    if (Math.abs(el.scrollLeft - target) > el.clientWidth / 3)
      el.scrollTo({ left: target, behavior: 'smooth' });
  }, [active]);

  const statusOf = (n: LayoutNode) => {
    if (n.id === null) return snap.prunedRevealed.has(n.prunedKey!) ? 'pruned' : 'unvisited';
    return snap.nodes.get(n.id)?.status ?? 'unvisited';
  };

  return (
    <div className="training-tree" ref={scroller}>
      <svg width={Math.max(layout.width, 300)} height={layout.height}>
        {layout.nodes.map((n) => {
          if (!n.parentKey) return null;
          const p = byKey.get(n.parentKey)!;
          const st = statusOf(n);
          const isBest = best.has(n.key) && best.has(p.key);
          return (
            <g key={`e-${n.key}`}>
              <line
                x1={p.x}
                y1={p.y + 14}
                x2={n.x}
                y2={n.y - 14}
                stroke={
                  isBest
                    ? 'var(--best-path)'
                    : st === 'pruned'
                      ? 'var(--pruned)'
                      : 'var(--tree-line)'
                }
                strokeWidth={isBest ? 4 : 1.5}
                strokeDasharray={st === 'pruned' ? '5 5' : undefined}
                opacity={st === 'unvisited' ? 0.18 : 1}
              />
              {st === 'pruned' &&
                (scissors ? (
                  <image
                    href={scissors}
                    x={(p.x + n.x) / 2 - 9}
                    y={(p.y + n.y) / 2 - 9}
                    width={18}
                    height={18}
                  />
                ) : (
                  <text
                    x={(p.x + n.x) / 2}
                    y={(p.y + n.y) / 2 + 5}
                    textAnchor="middle"
                    fontSize={14}
                  >
                    ✂️
                  </text>
                ))}
              {small && n.move && (
                <text
                  x={n.x}
                  y={n.y - 22}
                  textAnchor="middle"
                  className="tt-move"
                  opacity={st === 'unvisited' ? 0.35 : 1}
                >
                  {coordName(n.move.to)}
                </text>
              )}
            </g>
          );
        })}
        {layout.nodes.map((n) => {
          const st = statusOf(n);
          const view = n.id !== null ? snap.nodes.get(n.id) : undefined;
          const isActive = n.id === snap.activeId;
          const leaf = n.id !== null && full.nodes.get(n.id)!.reason !== null;
          const color = n.kind === 'MAX' ? 'var(--team-red)' : 'var(--team-blue)';
          const stroke = st === 'pruned' ? 'var(--pruned)' : isActive ? 'var(--accent)' : color;
          const dash = st === 'pruned' ? '4 3' : undefined;
          const op = st === 'unvisited' ? 0.25 : 1;
          const sw = isActive ? 5 : 2.5;
          const shape =
            st === 'pruned' || leaf ? (
              <rect
                x={n.x - 13}
                y={n.y - 13}
                width={26}
                height={26}
                rx={4}
                fill={st === 'pruned' ? 'none' : 'var(--tree-node-fill)'}
                stroke={stroke}
                strokeWidth={sw}
                strokeDasharray={dash}
              />
            ) : n.kind === 'MAX' ? (
              <polygon
                points={`${n.x},${n.y - 15} ${n.x + 16},${n.y + 12} ${n.x - 16},${n.y + 12}`}
                fill="var(--tree-node-fill)"
                stroke={stroke}
                strokeWidth={sw}
                strokeLinejoin="round"
              />
            ) : (
              <polygon
                points={`${n.x - 16},${n.y - 12} ${n.x + 16},${n.y - 12} ${n.x},${n.y + 15}`}
                fill="var(--tree-node-fill)"
                stroke={stroke}
                strokeWidth={sw}
                strokeLinejoin="round"
              />
            );
          return (
            <g key={n.key} opacity={op}>
              {isActive && <circle cx={n.x} cy={n.y} r={26} fill="var(--accent)" opacity={0.35} />}
              {shape}
              {view && view.value !== null && (
                <text
                  x={n.x}
                  y={n.y + (leaf ? 5 : 32)}
                  textAnchor="middle"
                  className={`tt-value${st === 'done' ? ' done' : ''}${best.has(n.key) ? ' best' : ''}`}
                >
                  {fmt(view.value)}
                </text>
              )}
              {view && st === 'open' && view.alpha !== null && (
                <g>
                  <rect
                    x={n.x + 20}
                    y={n.y - 30}
                    width={84}
                    height={18}
                    rx={9}
                    fill="var(--tree-chip-fill)"
                    stroke="var(--tree-chip-stroke)"
                  />
                  <text x={n.x + 62} y={n.y - 17} textAnchor="middle" className="tt-ab">
                    α={fmt(view.alpha)} β={fmt(view.beta)}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
