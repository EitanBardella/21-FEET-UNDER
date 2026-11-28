import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { DECK_ORDER, FLOOR_NAMES, STARTER_DECKS, isDeckUnlocked, type RunState } from '../engine';
import { useApp } from '../game/AppState';
import { sfx } from '../audio/sfx';
import { normalCard } from '../engine';
import { PixelSprite } from './PixelSprite';
import { CardBack, CardFace } from './PlayingCard';
import { composePortrait } from './portrait';
import { Logo } from './Logo';
import { COLORS } from './sprites';
import { useCompactLandscape } from './Stage';

interface Props {
  savedRun: RunState | null;
  onContinue: () => void;
  onNewGame: () => void;
  onProfile: () => void;
  onAlbum: () => void;
}

const FAN = [normalCard('m1', 'spades', 1), normalCard('m2', 'hearts', 10), normalCard('m3', 'diamonds', 10)];

function MenuButton({ label, sub, onClick, primary, delay, big }: { label: string; sub?: string; onClick: () => void; primary?: boolean; delay: number; big?: boolean }) {
  // `big` (celular apaisado): ~68 lógicos de alto = ≥44px reales para el pulgar.
  return (
    <motion.button
      type="button"
      className={`menu-btn flex flex-col items-start text-left ${big ? 'w-[440px] gap-[6px] px-[20px] py-[11px]' : 'w-[320px] gap-[4px] px-[16px] py-[8px]'} ${primary ? 'menu-btn--primary' : ''}`}
      initial={{ x: -40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ delay, type: 'spring', stiffness: 260, damping: 20 }}
      whileHover={{ x: 8 }}
      whileTap={{ x: 4, y: 2 }}
      onClick={() => {
        sfx.unlock();
        sfx.button();
        onClick();
      }}
    >
      <span className={`font-pixel leading-none ${big ? 'text-[19px]' : 'text-[14px]'}`}>{label}</span>
      {sub && (
        <span className={`font-term truncate leading-none opacity-80 ${big ? 'text-[23px]' : 'text-[18px]'}`} style={{ maxWidth: big ? 400 : 290 }}>
          {sub}
        </span>
      )}
    </motion.button>
  );
}

export function MainMenu({ savedRun, onContinue, onNewGame, onProfile, onAlbum }: Props) {
  const { profile, meta, openSettings } = useApp();
  const big = useCompactLandscape();
  const portrait = useMemo(() => composePortrait(profile.portrait), [profile.portrait]);
  const unlocked = DECK_ORDER.filter((d) => isDeckUnlocked(meta, d)).length;
  const runSub = savedRun
    ? `PISO ${savedRun.floor}: ${FLOOR_NAMES[savedRun.floor - 1]} · ${STARTER_DECKS[savedRun.deckId].name}`
    : undefined;

  return (
    <div className="felt absolute inset-0">
      {/* Logo */}
      <motion.div
        className="absolute flex flex-col gap-[8px]"
        style={{ left: 'calc(48px + var(--safe-l, 0px))', top: big ? 16 : 28 }}
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <Logo pixel={big ? 3 : 4} size={big ? 26 : 30} />
        <span className="font-term pl-[4px] text-[20px] leading-none text-paper-shade">UN ROGUELIKE DE BLACKJACK. LA CASA SIEMPRE COBRA.</span>
      </motion.div>

      {/* Botones */}
      <div className="absolute flex flex-col" style={{ left: 'calc(48px + var(--safe-l, 0px))', top: big ? 140 : 196, gap: big ? 8 : 10 }}>
        {savedRun && <MenuButton big={big} primary label="CONTINUAR" sub={runSub} onClick={onContinue} delay={0.05} />}
        <MenuButton big={big} primary={!savedRun} label={savedRun ? 'NUEVA PARTIDA' : 'JUGAR'} sub={`MAZOS: ${unlocked}/${DECK_ORDER.length} DESBLOQUEADOS`} onClick={onNewGame} delay={0.1} />
        <MenuButton big={big} label="PERFIL / REVERSO" sub="CREDENCIAL YOU Y DISEÑO DE CARTAS" onClick={onProfile} delay={0.15} />
        <MenuButton big={big} label="ALBUM" sub={`COLECCIÓN · ${meta.discovered.length} CARTAS · ${meta.victories} VICTORIAS`} onClick={onAlbum} delay={0.2} />
        <MenuButton big={big} label="AJUSTES" sub="GUIA, SONIDO, FUMAR, INSTALAR" onClick={() => openSettings(true)} delay={0.25} />
      </div>

      {/* Cartas decorativas */}
      <div className="absolute top-[120px] h-[260px] w-[340px]" style={{ right: 'calc(60px + var(--safe-r, 0px))' }}>
        {FAN.map((c, i) => (
          <motion.div
            key={c.id}
            className="absolute"
            style={{ left: 60 + i * 70, top: 40, width: 76, height: 104, transformOrigin: 'bottom center' }}
            initial={{ rotate: 0, y: 80, opacity: 0, scale: 1.4 }}
            animate={{ rotate: (i - 1) * 14, y: Math.abs(i - 1) * 10, opacity: 1, scale: 1.4 }}
            transition={{ delay: 0.3 + i * 0.12, type: 'spring', stiffness: 200, damping: 16 }}
          >
            <CardFace card={c} />
          </motion.div>
        ))}
        <motion.div
          className="absolute"
          style={{ left: 250, top: 190, width: 76, height: 104 }}
          initial={{ rotate: 30, opacity: 0 }}
          animate={{ rotate: 18, opacity: 1, y: [0, -4, 0] }}
          transition={{ delay: 0.7, y: { duration: 3, repeat: Infinity } }}
        >
          <CardBack design={profile.cardBack} />
        </motion.div>
      </div>

      {/* Mini credencial */}
      <motion.div
        className="pixel-panel absolute bottom-[24px] flex cursor-pointer items-center gap-[12px] p-[10px]"
        style={{ right: 'calc(24px + var(--safe-r, 0px))' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        whileHover={{ y: -3 }}
        onClick={onProfile}
      >
        <PixelSprite rows={portrait.rows} palette={portrait.palette} pixel={3} />
        <div className="flex flex-col gap-[6px]">
          <span className="font-pixel text-[8px] text-paper-shade">YOU</span>
          <span className="font-pixel text-[12px] text-paper">{profile.name}</span>
          <span className="font-term text-[18px] leading-none" style={{ color: COLORS.gold }}>
            RACHA {meta.currentStreak} · MEJOR {meta.bestStreak}
          </span>
        </div>
      </motion.div>
    </div>
  );
}
