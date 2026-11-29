import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { GAME_NAME } from './ui/strings';
import { loadTheme } from './ui/theme';
import './ui/styles.css';

document.title = GAME_NAME;

void loadTheme();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
