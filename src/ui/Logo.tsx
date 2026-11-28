import { LOGO_PALETTE, LOGO_ROWS } from './logoArt';
import { PixelSprite } from './PixelSprite';

/** Isotipo pixel art: A♠ + Tarot partidas por una grieta con una calavera. */
export function LogoMark({ pixel = 4 }: { pixel?: number }) {
  return <PixelSprite rows={LOGO_ROWS} palette={LOGO_PALETTE} pixel={pixel} />;
}

/** Logo completo: isotipo + título "21 FEET UNDER" con sombra dura. */
export function Logo({ pixel = 4, size = 40 }: { pixel?: number; size?: number }) {
  return (
    <div className="flex items-center gap-[18px]">
      <LogoMark pixel={pixel} />
      <div className="flex flex-col" style={{ gap: size * 0.18 }}>
        <span
          className="font-pixel leading-none text-paper"
          style={{ fontSize: size * 1.5, textShadow: '4px 4px 0 #a62c2b, 8px 8px 0 #121417' }}
        >
          21
        </span>
        <span className="font-pixel leading-none text-gold" style={{ fontSize: size * 0.8, textShadow: '3px 3px 0 #121417' }}>
          FEET UNDER
        </span>
      </div>
    </div>
  );
}
