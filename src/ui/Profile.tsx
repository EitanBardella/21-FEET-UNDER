import { AnimatePresence, motion } from 'framer-motion';
import { useMemo } from 'react';
import { useApp } from '../game/AppState';
import { sfx } from '../audio/sfx';
import { CARD_BACKS } from './cardBacks';
import { PixelSprite } from './PixelSprite';
import { CardBack } from './PlayingCard';
import { LAYERS, composePortrait, randomPortrait } from './portrait';
import { BackButton, SettingsButton } from './Settings';
import { COLORS } from './sprites';

const DICE = ['#######', '#.....#', '#.#.#.#', '#.....#', '#.#.#.#', '#.....#', '#######'];

export function ProfileScreen({ onBack }: { onBack: () => void }) {
  const { profile, setProfile, meta, openSettings } = useApp();
  const portrait = useMemo(() => composePortrait(profile.portrait), [profile.portrait]);
  const backIdx = Math.max(0, CARD_BACKS.findIndex((b) => b.id === profile.cardBack));
  const back = CARD_BACKS[backIdx];

  const cycle = (key: (typeof LAYERS)[number]['key'], dir: number) => {
    const layer = LAYERS.find((l) => l.key === key)!;
    sfx.select();
    setProfile((p) => ({ ...p, portrait: { ...p.portrait, [key]: (p.portrait[key] + dir + layer.options.length) % layer.options.length } }));
  };
  const moveBack = (dir: number) => {
    sfx.flip();
    const next = CARD_BACKS[(backIdx + dir + CARD_BACKS.length) % CARD_BACKS.length];
    setProfile((p) => ({ ...p, cardBack: next.id }));
  };

  return (
    <div className="felt absolute inset-0">
      <SettingsButton floating onClick={() => openSettings(true)} />
      <BackButton label="MENU" onClick={onBack} />
      <div className="stage-center">
      <span className="font-pixel absolute left-0 right-0 top-[20px] text-center text-[14px] text-gold">PERFIL Y REVERSO</span>

      {/* Credencial YOU */}
      <motion.div className="id-card absolute left-[36px] top-[60px] flex h-[456px] w-[560px] flex-col" initial={{ rotate: -2, y: 20, opacity: 0 }} animate={{ rotate: -1, y: 0, opacity: 1 }}>
        <div className="flex items-center justify-between bg-stand px-[14px] py-[8px]">
          <span className="font-pixel text-[18px] text-paper">YOU</span>
          <span className="font-pixel text-[8px] text-paper/80">CREDENCIAL DE APOSTADOR · Nº {String(meta.sessions + 1).padStart(4, '0')}</span>
        </div>
        <div className="flex gap-[16px] p-[14px]">
          <div className="flex flex-col items-center gap-[10px]">
            <motion.div key={JSON.stringify(profile.portrait)} initial={{ scale: 0.96 }} animate={{ scale: 1 }} className="bg-ink p-[4px]">
              <PixelSprite rows={portrait.rows} palette={portrait.palette} pixel={8} />
            </motion.div>
            <button
              type="button"
              className="pixel-btn-small font-pixel flex items-center gap-[8px] text-[9px]"
              onClick={() => {
                sfx.magic();
                setProfile((p) => ({ ...p, portrait: randomPortrait() }));
              }}
            >
              <PixelSprite rows={DICE} palette={{ '#': COLORS.ink }} pixel={2} /> AL AZAR
            </button>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
            <label className="flex flex-col gap-[4px]">
              <span className="font-pixel text-[8px] text-[#5d5850]">NOMBRE</span>
              <input
                className="font-pixel w-full bg-paper px-[8px] py-[6px] text-[12px] uppercase text-ink outline-none win-inset"
                value={profile.name}
                maxLength={14}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value.toUpperCase() }))}
                onBlur={() => setProfile((p) => ({ ...p, name: p.name.trim() || 'APOSTADOR' }))}
              />
            </label>
            {LAYERS.map((l) => (
              <div key={l.key} className="flex items-center justify-between gap-[6px]">
                <span className="font-pixel w-[96px] text-[8px] text-[#5d5850]">{l.label}</span>
                <button type="button" className="win-btn touch-target-x font-pixel h-[20px] w-[22px] text-[8px]" onClick={() => cycle(l.key, -1)}>
                  ◀
                </button>
                <span className="font-term flex-1 text-center text-[19px] leading-none text-ink">{l.options[profile.portrait[l.key] % l.options.length]}</span>
                <button type="button" className="win-btn touch-target-x font-pixel h-[20px] w-[22px] text-[8px]" onClick={() => cycle(l.key, 1)}>
                  ▶
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-auto flex justify-between border-t-4 border-ink/20 px-[14px] py-[8px]">
          <span className="font-term text-[18px] text-[#5d5850]">VICTORIAS {meta.victories}</span>
          <span className="font-term text-[18px] text-[#5d5850]">RACHA MÁS LARGA {meta.bestStreak}</span>
          <span className="font-term text-[18px] text-[#5d5850]">SESIONES {meta.sessions}</span>
        </div>
      </motion.div>

      {/* Selector de reverso */}
      <div className="absolute left-[640px] top-[70px] flex w-[280px] flex-col items-center gap-[12px]">
        <span className="font-pixel text-[10px] text-paper">REVERSO DE CARTAS</span>
        <button type="button" className="top-btn font-pixel flex w-[120px] justify-center text-[12px]" onClick={() => moveBack(-1)}>
          ▲
        </button>
        <div className="relative h-[208px] w-[152px]">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={back.id}
              className="absolute left-0 top-0"
              style={{ width: 76, height: 104, scale: 2, transformOrigin: 'top left' }}
              initial={{ y: -40, opacity: 0, rotate: -6 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: 40, opacity: 0, rotate: 6 }}
              transition={{ duration: 0.2 }}
            >
              <CardBack design={back.id} />
            </motion.div>
          </AnimatePresence>
        </div>
        <button type="button" className="top-btn font-pixel flex w-[120px] justify-center text-[12px]" onClick={() => moveBack(1)}>
          ▼
        </button>
        <span className="font-pixel text-[10px] text-gold">{back.name}</span>
        <span className="font-term text-[18px] text-paper-shade">
          {backIdx + 1} / {CARD_BACKS.length} · SE USA EN TU MAZO
        </span>
      </div>
      </div>
    </div>
  );
}
