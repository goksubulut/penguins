// Main menu (section 3.1) — editorial layout: typographic cover on the left,
// the selected opponent as the "cover star" on the right.
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { LEVEL_ORDER, type LevelId } from '../../ai/levels';
import { BOARD_SIZES, useGame, type GameMode } from '../../state/gameStore';
import { assetUrl } from '../assets/manifest';
import { Modal } from '../components/Modal';
import { SceneBackground } from '../components/SceneBackground';
import { GAME_NAME, LEVEL_MELT_ALGO, LEVEL_TEXT, S } from '../strings';

const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');

export function MenuScreen() {
  const { level, setLevel, first, setFirst, startGame, setScreen, prefs, setPref } = useGame();
  const [howto, setHowto] = useState(false);
  const [arena, setArena] = useState(false);
  const melt = prefs.mode === 'melt';
  const [title1, ...rest] = GAME_NAME.split(' ');
  const art = assetUrl(`card_level_${level}`);
  const t = LEVEL_TEXT[level];

  return (
    <div className="screen menu-screen">
      <SceneBackground scene="menu" />
      <div className="menu-veil" aria-hidden />

      <header className="masthead">
        <span className="kicker" lang="en">
          {S.menu.kicker}
        </span>
        <nav className="masthead-links">
          <button onClick={() => setHowto(true)}>{S.menu.howto}</button>
          <button onClick={() => setArena(true)}>{S.menu.arena} →</button>
          <button onClick={() => setScreen('training')}>{S.menu.training} →</button>
        </nav>
      </header>

      <main className="cover">
        <section className="cover-text">
          <p className="eyebrow">{S.menu.eyebrow}</p>
          <h1 className="cover-title">
            <span>{title1}</span>
            <em>{rest.join(' ')}</em>
          </h1>
          <p className="deck">{S.menu.deck}</p>

          <div className="levels" role="radiogroup" aria-label={S.menu.chooseLevel}>
            <p className="section-label">{S.menu.chooseLevel}</p>
            {LEVEL_ORDER.map((id, i) => (
              <button
                key={id}
                role="radio"
                aria-checked={level === id}
                className={`level-row${level === id ? ' selected' : ''}`}
                onClick={() => setLevel(id)}
              >
                <span className="level-no">0{i + 1}</span>
                <span className="level-name">{LEVEL_TEXT[id].name}</span>
                <span className="level-algo">
                  {melt ? LEVEL_MELT_ALGO[id] : LEVEL_TEXT[id].algo}
                </span>
              </button>
            ))}
          </div>

          <div className="game-options">
            <div className="pill-group" role="radiogroup" aria-label={S.menu.mode}>
              <span className="section-label">{S.menu.mode}</span>
              {(['classic', 'melt'] as GameMode[]).map((m) => (
                <button
                  key={m}
                  role="radio"
                  aria-checked={prefs.mode === m}
                  title={S.menu.modeHint[m]}
                  className={prefs.mode === m ? 'on' : ''}
                  onClick={() => setPref('mode', m)}
                >
                  {S.menu.modes[m]}
                </button>
              ))}
            </div>
            <div className="pill-group" role="radiogroup" aria-label={S.menu.size}>
              <span className="section-label">{S.menu.size}</span>
              {BOARD_SIZES.map((n) => (
                <button
                  key={n}
                  role="radio"
                  aria-checked={prefs.size === n}
                  className={prefs.size === n ? 'on' : ''}
                  onClick={() => setPref('size', n)}
                >
                  {n}×{n}
                </button>
              ))}
            </div>
          </div>
          <p className="mode-hint">{S.menu.modeHint[prefs.mode]}</p>

          <div className="cover-actions">
            <div className="first-move" role="radiogroup" aria-label={S.menu.firstMove}>
              <span className="section-label">{S.menu.firstMove}</span>
              <button
                role="radio"
                aria-checked={first === 'blue'}
                className={first === 'blue' ? 'on' : ''}
                onClick={() => setFirst('blue')}
              >
                {S.menu.me}
              </button>
              <button
                role="radio"
                aria-checked={first === 'red'}
                className={first === 'red' ? 'on' : ''}
                onClick={() => setFirst('red')}
              >
                {S.menu.ai}
              </button>
            </div>
            <button className="btn primary play" onClick={() => startGame('ai')}>
              {S.menu.play} <span aria-hidden>→</span>
            </button>
          </div>
          {DEV && (
            <button className="dev-link" onClick={() => startGame('hotseat')}>
              {S.menu.hotseat}
            </button>
          )}
        </section>

        <figure className="cover-star">
          <AnimatePresence mode="wait">
            <motion.div
              key={level}
              className="star-art"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: [0.2, 0.7, 0.3, 1] }}
            >
              {art ? <img src={art} alt={t.name} /> : <span className="star-emoji">{t.emoji}</span>}
            </motion.div>
          </AnimatePresence>
          <figcaption>
            <span className="section-label">{S.menu.opponent}</span>
            <strong>{t.name}</strong>
            <span className="star-blurb">{t.blurb}</span>
          </figcaption>
        </figure>
      </main>

      <footer className="credits">{S.menu.credits}</footer>

      {howto && <HowTo onClose={() => setHowto(false)} />}
      {arena && (
        <ArenaSetup
          blue={prefs.blueLevel}
          red={level}
          onBlue={(l) => setPref('blueLevel', l)}
          onRed={setLevel}
          onStart={() => startGame('arena')}
          onClose={() => setArena(false)}
        />
      )}
    </div>
  );
}

export function HowTo({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose}>
      <h2>{S.howto.title}</h2>
      <ol className="howto-steps">
        {S.howto.steps.map((text, i) => {
          const img = assetUrl(`howto_${i + 1}`);
          return (
            <li key={i}>
              {img ? (
                <img src={img} alt="" />
              ) : (
                <div className="howto-ph">{['➡️', '💥', '🌊'][i]}</div>
              )}
              <p>{text}</p>
            </li>
          );
        })}
      </ol>
      <p className="howto-melt">{S.howto.melt}</p>
      <button className="btn primary" onClick={onClose}>
        {S.howto.close}
      </button>
    </Modal>
  );
}

/** AI vs AI: pick a level for each colour. Mode and board size come from the menu. */
function ArenaSetup(props: {
  blue: LevelId;
  red: LevelId;
  onBlue: (l: LevelId) => void;
  onRed: (l: LevelId) => void;
  onStart: () => void;
  onClose: () => void;
}) {
  const { prefs } = useGame();
  const side = (label: string, cls: string, value: LevelId, onPick: (l: LevelId) => void) => (
    <div className={`arena-side ${cls}`}>
      <span className="section-label">{label}</span>
      {LEVEL_ORDER.map((id) => (
        <button key={id} className={value === id ? 'on' : ''} onClick={() => onPick(id)}>
          {LEVEL_TEXT[id].emoji} {LEVEL_TEXT[id].name}
        </button>
      ))}
    </div>
  );
  return (
    <Modal onClose={props.onClose}>
      <h2>{S.menu.arena}</h2>
      <p className="muted">{S.menu.arenaHint}</p>
      <div className="arena-sides">
        {side(S.menu.arenaBlue, 'blue', props.blue, props.onBlue)}
        <span className="arena-vs">vs</span>
        {side(S.menu.arenaRed, 'red', props.red, props.onRed)}
      </div>
      <p className="muted">
        {S.menu.modes[prefs.mode]} · {prefs.size}×{prefs.size}
      </p>
      <div className="modal-buttons">
        <button className="btn primary" onClick={props.onStart}>
          {S.menu.watch} →
        </button>
      </div>
    </Modal>
  );
}
