import { useEffect, useRef, useState } from 'react';
import { LEVELS, type LevelId } from '../../ai/levels';
import { coordName, idx, isTerminal, loserOf, type Player } from '../../engine';
import { current, slideMs, undoTarget, useGame } from '../../state/gameStore';
import { Board } from '../components/Board';
import { SceneBackground } from '../components/SceneBackground';
import { GhostMoves } from '../components/GhostLayer';
import { GhostArrows, GhostReplay } from '../components/GhostReplay';
import { useGhostFrame } from '../components/useGhostFrame';
import { ghostCrackSet, ghostFrameMoves } from '../components/ghostUtil';
import type { GameState, Move } from '../../engine';
import { IconButton } from '../components/IconButton';
import { MindPanel } from '../components/MindPanel';
import { Modal } from '../components/Modal';
import { Segmented } from '../components/Segmented';
import type { Pose, Species } from '../components/Penguin';
import { characterUrl } from '../components/characterArt';
import { assetUrl } from '../assets/manifest';
import { LEVEL_TEXT, S } from '../strings';

const tileName = (i: number, n: number) => coordName({ r: Math.floor(i / n), c: i % n });

/** The winner's level; two sides at the same level are told apart by colour. */
const arenaWinnerName = (w: Player, blue: LevelId, red: LevelId): string => {
  const t = LEVEL_TEXT[w === 'blue' ? blue : red];
  const side = blue === red ? ` (${w === 'blue' ? S.menu.arenaBlue : S.menu.arenaRed})` : '';
  return `${t.emoji} ${t.name}${side}`;
};

type EndPhase = 'none' | 'panic' | 'fall' | 'modal';
const PANIC_MS = 1400;
const FALL_MS = 900;

