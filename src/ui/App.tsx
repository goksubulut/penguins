import { useGame } from '../state/gameStore';
import { GameScreen } from './screens/GameScreen';
import { MenuScreen } from './screens/MenuScreen';
import { TrainingScreen } from './screens/TrainingScreen';

export function App() {
  const screen = useGame((s) => s.screen);
  if (screen === 'game') return <GameScreen />;
  if (screen === 'training') return <TrainingScreen />;
  return <MenuScreen />;
}
