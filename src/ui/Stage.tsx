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
      <div style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
        <div style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
      </div>
      <div className="rotate-overlay fixed inset-0 z-[100] flex-col items-center justify-center gap-6 bg-void p-8 text-center">
        <div className="rotate-icon h-16 w-10 border-4 border-paper" />
        <p className="font-pixel text-[12px] leading-relaxed text-paper">GIRA EL DISPOSITIVO</p>
        <p className="font-term text-[22px] text-paper-shade">21 FEET UNDER SE JUEGA EN HORIZONTAL</p>
      </div>
    </div>
  );
}
