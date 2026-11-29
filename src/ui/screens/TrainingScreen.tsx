// Training Mode (section 8.5): alpha-beta step by step on a 4×4 board.
import { useEffect, useMemo, useState } from 'react';
import { buildTree } from '../../ai/tree';
import { isTerminal, type Player } from '../../engine';
import { useGame } from '../../state/gameStore';
import { explain } from '../../training/explain';
import { TRAINING_POSITIONS } from '../../training/positions';
import { pathsFromRoot, snapshotAt, stateAt } from '../../training/replay';
import { runTraining, type Algorithm } from '../../training/run';
import { Board } from '../components/Board';
import { SceneBackground } from '../components/SceneBackground';
import { IconButton } from '../components/IconButton';
import { TrainingTree } from '../components/TrainingTree';
import { S } from '../strings';

const SPEEDS = [0.5, 1, 2];

interface Settings {
  posId: string;
  depth: 2 | 3;
  algo: Algorithm;
  ordering: boolean;
}

export function TrainingScreen() {
  const setScreen = useGame((s) => s.setScreen);
  const T = S.training;
  const [settings, setSettings] = useState<Settings>({
    posId: 'slide11',
    depth: 2,
    algo: 'alphabeta',
    ordering: false,
  });
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const change = (patch: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setStep(0);
    setPlaying(false);
  };

  const pos = TRAINING_POSITIONS.find((p) => p.id === settings.posId)!;
  const run = useMemo(
    () => runTraining(pos.state, settings.algo, settings.depth, settings.ordering),
    [pos, settings.algo, settings.depth, settings.ordering],
  );
  // Same position with both algorithms, for the counter strip.
  const counts = useMemo(
    () => ({
      mm: runTraining(pos.state, 'minimax', settings.depth, false).stats.nodes,
      ab: runTraining(pos.state, 'alphabeta', settings.depth, settings.ordering).stats.nodes,
    }),
    [pos, settings.depth, settings.ordering],
  );
  const total = run.events.length;
  const last = total - 1;
  const snap = useMemo(() => snapshotAt(run.events, step), [run, step]);
  const { nodes } = useMemo(() => buildTree(run.events), [run]);
  const paths = useMemo(() => pathsFromRoot(run.events), [run]);

  // ▶ Play
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setStep((i) => {
        if (i >= last) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 1000 / speed);
    return () => clearInterval(t);
  }, [playing, speed, last]);

  // Keyboard: → step, ← back, space play/pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setStep((i) => Math.min(last, i + 1));
      else if (e.key === 'ArrowLeft') setStep((i) => Math.max(0, i - 1));
      else if (e.key === 'Home') setStep(0);
      else if (e.key === 'End') setStep(last);
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last]);

  // Board: the position of the node the current event belongs to.
  const path = paths.get(snap.activeId) ?? [];
  const boardState = stateAt(pos.state, path);
  const lastMove = path.at(-1) ?? null;
  const terminal = isTerminal(boardState);
  const poseFor = (p: Player) =>
    terminal
      ? boardState.toMove === p
        ? 'panic'
        : 'win'
      : boardState.toMove === p
        ? 'ready'
        : 'idle';

  const event = run.events[step];
  const sentence = event
    ? explain(event, {
        kindOf: (id) => nodes.get(id)!.kind,
        moveOf: (id) => nodes.get(id)!.move,
        isRoot: (id) => nodes.get(id)!.depth === 0,
      })
    : '';

  return (
    <div className="screen training-screen">
      <SceneBackground scene="game" />
      <header className="top-bar">
        <h2 className="training-title">{T.title}</h2>
        <label className="field">
          {T.position}
          <select
            value={settings.posId}
            onChange={(e) => {
              const p = TRAINING_POSITIONS.find((x) => x.id === e.target.value)!;
              change({ posId: p.id, depth: p.depth });
            }}
          >
            {TRAINING_POSITIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="segmented small" role="group" aria-label={T.depth}>
          <span className="seg-label">{T.depth}</span>
          {([2, 3] as const).map((d) => (
            <button
              key={d}
              className={settings.depth === d ? 'on' : ''}
              onClick={() => change({ depth: d })}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="segmented small" role="group" aria-label={T.algorithm}>
          {(['minimax', 'alphabeta'] as const).map((a) => (
            <button
              key={a}
              className={settings.algo === a ? 'on' : ''}
              onClick={() => change({ algo: a })}
            >
              {T[a]}
            </button>
          ))}
        </div>
        <label className={`field check${settings.algo === 'minimax' ? ' disabled' : ''}`}>
          <input
            type="checkbox"
            checked={settings.ordering}
            disabled={settings.algo === 'minimax'}
            onChange={(e) => change({ ordering: e.target.checked })}
          />
          {T.ordering}
        </label>
        <div className="spacer" />
        <IconButton icon="icon_home" label={T.back} onClick={() => setScreen('menu')} />
      </header>

      <main className="training-main">
        <section className="training-left">
          <p className="training-desc">{pos.description}</p>
          <Board
            state={boardState}
            lastMove={lastMove}
            interactive={null}
            poses={{ blue: poseFor('blue'), red: poseFor('red') }}
          />
        </section>
        <section className="training-right">
          <TrainingTree events={run.events} snap={snap} finished={step === last} />
          <div className="explain-box" aria-live="polite">
            {sentence}
          </div>
          <div className="counter-strip">
            <span>{T.visited(snap.visited, run.stats.nodes)}</span>
            <span>{T.pruned(snap.prunedCount)}</span>
            <span className="muted">{T.compare(counts.mm, counts.ab)}</span>
          </div>
          {run.overflow && <p className="warning">{T.overflow}</p>}
        </section>
      </main>

      <footer className="control-bar">
        <IconButton
          icon="icon_rewind"
          label={T.rewind}
          onClick={() => (setStep(0), setPlaying(false))}
          disabled={step === 0}
        />
        <IconButton
          icon="icon_step_back"
          label={T.stepBack}
          onClick={() => setStep((i) => Math.max(0, i - 1))}
          disabled={step === 0}
        />
        <IconButton
          icon={playing ? 'icon_pause' : 'icon_play'}
          label={playing ? T.pause : T.play}
          onClick={() => (step >= last ? (setStep(0), setPlaying(true)) : setPlaying((p) => !p))}
          active={playing}
        />
        <IconButton
          icon="icon_step"
          label={T.step}
          onClick={() => setStep((i) => Math.min(last, i + 1))}
          disabled={step >= last}
        />
        <div className="segmented small" role="group" aria-label={T.speed}>
          <span className="seg-label">{T.speed}</span>
          {SPEEDS.map((v, i) => (
            <button key={v} className={speed === v ? 'on' : ''} onClick={() => setSpeed(v)}>
              {T.speeds[i]}
            </button>
          ))}
          <span className="seg-label">{T.perSec}</span>
        </div>
        <input
          className="scrubber"
          type="range"
          min={0}
          max={last}
          value={step}
          onChange={(e) => (setStep(Number(e.target.value)), setPlaying(false))}
          aria-label={T.event(step + 1, total)}
        />
        <span className="step-count">{T.event(step + 1, total)}</span>
        <span className="muted keys">{T.keys}</span>
      </footer>
    </div>
  );
}
