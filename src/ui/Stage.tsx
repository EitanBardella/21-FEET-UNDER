import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { STAGE_H, STAGE_W } from './layout';

/** Ancho lógico máximo: cubre pantallas 21:9 (540 x 2.37) sin estirar de más. */
const MAX_STAGE_W = 1280;

interface Metrics {
  /** Ancho lógico del escenario: 960 en 16:9, más ancho en teléfonos 20:9 / 21:9. */
  width: number;
  scale: number;
  /** Zonas del notch/cámara en unidades lógicas del escenario. */
  safeL: number;
  safeR: number;
}

/**
 * Escenario a pantalla completa (full bleed). El alto lógico es siempre 540; el ancho crece
 * con la relación de aspecto del dispositivo, así el tapete llega a los bordes físicos sin
 * bandas negras. Cada pantalla centra su contenido de 960 con `.stage-center` y ancla los
 * controles a los bordes respetando `--safe-l` / `--safe-r` (el notch).
 */
export function Stage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Metrics>({ width: STAGE_W, scale: 1, safeL: 0, safeR: 0 });

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (vw <= 0 || vh <= 0) return;
      let width = STAGE_W;
      let scale = vw / STAGE_W;
      if (vw / vh >= STAGE_W / STAGE_H) {
        width = Math.min(Math.round((STAGE_H * vw) / vh), MAX_STAGE_W);
        scale = Math.min(vh / STAGE_H, vw / width);
      }
      const ps = probe.current ? getComputedStyle(probe.current) : null;
      const safeL = ps ? parseFloat(ps.paddingLeft) / scale : 0;
      const safeR = ps ? parseFloat(ps.paddingRight) / scale : 0;
      setM({ width, scale, safeL, safeR });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // Además del observer: `resize` llega aunque la página no esté pintando cuadros.
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', fit);
    };
  }, []);

  const vars = { '--safe-l': `${m.safeL}px`, '--safe-r': `${m.safeR}px` } as CSSProperties;

  return (
    <div ref={root} className="stage-root flex items-center justify-center bg-void">
      <div ref={probe} className="safe-probe" aria-hidden="true" />
      <div className="stage-content" style={{ width: m.width * m.scale, height: STAGE_H * m.scale }}>
        <div style={{ ...vars, width: m.width, height: STAGE_H, transform: `scale(${m.scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
      <div className="rotate-overlay" role="alert">
        <div className="rotate-phone" aria-hidden="true" />
        <p className="rotate-overlay__text">GIRÁ EL DISPOSITIVO A HORIZONTAL PARA JUGAR</p>
      </div>
    </div>
  );
}

/** true en celulares apaisados (alto ≤ 500px): controles más grandes para el pulgar. */
export function useCompactLandscape() {
  const query = '(max-height: 500px) and (orientation: landscape)';
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useLayoutEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return match;
}
