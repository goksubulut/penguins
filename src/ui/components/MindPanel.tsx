// AI Mind Panel, layer 1 (section 8.1): counters, score gauge, "who's ahead" line.
// Layer 2 (search tree / MCTS root) and the minimax comparison follow below.
import { WIN } from '../../engine';
import type { AiMoveRecord } from '../../state/gameStore';
import type { SearchStats } from '../../ai/stats';
import { S } from '../strings';
import { CountUp } from './CountUp';
import { TreeView } from './TreeView';
import type { TraceEvent } from '../../ai/trace';
import type { Move } from '../../engine';
import { Icon } from './IconButton';
import { useState, type ReactNode } from 'react';
import { sameMove } from '../../ai/ordering';
import type { CompareSide } from '../../ai/ai.worker';
import type { EvalName } from '../../ai/evaluate';
import type { GameState } from '../../engine';
import { requestCompare } from '../../state/aiClient';
import type { AlgorithmUsed } from '../../ai/search';
import type { MctsChild } from '../../ai/mcts';
import { coordName } from '../../engine';
import { winChance } from '../strings';

const fmt = (n: number) => n.toLocaleString('tr-TR');
const fmtSec = (ms: number) =>
  (ms / 1000).toLocaleString('tr-TR', { maximumFractionDigits: ms < 100 ? 3 : 2 });

interface Props {
  stats: SearchStats | null;
  value: number | null;
  thinking: boolean;
  liveDepth: number | null;
  showTT: boolean;
  history: AiMoveRecord[];
  /** Position + settings for the "compare with minimax" button. */
  compare: { state: GameState; depth: number; eval: EvalName } | null;
  /** Summary trace of the last search + the move played (tree, layer 2). */
  tree: { key: number; trace: TraceEvent[]; played: Move | null } | null;
  onPreview: (moves: Move[] | null) => void;
  /** Expectiminimax: the result is certain whatever the melts do (shown as ±∞). */
  certain?: boolean;
  /** Which algorithm produced the last search. */
  algorithm: AlgorithmUsed | null;
  /** MCTS root statistics of the last search. */
  mcts: { winRate: number; children: MctsChild[] } | null;
  size: number;
  heat: boolean;
  onHeat: (on: boolean) => void;
}

