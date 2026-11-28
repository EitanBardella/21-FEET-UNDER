import { motion } from 'framer-motion';
import { useState } from 'react';
import { RARITY_NAMES, cardTitle, describeCard, type Card, type Suit } from '../engine';
import { sfx } from '../audio/sfx';
import { rarityColor } from './inspect';
import { ScaledCard } from './PlayingCard';

const SUIT_ORDER: Record<Suit, number> = { spades: 0, hearts: 1, diamonds: 2, clubs: 3, none: 4 };

export function sortCards(cards: readonly Card[]): Card[] {
  return [...cards].sort((a, b) => SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || a.value - b.value || a.id.localeCompare(b.id));
}

export interface DeckSection {
  label: string;
  cards: Card[];
}

export interface PickMode {
  confirmLabel: string;
  /** Si devuelve false la carta aparece apagada y no se puede elegir. */
  allowed?: (c: Card) => boolean;
  onConfirm: (c: Card) => void;
}

interface Props {
  title: string;
  sections: DeckSection[];
  pick?: PickMode;
  onClose: () => void;
}


/** Overlay pixel art que muestra cartas (mazo, descarte) y opcionalmente permite elegir una. */
export function DeckOverlay({ title, sections, pick, onClose }: Props) {
  const [hover, setHover] = useState<Card | null>(null);
  const [selected, setSelected] = useState<Card | null>(null);
  const shown = hover ?? selected;
  const total = sections.reduce((n, s) => n + s.cards.length, 0);
  const scale = total > 24 ? 0.58 : 0.66;

  return (
    <motion.div
      className="absolute inset-0 z-40 flex items-center justify-center bg-void/85"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="pixel-panel flex h-[500px] w-[900px] flex-col gap-[10px] p-[16px]"
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 26 }}
      >
        <div className="flex items-center justify-between">
          <span className="font-pixel text-[14px] text-gold">{title}</span>
          <button type="button" className="pixel-btn-small pixel-btn-dark font-pixel text-[10px]" onClick={onClose}>
            CERRAR ✕
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-[10px] overflow-y-auto pr-[6px]">
          {sections.map((sec) => (
            <div key={sec.label} className="flex flex-col gap-[8px]">
              <span className="font-pixel text-[8px] text-paper-shade">
                {sec.label} ({sec.cards.length})
              </span>
              <div className="flex flex-wrap gap-[8px]">
                {sec.cards.length === 0 && <span className="font-term text-[18px] text-paper-shade/60">VACÍO</span>}
                {sec.cards.map((c) => {
                  const allowed = !pick || (pick.allowed?.(c) ?? true);
                  const isSel = selected?.id === c.id;
                  return (
                    <motion.div
                      key={c.id}
                      className={`relative ${pick && allowed ? 'cursor-pointer' : ''}`}
                      style={{ opacity: allowed ? 1 : 0.3 }}
                      whileHover={{ y: -6 }}
                      animate={{ y: isSel ? -8 : 0 }}
                      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(c)}
                      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
                      onPointerDown={() => {
                        setSelected(c);
                        if (pick && allowed) sfx.select();
                      }}
                    >
                      <ScaledCard card={c} scale={scale} />
                      {isSel && pick && <div className="select-ring pointer-events-none absolute -inset-[4px]" />}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Inspección y confirmación */}
        <div className="pixel-inset flex h-[76px] items-center gap-[16px] bg-ink px-[14px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            {shown ? (
              <>
                <span className="font-pixel text-[11px]" style={{ color: rarityColor(shown) }}>
                  {cardTitle(shown)} <span className="text-[7px] text-paper-shade">· {RARITY_NAMES[shown.rarity]}</span>
                </span>
                <span className="font-term text-[18px] leading-[17px] text-paper">{describeCard(shown).join('  ')}</span>
              </>
            ) : (
              <span className="font-term text-[20px] text-paper-shade">
                {pick ? 'ELIGE UNA CARTA.' : 'PASA EL MOUSE O TOCA UNA CARTA PARA VER SU EFECTO.'}
              </span>
            )}
          </div>
          {pick && (
            <button
              type="button"
              className="pixel-btn-small font-pixel text-[10px] disabled:opacity-40"
              disabled={!selected || !(pick.allowed?.(selected) ?? true)}
              onClick={() => selected && pick.onConfirm(selected)}
            >
              {pick.confirmLabel}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
