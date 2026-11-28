import type { Card, CardEffect, Suit } from './types';

export const SUIT_NAMES: Record<Suit, string> = {
  spades: 'PICAS',
  hearts: 'CORAZONES',
  diamonds: 'DIAMANTES',
  clubs: 'TREBOLES',
  none: 'SIN PALO',
};

export const RARITY_NAMES = {
  common: 'COMUN',
  special: 'ESPECIAL',
  rare: 'RARA',
  tarot: 'TAROT',
} as const;

/** Bonus base del palo: +1 por carta, +1 por nivel de mejora. */
export function suitBonus(card: Card): number {
  return card.suit === 'none' ? 0 : 1 + (card.level ?? 0);
}

function bump(amount: number): number {
  return Math.max(1, Math.ceil(amount / 2));
}

/** Cantidad del efecto especial teniendo en cuenta las mejoras. */
export function effectAmount(card: Card): number {
  const e = card.effect;
  if (!e || !('amount' in e)) return 0;
  return e.amount + (card.level ?? 0) * bump(e.amount);
}

export function canUpgrade(card: Card): boolean {
  return card.suit !== 'none' || (!!card.effect && 'amount' in card.effect);
}

export function upgradeCard(card: Card): Card {
  return { ...card, level: (card.level ?? 0) + 1 };
}

export function cardLabel(card: Card): string {
  const base = card.effect?.type === 'flexAce' ? 'A' : card.effect?.type === 'mirror' && card.runtimeValue === undefined ? '?' : card.effect?.type === 'dice' && card.runtimeValue === undefined ? '?' : String(card.runtimeValue ?? card.value);
  return card.level ? `${base}+` : base;
}

export function cardTitle(card: Card): string {
  const name = card.name ?? `${card.value} DE ${SUIT_NAMES[card.suit]}`;
  return card.level ? `${name} +${card.level}` : name;
}

function valueLine(card: Card): string {
  switch (card.effect?.type) {
    case 'flexAce':
      return 'VALOR: 11, O 1 SI CON 11 TE PASARÍAS.';
    case 'mirror':
      return card.runtimeValue !== undefined ? `VALOR: ${card.runtimeValue} (COPIADO).` : 'VALOR: COPIA LA ÚLTIMA CARTA DEL RIVAL.';
    case 'dice':
      return card.runtimeValue !== undefined
        ? `VALOR: ${card.runtimeValue} (TIRADA).`
        : `VALOR: 1 A ${card.effect.sides} AL AZAR AL JUGARSE.`;
    default:
      return card.value < 0 ? `VALOR: ${card.value} (RESTA ${-card.value} A TU TOTAL).` : `VALOR: ${card.value}.`;
  }
}

function suitLine(card: Card): string | null {
  const n = suitBonus(card);
  switch (card.suit) {
    case 'hearts':
      return `CORAZONES: CURA ${n} PV AL JUGARSE.`;
    case 'spades':
      return `PICAS: +${n} DE ESCUDO AL JUGARSE.`;
    case 'diamonds':
      return `DIAMANTES: +${n} FICHA${n > 1 ? 'S' : ''} AL JUGARSE.`;
    case 'clubs':
      return `TREBOLES: +${n} DE DAÑO SI GANAS LA MANO.`;
    default:
      return null;
  }
}

function effectLine(card: Card, e: CardEffect): string | null {
  const amt = effectAmount(card);
  switch (e.type) {
    case 'heal':
      return `CURA ${amt} PV AL JUGARSE.`;
    case 'shield':
      return `OTORGA ${amt} DE ESCUDO AL JUGARSE.`;
    case 'chips':
      return `GENERA ${amt} FICHAS AL JUGARSE.`;
    case 'bonusDamage':
      return `SI GANAS LA MANO: +${amt} DE DAÑO.`;
    case 'lifesteal':
      return 'SI GANAS LA MANO: TE CURAS LA MITAD DEL DAÑO.';
    case 'burn':
      return 'AL JUGARSE: DESCARTA LA ÚLTIMA CARTA DEL RIVAL.';
    case 'bustLimit':
      return `ESTA RONDA TU LÍMITE SUBE A ${e.limit} (TE PASAS CON ${e.limit + 1}).`;
    case 'deathBlow':
      return `SI GANAS CON EXACTAMENTE 21: +${amt} DE DAÑO.`;
    case 'breakShield':
      return 'AL JUGARSE: DESTRUYE TODO EL ESCUDO DEL RIVAL.';
    default:
      return null;
  }
}

/** Descripción exacta de la carta, línea por línea. */
export function describeCard(card: Card): string[] {
  const lines = [valueLine(card)];
  const s = suitLine(card);
  if (s) lines.push(s);
  if (card.effect) {
    const l = effectLine(card, card.effect);
    if (l) lines.push(l);
  }
  return lines;
}
