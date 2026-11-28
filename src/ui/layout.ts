import type { Side } from '../engine';

/** Resolución lógica del escenario (16:9). Todo se posiciona en estas coordenadas. */
export const STAGE_W = 960;
export const STAGE_H = 540;

export const CARD_W = 76;
export const CARD_H = 104;

export interface Point {
  x: number;
  y: number;
}

export const HAND_ZONES: Record<Side, { x: number; y: number; w: number }> = {
  player: { x: 36, y: 190, w: 368 },
  enemy: { x: 556, y: 190, w: 368 },
};

export const DECK_POS: Record<Side, Point> = {
  player: { x: 40, y: 404 },
  enemy: { x: 844, y: 404 },
};

export const DISCARD_POS: Record<Side, Point> = {
  player: { x: 132, y: 404 },
  enemy: { x: 752, y: 404 },
};

/** Posición y rotación de la carta i en un abanico horizontal. */
export function handSlot(side: Side, index: number, count: number): Point & { rotate: number } {
  const zone = HAND_ZONES[side];
  const step = count > 1 ? Math.min(58, (zone.w - CARD_W) / (count - 1)) : 0;
  const total = CARD_W + step * (count - 1);
  const offset = index - (count - 1) / 2;
  return {
    x: zone.x + (zone.w - total) / 2 + index * step,
    y: zone.y + Math.abs(offset) * Math.abs(offset) * 1.6,
    rotate: offset * 3,
  };
}
