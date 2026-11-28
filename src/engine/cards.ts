import type { Card, CardEffect, Rarity, Suit } from './types';

export interface CardTemplate {
  templateId: string;
  suit: Suit;
  value: number;
  rarity: Rarity;
  name?: string;
  effect?: CardEffect;
}

export function instantiate(t: CardTemplate, id: string): Card {
  const card: Card = { id, templateId: t.templateId, suit: t.suit, value: t.value, rarity: t.rarity };
  if (t.name) card.name = t.name;
  if (t.effect) card.effect = { ...t.effect };
  return card;
}

export function normalCard(id: string, suit: Exclude<Suit, 'none'>, value: number): Card {
  return { id, templateId: `${suit}-${value}`, suit, value, rarity: 'common' };
}

// ---------------------------------------------------------------------------
// Catálogo de cartas especiales, raras y de Tarot
// ---------------------------------------------------------------------------

export const CATALOG: readonly CardTemplate[] = [
  // Especiales sin palo
  { templateId: 'as-flexible', suit: 'none', value: 11, rarity: 'rare', name: 'AS FLEXIBLE', effect: { type: 'flexAce' } },
  { templateId: 'anulador', suit: 'none', value: -3, rarity: 'special', name: 'ANULADOR' },
  { templateId: 'espejo', suit: 'none', value: 0, rarity: 'rare', name: 'ESPEJO', effect: { type: 'mirror' } },
  { templateId: 'quemadura', suit: 'none', value: 1, rarity: 'rare', name: 'QUEMADURA', effect: { type: 'burn' } },
  { templateId: 'once-fijo', suit: 'none', value: 11, rarity: 'special', name: 'ONCE FIJO' },
  { templateId: 'dado-cargado', suit: 'none', value: 0, rarity: 'special', name: 'DADO', effect: { type: 'dice', sides: 6 } },
  // Corazones
  { templateId: 'vital', suit: 'hearts', value: 3, rarity: 'special', name: 'VITAL', effect: { type: 'heal', amount: 5 } },
  { templateId: 'balsamo', suit: 'hearts', value: 2, rarity: 'special', name: 'BALSAMO', effect: { type: 'heal', amount: 8 } },
  { templateId: 'vampiro', suit: 'hearts', value: 6, rarity: 'rare', name: 'VAMPIRO', effect: { type: 'lifesteal' } },
  // Tréboles
  { templateId: 'garrote', suit: 'clubs', value: 5, rarity: 'special', name: 'GARROTE', effect: { type: 'bonusDamage', amount: 4 } },
  { templateId: 'verdugo', suit: 'clubs', value: 8, rarity: 'rare', name: 'VERDUGO', effect: { type: 'bonusDamage', amount: 6 } },
  // Picas
  { templateId: 'broquel', suit: 'spades', value: 2, rarity: 'special', name: 'BROQUEL', effect: { type: 'shield', amount: 4 } },
  { templateId: 'muralla', suit: 'spades', value: 4, rarity: 'rare', name: 'MURALLA', effect: { type: 'shield', amount: 8 } },
  { templateId: 'piedra', suit: 'spades', value: 0, rarity: 'special', name: 'PIEDRA', effect: { type: 'shield', amount: 3 } },
  // Diamantes
  { templateId: 'soborno', suit: 'diamonds', value: 1, rarity: 'special', name: 'SOBORNO', effect: { type: 'chips', amount: 5 } },
  { templateId: 'lingote', suit: 'diamonds', value: 5, rarity: 'rare', name: 'LINGOTE', effect: { type: 'chips', amount: 8 } },
  // Tarot
  { templateId: 'el-loco', suit: 'none', value: 0, rarity: 'tarot', name: 'EL LOCO', effect: { type: 'bustLimit', limit: 24 } },
  { templateId: 'la-muerte', suit: 'none', value: 1, rarity: 'tarot', name: 'LA MUERTE', effect: { type: 'deathBlow', amount: 10 } },
  { templateId: 'la-torre', suit: 'none', value: 2, rarity: 'tarot', name: 'LA TORRE', effect: { type: 'breakShield' } },
  { templateId: 'el-sol', suit: 'none', value: 1, rarity: 'tarot', name: 'EL SOL', effect: { type: 'heal', amount: 12 } },
  { templateId: 'la-estrella', suit: 'none', value: 2, rarity: 'tarot', name: 'LA ESTRELLA', effect: { type: 'shield', amount: 12 } },
  { templateId: 'la-rueda', suit: 'none', value: 3, rarity: 'tarot', name: 'LA RUEDA', effect: { type: 'chips', amount: 12 } },
];

export function getTemplate(templateId: string): CardTemplate {
  const t = CATALOG.find((x) => x.templateId === templateId);
  if (!t) throw new Error(`Carta desconocida: ${templateId}`);
  return t;
}

export function catalogCard(templateId: string, id: string): Card {
  return instantiate(getTemplate(templateId), id);
}

// ---------------------------------------------------------------------------
// Mazos iniciales
// ---------------------------------------------------------------------------

/** Mazo inicial del jugador: 18 cartas normales de los 4 palos + As Flexible + Anulador. */
export function buildPlayerStarterDeck(prefix = 'p'): Card[] {
  let n = 0;
  const id = () => `${prefix}${n++}`;
  const cards: Card[] = [];
  for (const v of [2, 4, 6, 8, 10]) cards.push(normalCard(id(), 'spades', v));
  for (const v of [1, 3, 5, 7, 9]) cards.push(normalCard(id(), 'hearts', v));
  for (const v of [2, 4, 6, 8]) cards.push(normalCard(id(), 'diamonds', v));
  for (const v of [3, 5, 7, 10]) cards.push(normalCard(id(), 'clubs', v));
  cards.push(catalogCard('as-flexible', id()));
  cards.push(catalogCard('anulador', id()));
  return cards;
}
