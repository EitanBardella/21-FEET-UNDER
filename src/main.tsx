import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import App from './App';
import { initInstallPrompt } from './game/install';
import './index.css';

initInstallPrompt();
blockZoomGestures();
lockLandscapeOnFirstTouch();

/** Refuerzo JS del bloqueo de zoom: pellizco (multitouch) y gestos de Safari. */
function blockZoomGestures() {
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}

/**
 * Bloquea la orientación horizontal vía API (sin `orientation` en el manifest, que rompe el WebAPK).
 * Solo funciona instalada o en pantalla completa y requiere un gesto del usuario: se intenta en el
 * primer toque y se reintenta en los siguientes hasta que el navegador lo acepte.
 */
function lockLandscapeOnFirstTouch() {
  type LockableOrientation = ScreenOrientation & { lock?: (o: 'landscape') => Promise<void> };
  const orientation = screen.orientation as LockableOrientation | undefined;
  if (!orientation?.lock) return;
  const tryLock = () => {
    orientation
      .lock?.('landscape')
      .then(() => document.removeEventListener('pointerdown', tryLock))
      .catch(() => {});
  };
  document.addEventListener('pointerdown', tryLock);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// El service worker lo registra vite-plugin-pwa (registerSW.js inyectado en index.html).
// Acá solo se desregistran SW viejos cuyo script no sea `${BASE_URL}sw.js` y se recarga una vez.
void cleanupStaleServiceWorkers();

async function cleanupStaleServiceWorkers() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const expected = new URL(`${import.meta.env.BASE_URL}sw.js`, location.origin).href;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    const stale = regs.filter((r) => {
      const script = (r.active ?? r.waiting ?? r.installing)?.scriptURL;
      return script !== undefined && script !== expected;
    });
    if (stale.length === 0) return;
    await Promise.all(stale.map((r) => r.unregister()));
    // Guardia para no entrar en un bucle de recargas si algo vuelve a registrar un SW distinto.
    const KEY = 'sw-cleanup-reloaded';
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, '1');
    location.reload();
  } catch {
    // Sin acceso a SW o storage (modo privado, etc.): no hay nada que limpiar.
  }
}
