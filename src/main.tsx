import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { assetUrl } from './ui/assets/manifest';
import { GAME_NAME } from './ui/strings';
import { loadTheme } from './ui/theme';
import './ui/styles.css';

document.title = GAME_NAME;

const btnTexture = assetUrl('btn_texture');
if (btnTexture) document.documentElement.style.setProperty('--btn-texture', `url(${btnTexture})`);

void loadTheme();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
