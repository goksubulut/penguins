import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/nunito';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import { MotionConfig } from 'framer-motion';
import { useGame } from '../state/gameStore';
import { GameScreen } from './screens/GameScreen';
import { MenuScreen } from './screens/MenuScreen';
import { TrainingScreen } from './screens/TrainingScreen';

function CurrentScreen() {
  const screen = useGame((s) => s.screen);
  if (screen === 'game') return <GameScreen />;
  if (screen === 'training') return <TrainingScreen />;
  return <MenuScreen />;
}

export function App() {
  // reducedMotion="user": framer-motion skips transform animations when the OS asks for less motion.
  return (
    <MotionConfig reducedMotion="user">
      <CurrentScreen />
    </MotionConfig>
  );
}
