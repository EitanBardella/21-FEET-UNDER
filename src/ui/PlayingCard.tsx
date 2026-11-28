import type { Card } from '../engine';
import { cardLabel } from '../engine';
import { PixelSprite } from './PixelSprite';
import { createContext, useContext } from 'react';
import { getCardBack, type CardBackId } from './cardBacks';
import { COLORS, HEART_SMALL, SUIT_SPRITES, isRedSuit } from './sprites';
import { CARD_H, CARD_W } from './layout';

/** Reverso elegido por el jugador (se aplica a su mazo). */
export const PlayerBackContext = createContext<CardBackId>('clasico');

export function usePlayerBack(): CardBackId {
  return useContext(PlayerBackContext);
}

const RARITY_CLASS: Record<Card['rarity'], string> = {
  common: '',
  special: 'pixel-card--special',
  rare: 'pixel-card--rare',
  tarot: 'pixel-card--tarot',
};

export function CardFace({ card }: { card: Card }) {
  const ink = isRedSuit(card.suit) ? COLORS.blood : COLORS.ink;
  const pal = { '#': card.suit === 'none' ? COLORS.gold : ink };
  const label = cardLabel(card);
  const named = card.rarity !== 'common';
  const labelSize = label.length > 2 ? 'text-[11px]' : 'text-[14px]';
  return (
    <div className={`pixel-card relative h-full w-full ${RARITY_CLASS[card.rarity]}`}>
      <div className="absolute left-[6px] top-[6px] flex flex-col items-start gap-[3px]">
        <span className={`font-pixel leading-none ${labelSize}`} style={{ color: ink }}>
          {label}
        </span>
        <PixelSprite rows={SUIT_SPRITES[card.suit]} palette={pal} pixel={2} />
      </div>
      <div className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 ${named ? 'top-[46%]' : 'top-1/2'}`}>
        <PixelSprite rows={SUIT_SPRITES[card.suit]} palette={pal} pixel={4} />
      </div>
      {named ? (
        <div
          className="absolute bottom-[8px] left-[4px] right-[6px] flex h-[14px] items-center justify-center gap-[3px]"
          style={{ background: card.rarity === 'tarot' ? COLORS.ink : COLORS.gold }}
        >
          {card.effect?.type === 'heal' && <PixelSprite rows={HEART_SMALL} palette={{ '#': COLORS.blood }} pixel={2} />}
          <span className="font-pixel whitespace-nowrap text-[6px] leading-none" style={{ color: card.rarity === 'tarot' ? COLORS.gold : COLORS.ink }}>
            {card.name}
          </span>
        </div>
      ) : (
        <div className="absolute bottom-[6px] right-[6px] flex rotate-180 flex-col items-start gap-[3px]">
          <span className={`font-pixel leading-none ${labelSize}`} style={{ color: ink }}>
            {label}
          </span>
          <PixelSprite rows={SUIT_SPRITES[card.suit]} palette={pal} pixel={2} />
        </div>
      )}
      {card.level ? (
        <span className="font-pixel absolute right-[5px] top-[5px] bg-gold px-[2px] text-[6px] leading-[8px] text-ink">+{card.level}</span>
      ) : null}
    </div>
  );
}

export function CardBack({ design }: { design?: CardBackId }) {
  const back = getCardBack(design);
  return (
    <div className="pixel-card-back h-full w-full">
      <PixelSprite rows={back.rows} palette={back.palette} pixel={4} style={{ width: CARD_W, height: CARD_H }} />
    </div>
  );
}

/** Carta con dos caras para animar el volteo con rotateY. */
export function FlipCard({ card, back }: { card: Card; back?: CardBackId }) {
  return (
    <div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
      <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden' }}>
        <CardFace card={card} />
      </div>
      <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
        <CardBack design={back} />
      </div>
    </div>
  );
}

/** Carta a otra escala (para overlays, recompensas y tienda). */
export function ScaledCard({ card, scale }: { card: Card; scale: number }) {
  return (
    <div style={{ width: CARD_W * scale, height: CARD_H * scale }}>
      <div style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <CardFace card={card} />
      </div>
    </div>
  );
}
