// Main menu (section 3.1) — editorial layout: typographic cover on the left,
// the selected opponent as the "cover star" (with a field-guide specimen tag) on the right.
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { LEVEL_ORDER, type LevelId } from '../../ai/levels';
import { BOARD_SIZES, useGame, type GameMode } from '../../state/gameStore';
import { assetUrl } from '../assets/manifest';
import { Icon } from '../components/IconButton';
import { Modal } from '../components/Modal';
import { Segmented } from '../components/Segmented';
import { SceneBackground } from '../components/SceneBackground';
import { GAME_NAME, LEVEL_MELT_ALGO, LEVEL_TEXT, S } from '../strings';
import { MOTION } from '../theme';

const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');

export function MenuScreen() {
  const { level, setLevel, first, setFirst, startGame, setScreen, prefs, setPref } = useGame();
  const [howto, setHowto] = useState(false);
  const [arena, setArena] = useState(false);
  const melt = prefs.mode === 'melt';
  const [title1, ...rest] = GAME_NAME.split(' ');
  const art = assetUrl(`card_level_${level}`);
  const t = LEVEL_TEXT[level];
  const algo = (id: LevelId) => (melt ? LEVEL_MELT_ALGO[id] : LEVEL_TEXT[id].algo);

  return (
    <div className="screen menu-screen">
      <SceneBackground scene="menu" />
      <div className="menu-veil" aria-hidden />

      <header className="masthead">
        <span className="kicker" lang="en">
          {S.menu.kicker}
        </span>
        <nav className="masthead-links" aria-label="Menü">
          <button className="nav-link" onClick={() => setHowto(true)}>
            <Icon name="icon_help" size={18} />
            <span>{S.menu.howto}</span>
          </button>
          <button className="nav-link" onClick={() => setArena(true)}>
            <Icon name="icon_play" size={18} />
            <span>{S.menu.arena}</span>
          </button>
          <button className="nav-link" onClick={() => setScreen('training')}>
            <Icon name="icon_node" size={18} />
            <span>{S.menu.training}</span>
          </button>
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

          <div className="levels" role="radiogroup" aria-labelledby="levels-label">
            <p className="section-label" id="levels-label">
              {S.menu.chooseLevel}
            </p>
            {LEVEL_ORDER.map((id) => (
              <LevelRow
                key={id}
                id={id}
                algo={algo(id)}
                selected={level === id}
                onPick={() => setLevel(id)}
              />
            ))}
          </div>

          <div className="setup">
            <Segmented
              caption
              label={S.menu.mode}
              value={prefs.mode}
              onChange={(m: GameMode) => setPref('mode', m)}
              options={(['classic', 'melt'] as GameMode[]).map((m) => ({
                value: m,
                label: S.menu.modes[m],
                title: S.menu.modeHint[m],
              }))}
            />
            <Segmented
              caption
              label={S.menu.size}
              value={prefs.size}
              onChange={(n) => setPref('size', n)}
              options={BOARD_SIZES.map((n) => ({ value: n as number, label: `${n}×${n}` }))}
            />
            <Segmented
              caption
              label={S.menu.firstMove}
              value={first}
              onChange={setFirst}
              options={[
                { value: 'blue', label: S.menu.me },
                { value: 'red', label: S.menu.ai },
              ]}
            />
            <p className="mode-hint" aria-live="polite">
              <span className={`mode-dot${melt ? ' melt' : ''}`} aria-hidden />
              {S.menu.modeHint[prefs.mode]}
            </p>
          </div>

          <div className="cover-actions">
            <button className="btn primary play" onClick={() => startGame('ai')}>
              <span className="play-label">{S.menu.play}</span>
              <span className="play-vs">vs {t.name}</span>
              <span className="play-arrow" aria-hidden>
                →
              </span>
            </button>
            {DEV && (
              <button className="dev-link" onClick={() => startGame('hotseat')}>
                {S.menu.hotseat}
              </button>
            )}
          </div>
        </section>

        <figure className="cover-star">
          <div className="star-stage">
            <span className="star-halo" aria-hidden />
            <AnimatePresence mode="wait">
              <motion.div
                key={level}
                className="star-art"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: MOTION.slow, ease: MOTION.ease }}
              >
                {art ? (
                  <img src={art} alt={t.name} />
                ) : (
                  <span className="star-emoji" role="img" aria-label={t.name}>
                    {t.emoji}
                  </span>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <figcaption className="specimen">
            <span className="section-label">{S.menu.opponent}</span>
            <strong>{t.name}</strong>
            <span className="specimen-algo">{algo(level)}</span>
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

/** Small round portrait of a level: the card art cropped to the head, or its emoji. */
function Avatar({ id, size = 44 }: { id: LevelId; size?: number }) {
  const art = assetUrl(`card_level_${id}`);
  return (
    <span className="avatar" style={{ width: size, height: size }} aria-hidden>
      {art ? (
        <img src={art} alt="" />
      ) : (
        <span className="avatar-emoji">{LEVEL_TEXT[id].emoji}</span>
      )}
    </span>
  );
}

function LevelRow(props: { id: LevelId; algo: string; selected: boolean; onPick: () => void }) {
  const { id, algo, selected, onPick } = props;
  return (
    <button
      role="radio"
      aria-checked={selected}
      className={`level-row${selected ? ' selected' : ''}`}
      onClick={onPick}
    >
      <Avatar id={id} />
      <span className="level-name">{LEVEL_TEXT[id].name}</span>
      <span className="level-algo">{algo}</span>
    </button>
  );
}

export function HowTo({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose} label={S.howto.title} size="wide">
      <p className="modal-eyebrow" lang="en">
        {GAME_NAME}
      </p>
      <h2>{S.howto.title}</h2>
      <ol className="howto-steps">
        {S.howto.steps.map((text, i) => {
          const img = assetUrl(`howto_${i + 1}`);
          return (
            <li key={i}>
              <div className="howto-figure">
                {img ? (
                  <img src={img} alt="" />
                ) : (
                  <div className="howto-ph">{['➡️', '💥', '🌊'][i]}</div>
                )}
              </div>
              <p>{text}</p>
            </li>
          );
        })}
      </ol>
      <aside className="howto-melt">
        <span className="howto-melt-tag">{S.menu.modes.melt}</span>
        <p>{S.howto.melt}</p>
      </aside>
      <div className="modal-buttons">
        <button className="btn primary" onClick={onClose}>
          {S.howto.close}
        </button>
      </div>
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
    <div className={`arena-side ${cls}`} role="radiogroup" aria-label={label}>
      <span className="arena-side-label">
        <span className="team-dot" aria-hidden />
        {label}
      </span>
      {LEVEL_ORDER.map((id) => (
        <button
          key={id}
          role="radio"
          aria-checked={value === id}
          className={value === id ? 'on' : ''}
          onClick={() => onPick(id)}
        >
          <Avatar id={id} size={32} />
          <span>{LEVEL_TEXT[id].name}</span>
        </button>
      ))}
    </div>
  );
  return (
    <Modal onClose={props.onClose} label={S.menu.arena}>
      <p className="modal-eyebrow">{S.menu.arenaHint}</p>
      <h2>{S.menu.arena}</h2>
      <div className="arena-sides">
        {side(S.menu.arenaBlue, 'blue', props.blue, props.onBlue)}
        <span className="arena-vs" aria-hidden>
          vs
        </span>
        {side(S.menu.arenaRed, 'red', props.red, props.onRed)}
      </div>
      <p className="arena-meta">
        <span>{S.menu.modes[prefs.mode]}</span>
        <span>
          {prefs.size}×{prefs.size}
        </span>
      </p>
      <div className="modal-buttons">
        <button className="btn primary" onClick={props.onStart}>
          {S.menu.watch} <span aria-hidden>→</span>
        </button>
      </div>
    </Modal>
  );
}
