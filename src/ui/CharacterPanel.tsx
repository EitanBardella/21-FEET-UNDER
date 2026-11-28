import { AnimatePresence, motion } from 'framer-motion';
import { useMemo } from 'react';
import { PixelSprite } from './PixelSprite';
import { COIN_SPRITE, COLORS, SHIELD_ICON, STEEL, STEEL_DARK, generatePortrait } from './sprites';

export interface PanelStatus {
  text: string;
  color: string;
  blink?: boolean;
}

interface Props {
  side: 'player' | 'enemy';
  name: string;
  hp: number;
  maxHp: number;
  shield: number;
  chips: number;
  /** Total actual de la mano (null fuera de combate). */
  total: number | '?' | null;
  limit: number;
  bust: boolean;
  status: PanelStatus;
  portraitSeed: number;
  /** Retrato ya compuesto (perfil del jugador); si no, se genera con la semilla. */
  portraitRows?: string[];
  palette: Record<string, string>;
  /** Cambia cada vez que recibe daño, para disparar el destello. */
  hitKey: number;
  /** Posición horizontal (px desde la izquierda) y ancho del panel. */
  x: number;
  width: number;
}

export function CharacterPanel(p: Props) {
  const isEnemy = p.side === 'enemy';
  const generated = useMemo(() => generatePortrait(p.portraitSeed, p.side), [p.portraitSeed, p.side]);
  const portrait = p.portraitRows ?? generated;
  const px = portrait.length > 16 ? 3.2 : 4;
  const hpPct = Math.max(0, p.hp / p.maxHp);
  const segments = 20;
  const filled = Math.ceil(hpPct * segments);
  const row = isEnemy ? 'flex-row-reverse' : '';

  return (
    <div className={`pixel-panel absolute top-[12px] flex h-[128px] gap-[12px] p-[12px] ${isEnemy ? 'flex-row-reverse' : ''}`} style={{ left: p.x, width: p.width }}>
      {/* Retrato */}
      <div className="flex flex-col items-center gap-[6px]">
        <div className="pixel-inset relative h-[72px] w-[72px] overflow-hidden bg-felt-dark p-[4px]">
          <PixelSprite rows={portrait} palette={p.palette} pixel={px} />
          <AnimatePresence>
            {p.hitKey > 0 && (
              <motion.div
                key={p.hitKey}
                className="absolute inset-0 bg-blood mix-blend-multiply"
                initial={{ opacity: 0.9 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              />
            )}
          </AnimatePresence>
        </div>
        <motion.span
          className="font-pixel whitespace-nowrap text-[8px] leading-none"
          style={{ color: p.status.color }}
          animate={p.status.blink ? { opacity: [1, 0.25, 1] } : { opacity: 1 }}
          transition={p.status.blink ? { duration: 1, repeat: Infinity, ease: 'linear' } : { duration: 0.1 }}
        >
          {p.status.text}
        </motion.span>
      </div>

      {/* Datos */}
      <div className={`flex min-w-0 flex-1 flex-col justify-between ${isEnemy ? 'items-end' : 'items-start'}`}>
        <span className="font-pixel truncate text-[10px] leading-none text-paper">{p.name}</span>

        {/* PV */}
        <div className={`flex w-full items-center gap-[6px] ${row}`}>
          <span className="font-pixel w-[22px] text-[8px] text-paper-shade" style={{ textAlign: isEnemy ? 'right' : 'left' }}>
            PV
          </span>
          <div className="pixel-inset flex h-[12px] flex-1 gap-[1px] bg-ink p-[2px]">
            {Array.from({ length: segments }, (_, i) => (
              <div
                key={i}
                className="h-full flex-1 transition-colors duration-300"
                style={{ background: i < filled ? (hpPct > 0.3 ? COLORS.blood : COLORS.stand) : '#2a2930' }}
              />
            ))}
          </div>
          <span className="font-term w-[64px] text-[20px] leading-none text-paper" style={{ textAlign: isEnemy ? 'left' : 'right' }}>
            {p.hp}/{p.maxHp}
          </span>
        </div>

        {/* Escudo */}
        <div className={`flex w-full items-center gap-[6px] ${row}`}>
          <div className="flex w-[22px]" style={{ justifyContent: isEnemy ? 'flex-end' : 'flex-start' }}>
            <PixelSprite rows={SHIELD_ICON} palette={{ '#': COLORS.ink, s: p.shield > 0 ? STEEL : '#3a3d44' }} pixel={2} />
          </div>
          <div className="pixel-inset flex h-[8px] flex-1 gap-[1px] bg-ink p-[2px]">
            {Array.from({ length: segments }, (_, i) => (
              <div key={i} className="h-full flex-1 transition-colors duration-200" style={{ background: i < Math.min(p.shield, segments) ? STEEL : '#22242a' }} />
            ))}
          </div>
          <motion.span
            key={p.shield}
            className="font-term w-[64px] text-[18px] leading-none"
            style={{ textAlign: isEnemy ? 'left' : 'right', color: p.shield > 0 ? STEEL : STEEL_DARK }}
            initial={{ scale: 1.6 }}
            animate={{ scale: 1 }}
          >
            ESC {p.shield}
          </motion.span>
        </div>

        {/* Puntos y fichas */}
        <div className={`flex w-full items-end justify-between ${row}`}>
          <div className={`flex items-baseline gap-[6px] ${row}`}>
            <span className="font-pixel text-[8px] text-paper-shade">PTS</span>
            <div className="relative">
              <span className={`font-pixel text-[16px] leading-none ${p.bust ? 'text-paper-shade' : p.total === p.limit ? 'text-gold' : 'text-paper'}`}>
                {p.total === null ? '--' : p.total === '?' ? '??' : String(Math.max(p.total, 0)).padStart(2, '0')}
                <span className={`text-[9px] ${p.limit !== 21 ? 'text-gold' : 'text-paper-shade'}`}>/{p.limit}</span>
              </span>
              {p.bust && <BustX />}
            </div>
          </div>
          <div className="flex items-center gap-[6px]">
            <PixelSprite rows={COIN_SPRITE} palette={{ '#': COLORS.ink, h: COLORS.gold }} pixel={2} />
            <span className="font-term text-[22px] leading-none text-gold">{p.chips}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BustX({ size = 28 }: { size?: number }) {
  const rows = ['#....#', '##..##', '.####.', '..##..', '.####.', '##..##', '#....#'];
  return (
    <motion.div
      className="pointer-events-none absolute left-1/2 top-1/2"
      initial={{ scale: 2.5, opacity: 0, x: '-50%', y: '-50%' }}
      animate={{ scale: 1, opacity: 1, x: '-50%', y: '-50%' }}
      transition={{ type: 'spring', stiffness: 500, damping: 18 }}
    >
      <PixelSprite rows={rows} palette={{ '#': COLORS.blood }} pixel={size / 7} />
    </motion.div>
  );
}
