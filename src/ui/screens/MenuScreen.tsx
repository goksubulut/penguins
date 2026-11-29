import { useState } from 'react';
import { LEVEL_ORDER } from '../../ai/levels';
import { useGame } from '../../state/gameStore';
import { assetUrl } from '../assets/manifest';
import { Modal } from '../components/Modal';
import { SceneBackground } from '../components/SceneBackground';
import { GAME_NAME, LEVEL_TEXT, S } from '../strings';

const DEV = import.meta.env.DEV || new URLSearchParams(location.search).has('dev');

export function MenuScreen() {
  const { level, setLevel, first, setFirst, startGame, setScreen } = useGame();
  const [howto, setHowto] = useState(false);
  const logo = assetUrl('logo');
  return (
    <div className="screen menu-screen">
      <SceneBackground scene="menu" />
      <header className="menu-logo">
        {logo ? <img src={logo} alt={GAME_NAME} /> : <h1>{GAME_NAME}</h1>}
      </header>

      <section>
        <h3>{S.menu.chooseLevel}</h3>
        <div className="level-cards">
          {LEVEL_ORDER.map((id) => {
            const art = assetUrl(`card_level_${id}`);
            const t = LEVEL_TEXT[id];
            return (
              <button
                key={id}
                className={`level-card${level === id ? ' selected' : ''}`}
                onClick={() => setLevel(id)}
              >
                {art ? <img src={art} alt="" /> : <span className="level-emoji">{t.emoji}</span>}
                <span className="level-name">{t.name}</span>
                <span className="level-algo">{t.algo}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="who-starts">
        <h3>{S.menu.whoStarts}</h3>
        <div className="segmented">
          <button className={first === 'blue' ? 'on' : ''} onClick={() => setFirst('blue')}>
            {S.menu.me}
          </button>
          <button className={first === 'red' ? 'on' : ''} onClick={() => setFirst('red')}>
            {S.menu.ai}
          </button>
        </div>
      </section>

      <div className="menu-buttons">
        <button className="btn primary" onClick={() => startGame('ai')}>
          {S.menu.play}
        </button>
        <button className="btn secondary" onClick={() => setScreen('training')}>
          {S.menu.training}
        </button>
        <button className="btn secondary" onClick={() => setHowto(true)}>
          {S.menu.howto}
        </button>
        {DEV && (
          <button className="btn secondary" onClick={() => startGame('hotseat')}>
            {S.menu.hotseat}
          </button>
        )}
      </div>

      {howto && <HowTo onClose={() => setHowto(false)} />}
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
      <button className="btn primary" onClick={onClose}>
        {S.howto.close}
      </button>
    </Modal>
  );
}