export function MindPanel({
  stats,
  value,
  thinking,
  liveDepth,
  showTT,
  history,
  compare,
  tree,
  onPreview,
  algorithm,
  certain,
  mcts,
  size,
  heat,
  onHeat,
}: Props) {
  const isMcts = algorithm === 'mcts';
  const isExpecti = algorithm === 'expectiminimax';
  // Expectiminimax values are averages: a value near ±WIN can still be a mix, so only a
  // result the search proved certain (whatever the melts do) is shown as ±∞.
  const decisive = value !== null && (isExpecti ? !!certain : Math.abs(value) > WIN / 2);
  const mixed = isExpecti && value !== null && !decisive && Math.abs(value) > 100;
  const n0 = (n: number) => fmt(Math.round(n));
  const status = thinking ? 'thinking' : stats ? 'ready' : 'idle';
  return (
    <aside className="mind-panel" aria-label={S.mind.title}>
      <header className="mind-head">
        <h2>{S.mind.title}</h2>
        <span className={`mind-status ${status}`} aria-live="polite">
          <span className="mind-status-dot" aria-hidden />
          {thinking && liveDepth !== null ? (
            <span className="mono">d={liveDepth}</span>
          ) : thinking ? (
            '…'
          ) : null}
        </span>
      </header>
      {!stats && !thinking && <p className="mind-empty">{S.mind.waiting}</p>}
      {thinking && liveDepth !== null && (
        <p className="mind-live">
          <Icon name="icon_depth" size={16} /> {S.mind.depth(String(liveDepth))}…
        </p>
      )}
      {stats && isMcts && (
        <ul className="counters">
          <Stat icon="🎲" value={<CountUp value={stats.playouts} format={n0} />}>
            {S.mind.playouts('').trim()}
          </Stat>
          <Stat icon="icon_node" value={<CountUp value={stats.nodes} format={n0} />}>
            {S.mind.mctsNodes('').trim()}
          </Stat>
          <Stat icon="icon_depth" value={stats.depth}>
            {S.mind.mctsDepth('').trim()}
          </Stat>
          <Stat icon="icon_clock" value={<CountUp value={stats.timeMs} format={fmtSec} />}>
            sn
          </Stat>
        </ul>
      )}
      {stats && !isMcts && (
        <ul className="counters">
          <Stat icon="icon_node" value={<CountUp value={stats.nodes} format={n0} />}>
            {S.mind.nodes('').trim()}
          </Stat>
          <Stat icon="icon_scissors" value={<CountUp value={stats.prunedChildren} format={n0} />}>
            {S.mind.pruned('').trim()}
          </Stat>
          <Stat
            icon="icon_depth"
            value={<CountUp value={stats.depth} format={(n) => String(Math.round(n))} />}
          >
            {S.mind.depth('').trim()}
          </Stat>
          <Stat icon="icon_clock" value={<CountUp value={stats.timeMs} format={fmtSec} />}>
            sn
          </Stat>
          {isExpecti && (
            <Stat icon="🎲" value={<CountUp value={stats.chanceNodes} format={n0} />}>
              {S.mind.chanceNodes('').trim()}
            </Stat>
          )}
          {showTT && (
            <Stat icon="🧠" value={<CountUp value={stats.ttHits} format={n0} />}>
              {S.mind.ttHits('').trim()}
            </Stat>
          )}
        </ul>
      )}
      {value !== null && isMcts && mcts && (
        <div className="score">
          <span className="score-label">{S.mind.winChance}</span>
          <span
            className={`score-value ${mcts.winRate > 0.55 ? 'pos' : mcts.winRate < 0.45 ? 'neg' : ''}`}
          >
            %{Math.round(mcts.winRate * 100)}
          </span>
          <span className="score-comment">{S.mind.comment(value, false)}</span>
          <Gauge p={mcts.winRate} />
        </div>
      )}
      {value !== null && mixed && (
        <div className="score">
          <span className="score-label">{S.mind.winChance}</span>
          <span className={`score-value ${value > 0 ? 'pos' : 'neg'}`}>
            ≈%{Math.round(winChance(value) * 100)}
          </span>
          <span className="score-comment">{S.mind.expectNote}</span>
          <Gauge p={winChance(value)} />
        </div>
      )}
      {value !== null && !isMcts && !mixed && (
        <div className="score">
          <span className="score-label">{S.mind.score}</span>
          <span className={`score-value ${value > 0 ? 'pos' : value < 0 ? 'neg' : ''}`}>
            {decisive
              ? value > 0
                ? '+∞'
                : '−∞'
              : `${value > 0 ? '+' : ''}${Math.round(value * 10) / 10}`}
          </span>
          <span className="score-comment">{S.mind.comment(value, decisive)}</span>
        </div>
      )}
      {history.length > 1 && <ScoreLine history={history} />}
      {tree && stats && !thinking && (
        <TreeView
          key={tree.key}
          trace={tree.trace}
          played={tree.played}
          totalPruned={stats.prunedChildren}
          size={size}
          onPreview={onPreview}
        />
      )}
      {isMcts && mcts && stats && !thinking && (
        <MctsView
          key={stats.playouts}
          data={mcts}
          total={stats.playouts}
          heat={heat}
          onHeat={onHeat}
          onPreview={onPreview}
        />
      )}
      {compare && !thinking && <Compare key={compare.state.hash} {...compare} />}
    </aside>
  );
}

/** One counter: an icon (asset name or emoji), a big number and its caption. */
function Stat({ icon, value, children }: { icon: string; value: ReactNode; children: ReactNode }) {
  return (
    <li className="stat">
      <span className="stat-icon" aria-hidden>
        {icon.startsWith('icon_') ? <Icon name={icon} size={16} /> : icon}
      </span>
      <b className="stat-value">{value}</b>
      <span className="stat-label">{children}</span>
    </li>
  );
}

/** Win-chance meter: blue (player) on the left, red (AI) on the right. */
function Gauge({ p }: { p: number }) {
  return (
    <span className="gauge" aria-hidden>
      <span className="gauge-fill" style={{ width: `${Math.round(p * 100)}%` }} />
      <span className="gauge-mid" />
    </span>
  );
}

