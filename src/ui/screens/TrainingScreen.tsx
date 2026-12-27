// Training Mode (section 8.5): alpha-beta step by step on a 4×4 board.
import { useEffect, useMemo, useState } from 'react';
import { buildTree } from '../../ai/tree';
import { isTerminal, type Player } from '../../engine';
import { useGame } from '../../state/gameStore';
import { boundsOf, explain } from '../../training/explain';
import { TRAINING_POSITIONS } from '../../training/positions';
import { pathsFromRoot, snapshotAt, stateAt } from '../../training/replay';
import { runTraining, type Algorithm } from '../../training/run';
import { Board } from '../components/Board';
import { SceneBackground } from '../components/SceneBackground';
import { IconButton } from '../components/IconButton';
import { Segmented } from '../components/Segmented';
import { TrainingTree } from '../components/TrainingTree';
import { controlOwnsKey } from '../keys';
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
  const bounds = useMemo(() => boundsOf(run.events), [run]);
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
      // Without this ←/→ on the scrubber stepped twice and Space on a button toggled play.
      if (controlOwnsKey(e.target, e.key)) return;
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
        boundOf: (id) => bounds.get(id),
      })
    : '';

  return (
    <div className="screen training-screen">
      <SceneBackground scene="game" />
      <header className="top-bar training-bar">
        <div className="training-heading">
          <IconButton icon="icon_home" label={T.back} onClick={() => setScreen('menu')} />
          <div>
            <p className="bar-eyebrow" lang="en">
              {S.menu.kicker}
            </p>
            <h2 className="training-title">{T.title}</h2>
          </div>
        </div>
        <div className="training-controls">
          <label className="field">
            <span className="seg-caption">{T.position}</span>
            <span className="select-wrap">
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
            </span>
          </label>
          <Segmented
            caption
            size="sm"
            label={T.depth}
            value={settings.depth}
            onChange={(d) => change({ depth: d })}
            options={([2, 3] as const).map((d) => ({ value: d, label: String(d) }))}
          />
          <Segmented
            caption
            size="sm"
            label={T.algorithm}
            value={settings.algo}
            onChange={(a) => change({ algo: a })}
            options={(['minimax', 'alphabeta'] as const).map((a) => ({ value: a, label: T[a] }))}
          />
          <label className={`field check${settings.algo === 'minimax' ? ' disabled' : ''}`}>
            <input
              type="checkbox"
              className="switch"
              checked={settings.ordering}
              disabled={settings.algo === 'minimax'}
              onChange={(e) => change({ ordering: e.target.checked })}
            />
            <span>{T.ordering}</span>
          </label>
        </div>
      </header>

      <main className="training-main">
        <section className="training-left">
          <div className="training-desc">
            <span className="section-label">{pos.name}</span>
            <p>{pos.description}</p>
          </div>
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
            <p>{sentence}</p>
          </div>
          <div className="counter-strip">
            <span className="chip">{T.visited(snap.visited, run.stats.nodes)}</span>
            <span className="chip chip-pruned">{T.pruned(snap.prunedCount)}</span>
            <span className="counter-compare">{T.compare(counts.mm, counts.ab)}</span>
          </div>
          {run.overflow && <p className="warning">{T.overflow}</p>}
        </section>
      </main>

      <footer className="control-bar">
        <div className="toolbar transport" role="group" aria-label={T.play}>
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
        </div>
        <Segmented
          caption
          size="sm"
          label={`${T.speed} (${T.perSec})`}
          value={speed}
          onChange={setSpeed}
          options={SPEEDS.map((v, i) => ({ value: v, label: T.speeds[i] }))}
        />
        <input
          className="scrubber"
          type="range"
          min={0}
          max={last}
          value={step}
          style={{ ['--p' as string]: `${last > 0 ? (100 * step) / last : 0}%` }}
          onChange={(e) => (setStep(Number(e.target.value)), setPlaying(false))}
          aria-label={T.event(step + 1, total)}
        />
        <span className="step-count mono">{T.event(step + 1, total)}</span>
        <span className="keys">{T.keys}</span>
      </footer>
    </div>
  );
}
