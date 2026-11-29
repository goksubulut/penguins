import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { assetUrl } from './ui/assets/manifest';
import { GAME_NAME } from './ui/strings';
import { loadTheme } from './ui/theme';
import './ui/styles.css';

document.title = GAME_NAME;
const menuBg = assetUrl('bg_menu');
if (menuBg) document.documentElement.style.setProperty('--bg-menu', `url(${menuBg})`);

void loadTheme();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