/** Slides 29–31: the root of the MCTS tree — N (playouts) and U/N (win rate) per move. */
function MctsView({
  data,
  total,
  heat,
  onHeat,
  onPreview,
}: {
  data: { winRate: number; children: MctsChild[] };
  total: number;
  heat: boolean;
  onHeat: (on: boolean) => void;
  onPreview: (moves: Move[] | null) => void;
}) {
  const rows = data.children.slice(0, 7);
  const maxN = Math.max(1, rows[0]?.visits ?? 1);
  return (
    <div className="mcts-view">
      <h3>{S.mind.mctsTitle}</h3>
      <ol className="mcts-rows">
        {rows.map((c, i) => (
          <li
            key={`${c.move.to.r},${c.move.to.c}`}
            className={i === 0 ? 'best' : ''}
            onMouseEnter={() => onPreview([c.move])}
            onMouseLeave={() => onPreview(null)}
          >
            <span className="mcts-move">
              {coordName(c.move.from)}→{coordName(c.move.to)}
            </span>
            <span className="bar-track">
              <span
                className={`bar ${i === 0 ? 'bar-ab' : 'bar-mm'}`}
                style={{ width: `${Math.max(2, (100 * c.visits) / maxN)}%` }}
              />
            </span>
            <span className="mcts-n">{fmt(c.visits)}</span>
            <span className="mcts-w">%{Math.round((100 * c.wins) / Math.max(1, c.visits))}</span>
          </li>
        ))}
      </ol>
      <p className="tree-note muted">{S.mind.mctsHint}</p>
      <p className="tree-note muted">
        {S.mind.mctsPick} ({fmt(total)} oyun)
      </p>
      <label className="mcts-heat">
        <input type="checkbox" checked={heat} onChange={(e) => onHeat(e.target.checked)} />{' '}
        {S.game.heat}
      </label>
    </div>
  );
}

function ScoreLine({ history }: { history: AiMoveRecord[] }) {
  const W = 260;
  const H = 64;
  const vals = history.map((h) => Math.max(-20, Math.min(20, h.value)));
  const xy = vals.map((v, i) => [(i / (vals.length - 1)) * W, H / 2 - (v / 20) * (H / 2 - 4)]);
  const pts = xy.map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <figure className="score-line-wrap">
      <figcaption>Kim önde?</figcaption>
      <svg
        className="score-line"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Kim önde?"
      >
        <defs>
          <linearGradient id="score-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--team-red)" stopOpacity="0.32" />
            <stop offset="0.5" stopColor="var(--team-red)" stopOpacity="0" />
            <stop offset="0.5" stopColor="var(--team-blue)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--team-blue)" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        <polygon points={`0,${H / 2} ${pts} ${W},${H / 2}`} fill="url(#score-area)" />
        <line
          x1={0}
          x2={W}
          y1={H / 2}
          y2={H / 2}
          stroke="var(--pruned)"
          strokeDasharray="3 4"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points={pts}
          fill="none"
          stroke="var(--team-red)"
          strokeWidth={2}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </figure>
  );
}

function Compare({
  state,
  depth,
  eval: evalName,
}: {
  state: GameState;
  depth: number;
  eval: EvalName;
}) {
  const [res, setRes] = useState<{ minimax: CompareSide; alphabeta: CompareSide } | 'busy' | null>(
    null,
  );
  if (res === null) {
    return (
      <button
        className="btn secondary compare-btn"
        onClick={() => {
          setRes('busy');
          void requestCompare(state, depth, evalName).then(setRes);
        }}
      >
        {S.mind.compare}
      </button>
    );
  }
  if (res === 'busy') return <p className="muted">{S.mind.comparing}</p>;
  const { minimax: mm, alphabeta: ab } = res;
  const pct = Math.round((100 * (mm.nodes - ab.nodes)) / Math.max(1, mm.nodes));
  return (
    <div className="compare">
      <p className="muted">{S.mind.compareDepth(depth)}</p>
      {[
        { label: S.mind.minimax, side: mm, cls: 'bar-mm' },
        { label: S.mind.alphabeta, side: ab, cls: 'bar-ab' },
      ].map(({ label, side, cls }) => (
        <div key={label} className="compare-row">
          <span>{label}</span>
          <div className="bar-track">
            <div
              className={`bar ${cls}`}
              style={{ width: `${Math.max(2, (100 * side.nodes) / mm.nodes)}%` }}
            />
          </div>
          <b>{fmt(side.nodes)}</b>
        </div>
      ))}
      <p className="compare-sentence">
        {sameMove(mm.move, ab.move) ? S.mind.sameMove(pct) : S.mind.sameValue(pct)}
      </p>
    </div>
  );
}