export function GameScreen() {
  const g = useGame();
  const s = current(g);
  const lastMove = g.moves.at(-1) ?? null;
  const terminal = isTerminal(s);
  const hotseat = g.opponent === 'hotseat';
  // The Fok level plays as a seal (red vs the player; either side in the arena).
  const species: Record<Player, Species> = {
    red: !hotseat && g.level === 'fok' ? 'seal' : 'penguin',
    blue: g.opponent === 'arena' && g.prefs.blueLevel === 'fok' ? 'seal' : 'penguin',
  };
  const arena = g.opponent === 'arena';
  const level = LEVELS[g.level];
  // The Mind Panel shows red's search only. In the arena blue thinks right after red moves,
  // so red's last result has to stay visible while blue is thinking.
  const panelThinking = g.thinking && s.toMove === 'red';
  const melt = !!s.cracked;
  const pending = !!s.meltPending && !terminal;

  // --- Melt mode: the chance event after every round ------------------------
  const { resolveMelt } = g;
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(resolveMelt, (lastMove ? slideMs(lastMove) : 0) + 450);
    return () => clearTimeout(t);
  }, [pending, resolveMelt, lastMove]);
  const lastMelt = g.melts.at(-1) ?? null;
  const freshMelt = lastMelt && lastMelt.ply === s.ply ? lastMelt : null;
  const cracksLeft = s.cracked
    ? s.cracked.reduce((a, c, i) => a + (c && !s.broken[i] ? 1 : 0), 0)
    : 0;

  // --- AI turn -----------------------------------------------------------
  const { runAI, thinking } = g;
  useEffect(() => {
    if (hotseat || terminal || pending || thinking) return;
    if (!arena && s.toMove !== 'red') return;
    // After a melt the board needs a moment before the AI starts.
    runAI(freshMelt ? 900 : lastMove ? slideMs(lastMove) : 0);
  }, [s, hotseat, arena, terminal, pending, thinking, runAI, lastMove, freshMelt]);

  // --- End sequence: panic → fall into the water → modal ------------------
  const [end, setEnd] = useState<{ ply: number; game: number; phase: EndPhase }>({
    ply: -1,
    game: -1,
    phase: 'none',
  });
  useEffect(() => {
    if (!terminal) return;
    const d = lastMove ? slideMs(lastMove) + 350 : 0;
    const key = { ply: s.ply, game: g.gameId };
    const ts = [
      setTimeout(() => setEnd({ ...key, phase: 'panic' }), d),
      setTimeout(() => setEnd({ ...key, phase: 'fall' }), d + PANIC_MS),
      setTimeout(() => setEnd({ ...key, phase: 'modal' }), d + PANIC_MS + FALL_MS),
    ];
    return () => ts.forEach(clearTimeout);
  }, [terminal, s.ply, g.gameId, lastMove]);
  const phase: EndPhase =
    terminal && end.ply === s.ply && end.game === g.gameId ? end.phase : 'none';
  const loser: Player | null = terminal ? loserOf(s) : null;

  // Arena: count each finished game once.
  const { recordArenaResult } = g;
  useEffect(() => {
    if (arena && terminal) recordArenaResult(loserOf(s) === 'blue' ? 'red' : 'blue', g.gameId);
  }, [arena, terminal, s, g.gameId, recordArenaResult]);

  // --- "Cold Feet": AI score drops by ≥ 8 in one move (max twice per game) ---
  const [bubble, setBubble] = useState<{ player: Player; text: string } | null>(null);
  // `seen`/`show` make the decision once per new AI move: StrictMode runs effects twice, and
  // undo shortens the history (the same drop must not be counted or shown again).
  const coldFeet = useRef({ game: -1, n: 0, seen: 0, show: false });
  useEffect(() => {
    const h = g.aiMoves;
    const cf = coldFeet.current;
    if (cf.game !== g.gameId)
      Object.assign(cf, { game: g.gameId, n: 0, seen: h.length, show: false });
    if (h.length !== cf.seen) {
      const drop = h.length > cf.seen && h.length >= 2;
      cf.show = drop && h[h.length - 2].value - h[h.length - 1].value >= 8 && cf.n < 2;
      if (cf.show) cf.n++;
      cf.seen = h.length;
    }
    if (cf.show) {
      const t0 = setTimeout(() => setBubble({ player: 'red', text: S.puns.coldFeet }), 0);
      const t1 = setTimeout(() => setBubble(null), 1500);
      return () => {
        clearTimeout(t0);
        clearTimeout(t1);
      };
    }
  }, [g.aiMoves, g.gameId]);

  const shownBubble =
    phase === 'panic' && loser
      ? { player: loser, text: S.puns.waddle }
      : phase === 'none'
        ? bubble
        : null;

  // --- Poses ---------------------------------------------------------------
  const poseFor = (p: Player): Pose => {
    if (terminal && phase !== 'none') {
      if (p === loser) return 'panic';
      return phase === 'modal' || phase === 'fall' ? 'win' : 'idle';
    }
    if (arena) return thinking && s.toMove === p ? 'think' : 'idle';
    if (p === 'red' && !hotseat) {
      if (thinking) return 'think';
      if ((g.aiMoves.at(-1)?.value ?? 0) >= 10) return 'smug';
      return 'idle';
    }
    return s.toMove === p && !terminal ? 'ready' : 'idle';
  };

  const interactive: Player | null =
    terminal || pending || arena ? null : hotseat ? s.toMove : s.toMove === 'blue' ? 'blue' : null;

  const turnText = terminal
    ? ''
    : pending
      ? S.game.melting
      : arena
        ? S.game.arenaTurn(
            LEVEL_TEXT[s.toMove === 'red' ? g.level : g.prefs.blueLevel].emoji +
              ' ' +
              LEVEL_TEXT[s.toMove === 'red' ? g.level : g.prefs.blueLevel].name,
          )
        : hotseat
          ? s.toMove === 'blue'
            ? S.game.blueTurn
            : S.game.redTurn
          : s.toMove === 'blue'
            ? S.game.yourTurn
            : S.game.aiThinking;
  const badge =
    species[s.toMove] === 'seal'
      ? characterUrl(s.toMove, 'seal')
      : assetUrl(s.toMove === 'blue' ? 'badge_turn_player' : 'badge_turn_ai');

  const totals = g.aiMoves.reduce(
    (a, r) => ({
      nodes: a.nodes + r.stats.nodes,
      pruned: a.pruned + r.stats.prunedChildren,
      depth: Math.max(a.depth, r.stats.depth),
    }),
    { nodes: 0, pruned: 0, depth: 0 },
  );

  // MCTS heat map: share of all playouts that went to each destination tile.
  const treeSearch = !!g.lastSearch && g.lastSearch.algorithm !== 'mcts';
  // The minimax comparison only makes sense for the deterministic alpha-beta family.
  const canCompare = treeSearch && g.lastSearch!.algorithm !== 'expectiminimax';
  const [showHeat, setShowHeat] = useState(false);
  const mctsRoot = g.lastSearch?.mcts;
  let heatMap: Map<number, number> | null = null;
  if (showHeat && mctsRoot && !panelThinking) {
    const total = mctsRoot.children.reduce((a, c) => a + c.visits, 0) || 1;
    heatMap = new Map(
      mctsRoot.children.map((c) => [idx(c.move.to.r, c.move.to.c, s.size), c.visits / total]),
    );
  }

  // Hovering a tree node previews it on the position the AI was thinking about.
  // It is tied to that position: when the tree unmounts under the mouse there is no
  // mouseleave, and the old moves must not be drawn on the next search's position.
  const [hovered, setHovered] = useState<{ moves: Move[]; root: GameState | null } | null>(null);
  const preview = hovered && hovered.root === g.lastSearchState ? hovered.moves : null;
  const previewRoot = preview && !panelThinking ? g.lastSearchState : null;

  // Layer 3: ghost replay of the real search before the AI's move.
  const ghost = g.ghost;
  const ghostFrame = useGhostFrame(ghost?.timeline ?? null, ghost?.key ?? null);
  const ghostMoves = ghostFrameMoves(ghost?.timeline ?? null, ghostFrame);

  return (
    <div className="screen game-screen">
      <SceneBackground scene="game" />
      <header className="top-bar hud">
        <div className="hud-status">
          <div className={`turn turn-${terminal ? 'none' : s.toMove}`} aria-live="polite">
            {badge ? <img src={badge} alt="" /> : <span className="badge-ph" />}
            <span className="turn-text">{turnText || '—'}</span>
            {(thinking || pending) && <span className="turn-pulse" aria-hidden />}
          </div>
          <div className="hud-chips">
            <div className="chip move-count">
              <span className="chip-label">{S.game.move}</span>
              <b className="mono">{s.ply}</b>
            </div>
            {!hotseat && !arena && (
              <div className="chip level-badge">
                <span aria-hidden>{LEVEL_TEXT[g.level].emoji}</span> {LEVEL_TEXT[g.level].name}
              </div>
            )}
            {arena && (
              <div className="chip arena-badge" aria-label={S.game.arenaScore}>
                <span className="team-blue-text">
                  {LEVEL_TEXT[g.prefs.blueLevel].name}
                  <b className="mono">{g.arenaScore.blue}</b>
                </span>
                <span className="arena-dash" aria-hidden>
                  :
                </span>
                <span className="team-red-text">
                  <b className="mono">{g.arenaScore.red}</b>
                  {LEVEL_TEXT[g.level].name}
                </span>
              </div>
            )}
            {melt && (
              <div className={`chip melt-badge${freshMelt ? ' fresh' : ''}`} title={S.howto.melt}>
                {freshMelt
                  ? S.game.melted(tileName(freshMelt.tile, s.size))
                  : S.game.cracksLeft(cracksLeft)}
              </div>
            )}
          </div>
        </div>
        <div className="hud-tools">
          <div className="toolbar" role="group" aria-label="Oyun">
            {level.undo && g.opponent === 'ai' && (
              <IconButton
                icon="icon_undo"
                label={S.game.undo}
                onClick={g.undo}
                disabled={undoTarget(g.history) <= 0}
              />
            )}
            <IconButton icon="icon_restart" label={S.game.restart} onClick={() => g.startGame()} />
            <IconButton icon="icon_home" label={S.game.menu} onClick={g.toMenu} />
          </div>
          <div className="toolbar" role="group" aria-label="Görünüm">
            {!hotseat && (
              <>
                <IconButton
                  icon="icon_brain"
                  label={S.game.mindPanel}
                  active={g.prefs.mindPanel}
                  onClick={() => g.togglePref('mindPanel')}
                />
                <IconButton
                  icon="icon_ghost"
                  label={S.game.ghosts}
                  active={g.prefs.ghosts}
                  onClick={() => g.togglePref('ghosts')}
                />
                {g.prefs.ghosts && (
                  <Segmented
                    size="sm"
                    label={S.game.ghostSpeed}
                    className="speed"
                    value={g.prefs.ghostSpeed}
                    onChange={g.setGhostSpeed}
                    options={(['slow', 'normal', 'fast'] as const).map((v) => ({
                      value: v,
                      label: S.game.speeds[v],
                    }))}
                  />
                )}
              </>
            )}
            <IconButton
              icon="icon_map"
              label={S.game.territory}
              active={g.prefs.territory}
              onClick={() => g.togglePref('territory')}
            />
          </div>
        </div>
      </header>

      <main className={`game-main${!hotseat && g.prefs.mindPanel ? ' with-panel' : ''}`}>
        <div className="board-stack">
          <Board
            key={g.gameId}
            className={previewRoot ? 'hidden' : ''}
            state={s}
            lastMove={lastMove}
            interactive={interactive}
            onMove={g.playMove}
            poses={{ blue: poseFor('blue'), red: poseFor('red') }}
            species={species}
            sinking={phase === 'fall' || phase === 'modal' ? loser : null}
            bubble={shownBubble}
            showTerritory={g.prefs.territory}
            meltTile={freshMelt?.tile ?? null}
            meltKey={g.melts.length}
            heat={heatMap ?? undefined}
            overlay={
              ghost ? (
                <GhostReplay
                  root={ghost.root}
                  timeline={ghost.timeline}
                  frame={ghostFrame}
                  species={species}
                />
              ) : undefined
            }
            topOverlay={
              ghost ? <GhostArrows timeline={ghost.timeline} frame={ghostFrame} /> : undefined
            }
            ghostCracks={ghost ? ghostCrackSet(ghost.root, ghostMoves) : undefined}
          />
          {previewRoot && preview && (
            <Board
              className="preview"
              state={previewRoot}
              lastMove={null}
              interactive={null}
              poses={{ blue: 'idle', red: 'think' }}
              species={species}
              overlay={<GhostMoves from={previewRoot} moves={preview} species={species} />}
              ghostCracks={ghostCrackSet(previewRoot, preview)}
            />
          )}
        </div>
        {!hotseat && g.prefs.mindPanel && (
          <MindPanel
            stats={g.lastSearch?.stats ?? null}
            value={g.lastSearch?.value ?? null}
            thinking={panelThinking}
            liveDepth={g.progress?.depth ?? null}
            showTT={level.tt && canCompare}
            history={g.aiMoves}
            compare={
              g.lastSearchState && g.lastSearch && canCompare
                ? {
                    state: g.lastSearchState,
                    // Minimax is exponential: compare at most 4 moves deep.
                    depth: Math.min(
                      level.algorithm === 'iterative' ? g.lastSearch.stats.depth : level.depth,
                      4,
                    ),
                    eval: level.eval,
                  }
                : null
            }
            algorithm={g.lastSearch?.algorithm ?? null}
            certain={g.lastSearch?.certain}
            mcts={g.lastSearch?.mcts ?? null}
            size={s.size}
            heat={showHeat}
            onHeat={setShowHeat}
            tree={
              g.lastSearch && treeSearch
                ? { key: g.aiMoves.length, trace: g.lastSearch.trace, played: g.lastSearch.move }
                : null
            }
            onPreview={(m) => setHovered(m && { moves: m, root: g.lastSearchState })}
          />
        )}
      </main>

      {phase === 'modal' && loser && (
        <EndModal
          loser={loser}
          hotseat={hotseat || arena}
          winnerName={
            arena
              ? arenaWinnerName(loser === 'blue' ? 'red' : 'blue', g.prefs.blueLevel, g.level)
              : null
          }
          sank={!!s.sunk}
          arena={arena}
          moves={s.ply}
          totals={totals}
          onAgain={() => g.startGame()}
          onMenu={g.toMenu}
        />
      )}
    </div>
  );
}

