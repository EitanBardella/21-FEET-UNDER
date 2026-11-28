import { useLayoutEffect, useState, type ReactNode } from 'react';
import { STAGE_H, STAGE_W } from './layout';

/** Escala el escenario 960x540 para que entre en la ventana manteniendo 16:9. */
export function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-void">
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
