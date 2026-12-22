// AI Mind Panel, layer 1 (section 8.1): counters, score gauge, "who's ahead" line.
// The tree (layer 2) and the minimax comparison come in phases 5–6.
import { WIN } from '../../engine';
import type { AiMoveRecord } from '../../state/gameStore';
import type { SearchStats } from '../../ai/stats';
import { S } from '../strings';
import { CountUp } from './CountUp';
import { frameStyle } from './frameStyle';
import { assetUrl } from '../assets/manifest';
import { TreeView } from './TreeView';
import type { TraceEvent } from '../../ai/trace';
import type { Move } from '../../engine';
import { Icon } from './IconButton';
import { useState } from 'react';
import { sameMove } from '../../ai/ordering';
import type { CompareSide } from '../../ai/ai.worker';
import type { EvalName } from '../../ai/evaluate';
import type { GameState } from '../../engine';
import { requestCompare } from '../../state/aiClient';
import type { AlgorithmUsed } from '../../ai/search';
import type { MctsChild } from '../../ai/mcts';
import { coordName } from '../../engine';
import { winChance } from '../strings';

const panelFrame = assetUrl('panel_frame');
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
  mcts,
  size,
  heat,
  onHeat,
}: Props) {
  const isMcts = algorithm === 'mcts';
  const isExpecti = algorithm === 'expectiminimax';
  // Expectiminimax values are averages: only a value near ±WIN is a certain result.
  const decisive = value !== null && Math.abs(value) > (isExpecti ? WIN - 500 : WIN / 2);
  const mixed = isExpecti && value !== null && !decisive && Math.abs(value) > 100;
  return (
    <aside className="mind-panel" style={panelFrame ? frameStyle(panelFrame, 150, 36) : undefined}>
      <h2>{S.mind.title}</h2>
      {!stats && !thinking && <p className="muted">{S.mind.waiting}</p>}
      {thinking && liveDepth !== null && (
        <p className="muted">
          <Icon name="icon_depth" size={16} /> {S.mind.depth(String(liveDepth))}…
        </p>
      )}
      {stats && isMcts && (
        <ul className="counters">
          <li>
            🎲{' '}
            <b>
              <CountUp value={stats.playouts} format={(n) => fmt(Math.round(n))} />
            </b>{' '}
            {S.mind.playouts('').trim()}
          </li>
          <li>
            <Icon name="icon_node" size={18} />{' '}
            <b>
              <CountUp value={stats.nodes} format={(n) => fmt(Math.round(n))} />
            </b>{' '}
            {S.mind.mctsNodes('').trim()}
          </li>
          <li>
            <Icon name="icon_depth" size={18} /> <b>{stats.depth}</b> {S.mind.mctsDepth('').trim()}
          </li>
          <li>
            <Icon name="icon_clock" size={18} />{' '}
            <b>
              <CountUp value={stats.timeMs} format={fmtSec} />
            </b>{' '}
            sn
          </li>
        </ul>
      )}
      {stats && !isMcts && (
        <ul className="counters">
          <li>
            <Icon name="icon_node" size={18} />{' '}
            <b>
              <CountUp value={stats.nodes} format={(n) => fmt(Math.round(n))} />
            </b>{' '}
            {S.mind.nodes('').trim()}
          </li>
          <li>
            <Icon name="icon_scissors" size={18} />{' '}
            <b>
              <CountUp value={stats.prunedChildren} format={(n) => fmt(Math.round(n))} />
            </b>{' '}
            {S.mind.pruned('').trim()}
          </li>
          <li>
            <Icon name="icon_depth" size={18} />{' '}
            <b>
              <CountUp value={stats.depth} format={(n) => String(Math.round(n))} />
            </b>{' '}
            {S.mind.depth('').trim()}
          </li>
          <li>
            <Icon name="icon_clock" size={18} />{' '}
            <b>
              <CountUp value={stats.timeMs} format={fmtSec} />
            </b>{' '}
            sn
          </li>
          {isExpecti && (
            <li>
              🎲{' '}
              <b>
                <CountUp value={stats.chanceNodes} format={(n) => fmt(Math.round(n))} />
              </b>{' '}
              {S.mind.chanceNodes('').trim()}
            </li>
          )}
          {showTT && (
            <li>
              🧠{' '}
              <b>
                <CountUp value={stats.ttHits} format={(n) => fmt(Math.round(n))} />
              </b>{' '}
              {S.mind.ttHits('').trim()}
            </li>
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
        </div>
      )}
      {value !== null && mixed && (
        <div className="score">
          <span className="score-label">{S.mind.winChance}</span>
          <span className={`score-value ${value > 0 ? 'pos' : 'neg'}`}>
            ≈%{Math.round(winChance(value) * 100)}
          </span>
          <span className="score-comment">{S.mind.expectNote}</span>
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
      {history.length > 1 && <ScoreLine history={history} />}
      {compare && !thinking && <Compare key={compare.state.hash} {...compare} />}
    </aside>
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
  const H = 70;
  const vals = history.map((h) => Math.max(-20, Math.min(20, h.value)));
  const pts = vals.map(
    (v, i) => `${(i / (vals.length - 1)) * W},${H / 2 - (v / 20) * (H / 2 - 4)}`,
  );
  return (
    <svg className="score-line" viewBox={`0 0 ${W} ${H}`} aria-label="Kim önde?">
      <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="var(--pruned)" strokeDasharray="4 4" />
      <polyline points={pts.join(' ')} fill="none" stroke="var(--team-red)" strokeWidth={2.5} />
    </svg>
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
