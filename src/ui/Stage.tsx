import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { STAGE_H, STAGE_W } from './layout';

/**
 * Escala el escenario 960x540 para que entre en el área visible manteniendo 16:9.
 * Mide el contenedor (100dvh, sin las zonas del notch) en lugar de la ventana, así en
 * celulares apaisados bajos todas las pantallas se achican proporcionalmente sin desbordar.
 */
export function Stage({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => {
      const cs = getComputedStyle(el);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (w > 0 && h > 0) setScale(Math.min(w / STAGE_W, h / STAGE_H));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener('orientationchange', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', fit);
    };
  }, []);

  return (
    <div ref={root} className="stage-root flex items-center justify-center bg-void">
      <div className="stage-content" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
        <div style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
      <div className="rotate-overlay" role="alert">
        <div className="rotate-phone" aria-hidden="true" />
        <p className="rotate-overlay__text">GIRÁ EL DISPOSITIVO A HORIZONTAL PARA JUGAR</p>
      </div>
    </div>
  );
}