function EndModal(props: {
  loser: Player;
  hotseat: boolean;
  winnerName: string | null;
  sank: boolean;
  arena: boolean;
  moves: number;
  totals: { nodes: number; pruned: number; depth: number };
  onAgain: () => void;
  onMenu: () => void;
}) {
  const { loser, hotseat, moves, totals } = props;
  const w: Player = loser === 'blue' ? 'red' : 'blue';
  const playerWon = loser === 'red';
  const title = props.winnerName
    ? S.end.arenaWins(props.winnerName)
    : hotseat
      ? w === 'blue'
        ? S.end.blueWins
        : S.end.redWins
      : playerWon
        ? S.end.win
        : S.end.lose;
  const art = assetUrl(playerWon || hotseat ? 'title_win' : 'title_lose');
  const fmt = (n: number) => n.toLocaleString('tr-TR');
  const outcome = playerWon || hotseat ? 'win' : 'lose';
  const stats: [string, string][] = [[S.end.totalMoves, String(moves)]];
  if (!hotseat)
    stats.push(
      [S.end.totalNodes, fmt(totals.nodes)],
      [S.end.totalPruned, fmt(totals.pruned)],
      [S.end.maxDepth, String(totals.depth)],
    );
  return (
    <Modal label={title} size="narrow" className={`end-modal end-${outcome}`}>
      {outcome === 'win' ? (
        <div
          className={`end-ribbon${art ? ' has-art' : ''}`}
          style={art ? { backgroundImage: `url(${art})` } : undefined}
        >
          <h2 className="end-title">{title}</h2>
        </div>
      ) : (
        <>
          {art && <img className="end-art" src={art} alt="" />}
          <h2 className="end-title">{title}</h2>
        </>
      )}
      {props.sank && <p className="end-sub">{S.end.sank}</p>}
      {!hotseat && !playerWon && !props.sank && (
        <p className="end-sub" lang="en">
          {S.puns.slip}
        </p>
      )}
      <dl className="end-stats">
        {stats.map(([k, v]) => (
          <div key={k} className="end-stat">
            <dt>{k}</dt>
            <dd className="mono">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="modal-buttons">
        <button className="btn primary" onClick={props.onAgain}>
          {props.arena ? S.end.nextGame : S.end.again}
        </button>
        <button className="btn secondary" onClick={props.onMenu}>
          {S.end.changeLevel}
        </button>
      </div>
    </Modal>
  );
}
