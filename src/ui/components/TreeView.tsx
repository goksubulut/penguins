// AI Mind Panel, layer 2 (section 8.2): the root and the first two levels of the
// real search tree, drawn left → right. Visual language: section 4.8 (AIMA style).
import { motion } from 'framer-motion';
import { useState } from 'react';
import { sameMove } from '../../ai/ordering';
import type { TraceEvent } from '../../ai/trace';
import { buildTree, countSkipped, type TreeNode } from '../../ai/tree';
import { coordName, WIN, type Coord, type Move } from '../../engine';
import type { NodeKind } from '../../ai/trace';
import { assetUrl } from '../assets/manifest';
import { S } from '../strings';

const ROW = 40;
const W = 372;
const X_ROOT = 18;
const X1 = 56;
const X2 = 224;
const MAX_ROWS = 8;
/** Nodes appear one by one in search order over this many seconds. */
const REVEAL_S = 1;

const fmtValue = (v: number | null): string => {
  if (v === null) return '?';
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (Math.abs(v) > WIN / 2) return v > 0 ? '+∞' : '−∞';
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toLocaleString('tr-TR')}`;
};
const fmtAB = (v: number | null) => (v === null ? '' : fmtValue(v).replace('+', ''));
const moveName = (m: Move | null) => (m ? `${coordName(m.from)}→${coordName(m.to)}` : '');
/** Label of a tree node: its move, or for a chance outcome the tile that melted. */
const nodeName = (n: TreeNode, size: number) =>
  n.melt !== null
    ? S.mind.meltOutcome(coordName(tileCoord(n.melt, size)), n.p ?? 0)
    : moveName(n.move);
const tileCoord = (i: number, size: number): Coord => ({ r: Math.floor(i / size), c: i % size });

type Row =
  | { type: 'node'; node: TreeNode }
  | { type: 'pruned'; move: Move; order: number }
  | { type: 'more'; count: number };

interface Props {
  trace: TraceEvent[];
  /** The move the AI actually played (green path). */
  played: Move | null;
  totalPruned: number;
  /** Board size, to name the tiles of chance outcomes. */
  size: number;
  onPreview: (moves: Move[] | null) => void;
}

export function TreeView({ trace, played, totalPruned, size, onPreview }: Props) {
  const [{ root, steps }] = useState(() => buildTree(trace));
  const [selected, setSelected] = useState<number | null>(
    () => root?.children.find((c) => sameMove(c.move, played))?.id ?? null,
  );
  const [open1, setOpen1] = useState(false);
  const [open2, setOpen2] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  if (!root) return null;

  const delay = (order: number) => (order / Math.max(1, steps)) * REVEAL_S;
  const chosen = root.children.find((c) => sameMove(c.move, played)) ?? null;
  const sel = root.children.find((c) => c.id === selected) ?? null;

  // Level 1: the AI's options in search order (max 8 unless expanded).
  const rows1: Row[] = limit(
    root.children.map((node) => ({ type: 'node', node }) as Row),
    open1,
  );
  // Level 2: the player's replies to the selected option, then the pruned ones.
  const rows2: Row[] = sel
    ? limit(
        [
          ...sel.children.map((node) => ({ type: 'node', node }) as Row),
          ...sel.skipped.map(
            (move) => ({ type: 'pruned', move, order: sel.pruneOrder ?? 0 }) as Row,
          ),
        ],
        open2,
      )
    : [];

  const H = Math.max(rows1.length, rows2.length, 1) * ROW + 8;
  const y1 = (i: number) => 4 + i * ROW + ROW / 2;
  const rootY = y1((rows1.length - 1) / 2);
  const selIndex = rows1.findIndex((r) => r.type === 'node' && r.node.id === selected);
  const scissors = assetUrl('icon_scissors');

  return (
    <div className="tree-view">
      <h3>{S.mind.tree}</h3>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%">
        {/* edges root → level 1 */}
        {rows1.map((r, i) =>
          r.type === 'node' ? (
            <Edge
              key={`e1-${r.node.id}`}
              x1={X_ROOT + 14}
              y1={rootY}
              x2={X1 - 4}
              y2={y1(i)}
              best={r.node === chosen}
              delay={delay(r.node.order)}
            />
          ) : null,
        )}
        {/* edges selected → level 2 */}
        {sel &&
          selIndex >= 0 &&
          rows2.map((r, i) =>
            r.type === 'more' ? null : (
              <Edge
                key={`e2-${i}`}
                x1={X2 - 46}
                y1={y1(selIndex)}
                x2={X2 - 4}
                y2={y1(i)}
                best={sel === chosen && r.type === 'node' && sameMove(r.node.move, sel.bestMove)}
                pruned={r.type === 'pruned'}
                delay={delay(r.type === 'node' ? r.node.order : r.order)}
              />
            ),
          )}

        {/* root */}
        <NodeGlyph x={X_ROOT} y={rootY} kind={root.kind} leaf={false} active={false} best />
        <text x={X_ROOT} y={rootY + 26} className="tree-value" textAnchor="middle">
          {fmtValue(root.value)}
        </text>

        {rows1.map((r, i) => (
          <RowView
            key={rowKey(r, i)}
            row={r}
            size={size}
            x={X1}
            y={y1(i)}
            delay={r.type === 'node' ? delay(r.node.order) : REVEAL_S}
            best={r.type === 'node' && r.node === chosen}
            selected={r.type === 'node' && r.node.id === selected}
            hovered={r.type === 'node' && r.node.id === hover}
            scissors={scissors}
            onClick={() =>
              r.type === 'more'
                ? setOpen1(true)
                : r.type === 'node' && (setSelected(r.node.id), setOpen2(false))
            }
            onEnter={() => {
              if (r.type !== 'node') return;
              setHover(r.node.id);
              onPreview([r.node.move!]);
            }}
            onLeave={() => {
              setHover(null);
              onPreview(null);
            }}
          />
        ))}
        {rows2.map((r, i) => (
          <RowView
            key={`2-${rowKey(r, i)}`}
            row={r}
            size={size}
            x={X2}
            y={y1(i)}
            delay={
              r.type === 'node'
                ? delay(r.node.order)
                : r.type === 'pruned'
                  ? delay(r.order)
                  : REVEAL_S
            }
            best={sel === chosen && r.type === 'node' && sameMove(r.node.move, sel?.bestMove)}
            selected={false}
            hovered={r.type === 'node' && r.node.id === hover}
            scissors={scissors}
            onClick={() => r.type === 'more' && setOpen2(true)}
            onEnter={() => {
              if (r.type === 'more' || !sel) return;
              if (r.type === 'node') setHover(r.node.id);
              const second = r.type === 'node' ? r.node.move : r.move;
              onPreview(second ? [sel.move!, second] : [sel.move!]);
            }}
            onLeave={() => {
              setHover(null);
              onPreview(null);
            }}
          />
        ))}
      </svg>
      <p className="tree-note muted">{S.mind.treeHint}</p>
      {hasChance(root) && <p className="tree-note muted">◯ {S.mind.treeChance}</p>}
      <p className="tree-note muted">✂️ {S.mind.treePruned(countSkipped(root, 1), totalPruned)}</p>
    </div>
  );
}

const hasChance = (n: TreeNode): boolean => n.kind === 'CHANCE' || n.children.some(hasChance);

function limit(rows: Row[], open: boolean): Row[] {
  if (open || rows.length <= MAX_ROWS) return rows;
  return [...rows.slice(0, MAX_ROWS - 1), { type: 'more', count: rows.length - (MAX_ROWS - 1) }];
}

const rowKey = (r: Row, i: number) =>
  r.type === 'node' ? `n${r.node.id}` : r.type === 'pruned' ? `p${moveName(r.move)}` : `m${i}`;

function Edge(props: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  best?: boolean;
  pruned?: boolean;
  delay: number;
}) {
  const { x1, y1, x2, y2, best, pruned, delay } = props;
  const mx = (x1 + x2) / 2;
  const d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  return (
    <motion.path
      d={d}
      fill="none"
      strokeDasharray={pruned ? '4 4' : undefined}
      initial={{ opacity: 0, stroke: 'var(--tree-edge)', strokeWidth: 1.5 }}
      animate={{
        opacity: 1,
        stroke: best ? 'var(--best-path)' : pruned ? 'var(--pruned)' : 'var(--tree-edge)',
        strokeWidth: best ? 4 : 1.5,
      }}
      transition={{
        opacity: { delay, duration: 0.15 },
        stroke: { delay: best ? REVEAL_S + 0.1 : delay, duration: 0.3 },
        strokeWidth: { delay: best ? REVEAL_S + 0.1 : delay, duration: 0.3 },
      }}
    />
  );
}

function NodeGlyph(props: {
  x: number;
  y: number;
  kind: NodeKind;
  leaf: boolean;
  active: boolean;
  best?: boolean;
  pruned?: boolean;
}) {
  const { x, y, kind, leaf, active, pruned } = props;
  const stroke = pruned
    ? 'var(--pruned)'
    : active
      ? 'var(--accent)'
      : kind === 'MAX'
        ? 'var(--team-red)'
        : kind === 'CHANCE'
          ? 'var(--ink-500, #5b6b7a)'
          : 'var(--team-blue)';
  const sw = active ? 4 : 2.5;
  const fill = pruned ? 'none' : 'var(--tree-node-fill)';
  const dash = pruned ? '3 3' : undefined;
  if (leaf)
    return (
      <rect
        x={x - 10}
        y={y - 10}
        width={20}
        height={20}
        rx={3}
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
        strokeDasharray={dash}
      />
    );
  // Slide 32: chance nodes are circles.
  if (kind === 'CHANCE')
    return <circle cx={x} cy={y} r={11} fill={fill} stroke={stroke} strokeWidth={sw} />;
  // MAX △ (AI's turn), MIN ▽ (player's turn)
  const pts =
    kind === 'MAX'
      ? `${x},${y - 11} ${x + 12},${y + 9} ${x - 12},${y + 9}`
      : `${x - 12},${y - 9} ${x + 12},${y - 9} ${x},${y + 11}`;
  return (
    <polygon
      points={pts}
      fill={fill}
      stroke={stroke}
      strokeWidth={sw}
      strokeLinejoin="round"
      strokeDasharray={dash}
    />
  );
}

function RowView(props: {
  row: Row;
  size: number;
  x: number;
  y: number;
  delay: number;
  best: boolean;
  selected: boolean;
  hovered: boolean;
  scissors: string | null;
  onClick: () => void;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const { row, x, y, delay, best, selected, hovered, scissors } = props;
  const common = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { delay, duration: 0.2 },
    onClick: props.onClick,
    onMouseEnter: props.onEnter,
    onMouseLeave: props.onLeave,
    style: { cursor: 'pointer' },
  };
  if (row.type === 'more') {
    return (
      <motion.g {...common}>
        <rect
          x={x - 12}
          y={y - 14}
          width={128}
          height={28}
          rx={8}
          fill="var(--tree-chip-fill)"
          stroke="var(--tree-chip-stroke)"
        />
        <text x={x + 52} y={y + 5} textAnchor="middle" className="tree-label">
          {S.mind.treeMore(row.count)}
        </text>
      </motion.g>
    );
  }
  if (row.type === 'pruned') {
    return (
      <motion.g {...common}>
        <NodeGlyph x={x} y={y} kind="MAX" leaf={false} active={false} pruned />
        <text x={x + 18} y={y + 5} className="tree-label pruned">
          {moveName(row.move)}
        </text>
        {scissors ? (
          <image href={scissors} x={x + 100} y={y - 9} width={18} height={18} opacity={0.6} />
        ) : (
          <text x={x + 102} y={y + 6} fontSize={15}>
            ✂️
          </text>
        )}
      </motion.g>
    );
  }
  const n = row.node;
  const leaf = n.reason !== null;
  return (
    <motion.g {...common}>
      {(selected || hovered) && (
        <rect
          x={x - 16}
          y={y - 18}
          width={148}
          height={36}
          rx={9}
          fill="var(--accent)"
          opacity={hovered ? 0.35 : 0.2}
        />
      )}
      <NodeGlyph x={x} y={y} kind={n.kind} leaf={leaf} active={hovered} best={best} />
      <text x={x + 18} y={y - 1} className={`tree-label${best ? ' best' : ''}`}>
        {nodeName(n, props.size)}
      </text>
      <text x={x + 18} y={y + 12} className="tree-ab">
        {n.reason === 'tt'
          ? S.mind.treeTT
          : n.kind === 'CHANCE'
            ? S.mind.treeAverage
            : n.alpha !== null
              ? `α=${fmtAB(n.alpha)} β=${fmtAB(n.beta)}`
              : ''}
      </text>
      <text x={x + 128} y={y + 5} textAnchor="end" className={`tree-value${best ? ' best' : ''}`}>
        {fmtValue(n.value)}
      </text>
    </motion.g>
  );
}
