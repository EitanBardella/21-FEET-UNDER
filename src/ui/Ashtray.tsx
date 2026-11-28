import { motion } from 'framer-motion';
import { PixelSprite } from './PixelSprite';
import { COLORS } from './sprites';

const TRAY = [
  '..............ppppppy',
  '...kkkkkkkkkkkpppppprr',
  '..kqqqqqqqqqqqqkk.....',
  '.kqeeeeeeeeeeeeeqk....',
  '.kqekkkkkkkkkkkeqk....',
  '.kqeeeeeeeeeeeeeqk....',
  '..kqqqqqqqqqqqqqk.....',
  '...kkkkkkkkkkkkk......',
];

const PUFFS = [0, 1, 2, 3];

/** Cenicero pixel art con humo sutil (solo si "Fumar: Permitido"). */
export function Ashtray() {
  return (
    <div className="pointer-events-none absolute z-[5]" style={{ left: 868, top: 368 }}>
      {PUFFS.map((i) => (
        <motion.div
          key={i}
          className="absolute h-[6px] w-[6px]"
          style={{ left: 78, top: -2, background: 'rgba(184,175,162,0.5)' }}
          initial={{ y: 0, x: 0, opacity: 0, scale: 0.6 }}
          animate={{ y: [-2, -28, -54], x: [0, 6, -4], opacity: [0, 0.6, 0], scale: [0.6, 1.4, 2.2] }}
          transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
        />
      ))}
      <motion.div className="absolute h-[4px] w-[4px]" style={{ left: 84, top: 4, background: COLORS.blood }} animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.6, repeat: Infinity }} />
      <PixelSprite rows={TRAY} palette={{ k: COLORS.ink, q: '#6f8590', e: '#4e5f68', p: COLORS.paper, y: '#e0c27a', r: COLORS.blood }} pixel={4} />
    </div>
  );
}
