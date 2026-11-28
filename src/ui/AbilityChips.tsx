import { motion } from 'framer-motion';
import { ABILITIES, MAX_ABILITIES, abilityBlocker, abilityUsageText, type AbilityId, type CombatState } from '../engine';
import { useInspectHandlers, type InfoItem } from './inspect';
import { PixelSprite } from './PixelSprite';
import { COLORS, STEEL } from './sprites';

/** Ficha de póker 12x12: o contorno, r canto, w franjas, f cara. */
const CHIP_ROWS: string[] = (() => {
  const N = 12;
  const c = (N - 1) / 2;
  const rows: string[] = [];
  for (let y = 0; y < N; y++) {
    let row = '';
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(x - c, y - c);
      const stripe = (Math.abs(x - c) < 1 || Math.abs(y - c) < 1) && d > 3.6;
      if (d > 6.1) row += '.';
      else if (d > 5.3) row += 'o';
      else if (d > 3.6) row += stripe ? 'w' : 'r';
      else row += 'f';
    }
    rows.push(row);
  }
  return rows;
})();

const ICONS: Record<AbilityId, string[]> = {
  doubleDown: ['.###.', '#...#', '..##.', '.#...', '#####'],
  swap: ['...#.', '#####', '.....', '.#...', '#####'],
  peek: ['.....', '.###.', '#.#.#', '.###.', '.....'],
  bustInsurance: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  recycle: ['..#..', '..#..', '#.#.#', '.###.', '..#..'],
  emergencyShield: ['#####', '#...#', '#...#', '.#.#.', '..#..'],
};

export const CHIP_COLORS: Record<AbilityId, { ring: string; face: string }> = {
  doubleDown: { ring: COLORS.gold, face: '#7a5626' },
  swap: { ring: '#3f7a7f', face: COLORS.hit },
  peek: { ring: COLORS.paperShade, face: '#5d5850' },
  bustInsurance: { ring: COLORS.stand, face: '#5e191a' },
  recycle: { ring: '#6e5a76', face: '#4e3b52' },
  emergencyShield: { ring: STEEL, face: '#3d4a52' },
};

/** Ficha activa dibujada en pixel art (12x12 + ícono 5x5 centrado). */
export function ChipSprite({ id, pixel = 3, dim = false }: { id: AbilityId; pixel?: number; dim?: boolean }) {
  const col = CHIP_COLORS[id];
  const pal = dim
    ? { o: COLORS.ink, r: '#3a3d44', w: '#55585e', f: '#2a2c31' }
    : { o: COLORS.ink, r: col.ring, w: COLORS.paper, f: col.face };
  return (
    <div className="relative" style={{ width: 12 * pixel, height: 12 * pixel }}>
      <PixelSprite rows={CHIP_ROWS} palette={pal} pixel={pixel} />
      <div className="absolute" style={{ left: 3.5 * pixel, top: 3.5 * pixel }}>
        <PixelSprite rows={ICONS[id]} palette={{ '#': dim ? '#6a6d73' : COLORS.paper }} pixel={pixel} />
      </div>
    </div>
  );
}

export function abilityInfo(id: AbilityId, blocker?: string | null): InfoItem {
  const a = ABILITIES[id];
  const lines = [a.description, abilityUsageText(a) + '.'];
  if (blocker) lines.push(`AHORA NO: ${blocker}.`);
  return { title: a.name, tag: 'FICHA ACTIVA', color: CHIP_COLORS[id].ring, lines };
}

interface Props {
  abilities: AbilityId[];
  combat: CombatState | null;
  onUse: (id: AbilityId) => void;
}

/** Columna de hasta 3 ranuras de fichas activas, a la izquierda del retrato. */
export function AbilityColumn({ abilities, combat, onUse }: Props) {
  const inspect = useInspectHandlers();
  return (
    <div className="pixel-panel absolute left-[12px] top-[12px] flex h-[128px] w-[44px] flex-col items-center justify-between py-[4px]">
      {Array.from({ length: MAX_ABILITIES }, (_, i) => {
        const id = abilities[i];
        if (!id) {
          return (
            <div
              key={`empty-${i}`}
              className="chip-slot h-[36px] w-[36px]"
              {...inspect({ title: 'RANURA VACIA', color: COLORS.paperShade, lines: ['CONSIGUE FICHAS ACTIVAS EN TIENDAS, EVENTOS Y JEFES.'] })}
            />
          );
        }
        const slot = combat?.abilities.find((a) => a.id === id);
        const blocker = combat ? abilityBlocker(combat, id) : 'SOLO EN COMBATE';
        const spent = !!slot?.used;
        const usable = !blocker;
        return (
          <motion.button
            key={id}
            type="button"
            className="touch-target-x relative h-[36px] w-[36px] rounded-full"
            style={{ cursor: usable ? 'pointer' : 'help', opacity: spent ? 0.45 : 1 }}
            animate={usable ? { y: [0, -2, 0] } : { y: 0 }}
            transition={usable ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
            whileHover={usable ? { scale: 1.12 } : undefined}
            whileTap={usable ? { scale: 0.9, rotate: 90 } : undefined}
            {...inspect(abilityInfo(id, blocker))}
            onClick={() => usable && onUse(id)}
          >
            <ChipSprite id={id} dim={spent || (!!combat && !usable)} />
            {spent && <span className="font-pixel absolute inset-0 flex items-center justify-center text-[14px] text-blood">X</span>}
          </motion.button>
        );
      })}
    </div>
  );
}
