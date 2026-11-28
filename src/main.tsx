import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import App from './App';
import { initInstallPrompt } from './game/install';
import './index.css';

initInstallPrompt();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// El service worker lo registra vite-plugin-pwa (registerSW.js inyectado en index.html).
