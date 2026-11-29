import { useGame } from '../../state/gameStore';
import { S } from '../strings';

/** Training Mode (section 8.5) — implemented in phase 8. */
export function TrainingScreen() {
  const setScreen = useGame((s) => s.setScreen);
  return (
    <div className="screen training-screen">
      <h1>{S.training.title}</h1>
      <p>{S.training.soon}</p>
      <button className="btn secondary" onClick={() => setScreen('menu')}>
        {S.training.back}
      </button>
    </div>
  );
}
