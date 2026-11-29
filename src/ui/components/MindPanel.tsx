// AI Mind Panel, layer 1 (section 8.1): counters, score gauge, "who's ahead" line.
// The tree (layer 2) and the minimax comparison come in phases 5–6.
import { WIN } from '../../engine';
import type { AiMoveRecord } from '../../state/gameStore';
import type { SearchStats } from '../../ai/stats';
import { S } from '../strings';
import { Icon } from './IconButton';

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
}

export function MindPanel({ stats, value, thinking, liveDepth, showTT, history }: Props) {
  const decisive = value !== null && Math.abs(value) > WIN / 2;
  return (
    <aside className="mind-panel">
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
            <Icon name="icon_node" size={18} /> <b>{fmt(stats.nodes)}</b> {S.mind.nodes('').trim()}
          </li>
          <li>
            <Icon name="icon_scissors" size={18} /> <b>{fmt(stats.prunedChildren)}</b>{' '}
            {S.mind.pruned('').trim()}
          </li>
          <li>
            <Icon name="icon_depth" size={18} /> <b>{stats.depth}</b> {S.mind.depth('').trim()}
          </li>
          <li>
            <Icon name="icon_clock" size={18} /> <b>{fmtSec(stats.timeMs)}</b> sn
          </li>
          {showTT && (
            <li>
              🧠 <b>{fmt(stats.ttHits)}</b> {S.mind.ttHits('').trim()}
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
      {history.length > 1 && <ScoreLine history={history} />}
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
