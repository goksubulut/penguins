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
}: Props) {
  const decisive = value !== null && Math.abs(value) > WIN / 2;
  return (
    <aside className="mind-panel" style={panelFrame ? frameStyle(panelFrame, 150, 36) : undefined}>
      <h2>{S.mind.title}</h2>
      {!stats && !thinking && <p className="muted">{S.mind.waiting}</p>}
      {thinking && liveDepth !== null && (
        <p className="muted">
          <Icon name="icon_depth" size={16} /> {S.mind.depth(String(liveDepth))}…
        </p>
      )}
      {stats && (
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
      {value !== null && (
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
          onPreview={onPreview}
        />
      )}
      {history.length > 1 && <ScoreLine history={history} />}
      {compare && !thinking && <Compare key={compare.state.hash} {...compare} />}
    </aside>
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
