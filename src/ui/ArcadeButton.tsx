import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';

interface Props {
  label: string;
  sub: string;
  hotkey: string;
  color: string;
  dark: string;
  disabled?: boolean;
  onPress: () => void;
  style?: CSSProperties;
}

/** Botón físico estilo arcade con base, bisel y rebote al soltar. */
export function ArcadeButton({ label, sub, hotkey, color, dark, disabled, onPress, style }: Props) {
  return (
    <div className="absolute" style={style}>
      {/* base / carcasa */}
      <div className="arcade-housing absolute inset-x-[-8px] bottom-[-14px] top-[6px]" />
      <motion.button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          if (disabled) return;
          e.preventDefault();
          onPress();
        }}
        className="arcade-btn relative flex h-full w-full flex-col items-center justify-center gap-[6px]"
        style={{ '--btn': color, '--btn-dark': dark } as CSSProperties}
        initial={false}
        animate={{ y: 0, filter: disabled ? 'saturate(0.25) brightness(0.6)' : 'saturate(1) brightness(1)' }}
        whileHover={disabled ? undefined : { y: -2 }}
        whileTap={disabled ? undefined : { y: 7, transition: { duration: 0.04 } }}
        transition={{ type: 'spring', stiffness: 700, damping: 14 }}
      >
        <span className="font-pixel text-[20px] leading-none text-paper drop-shadow-[2px_2px_0_rgba(0,0,0,0.45)]">{label}</span>
        <span className="font-term text-[18px] leading-none text-paper/80">
          {sub} <span className="text-gold">[{hotkey}]</span>
        </span>
      </motion.button>
    </div>
  );
}
