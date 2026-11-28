import { catalogCard, normalCard } from './cards';
import type { Card, Mods, Suit } from './types';

export type DeckId = 'clasico' | 'avaro' | 'blindado' | 'caos';
export type Difficulty = 'seguro' | 'doble' | 'triple' | 'cuadruple' | 'todo';

export interface StarterDeck {
  id: DeckId;
  name: string;
  description: string;
  /** Texto de la condición para desbloquearlo. */
  unlock: string;
  maxHp: number;
  coins: number;
  mods?: Mods;
  build(prefix: string): Card[];
}

type NormalSuit = Exclude<Suit, 'none'>;

function makeDeck(prefix: string, normals: [NormalSuit, number[]][], specials: string[] = []): Card[] {
  let n = 0;
  const id = () => `${prefix}${n++}`;
  const out: Card[] = [];
  for (const [suit, values] of normals) for (const v of values) out.push(normalCard(id(), suit, v));
  for (const t of specials) out.push(catalogCard(t, id()));
  return out;
}

export const STARTER_DECKS: Record<DeckId, StarterDeck> = {
  clasico: {
    id: 'clasico',
    name: 'MAZO CLÁSICO',
    description: '100 PV. BARAJA LIMPIA DE 20 CARTAS BASE, SIN SORPRESAS.',
    unlock: 'DISPONIBLE DESDE EL INICIO',
    maxHp: 100,
    coins: 20,
    build: (p) =>
      makeDeck(p, [
        ['spades', [2, 4, 5, 7, 9]],
        ['hearts', [1, 3, 5, 6, 8]],
        ['diamonds', [2, 3, 5, 7, 8]],
        ['clubs', [3, 4, 6, 8, 10]],
      ]),
  },
  avaro: {
    id: 'avaro',
    name: 'MAZO DEL AVARO',
    description: '+30 MONEDAS INICIALES PERO -20 PV MÁX. MÁS DIAMANTES.',
    unlock: 'VENCE A TU PRIMER JEFE',
    maxHp: 80,
    coins: 50,
    build: (p) =>
      makeDeck(p, [
        ['spades', [3, 5, 7]],
        ['hearts', [2, 4, 6, 8]],
        ['diamonds', [1, 2, 3, 4, 5, 6, 7, 8, 9]],
        ['clubs', [4, 6, 9, 10]],
      ]),
  },
  blindado: {
    id: 'blindado',
    name: 'MAZO BLINDADO',
    description: 'EMPIEZAS CADA COMBATE CON 10 DE ESCUDO. MÁS PICAS.',
    unlock: 'GANA 10 DUELOS EN TOTAL',
    maxHp: 100,
    coins: 15,
    mods: { firstRoundShield: 10 },
    build: (p) =>
      makeDeck(p, [
        ['spades', [1, 2, 3, 4, 5, 6, 7, 8, 9]],
        ['hearts', [2, 5, 7]],
        ['diamonds', [3, 6, 8]],
        ['clubs', [4, 6, 8, 10, 2]],
      ]),
  },
  caos: {
    id: 'caos',
    name: 'MAZO DEL CAOS',
    description: '90 PV. INCLUYE 4 CARTAS ESPECIALES DESDE EL INICIO.',
    unlock: 'GANA UNA PARTIDA COMPLETA',
    maxHp: 90,
    coins: 20,
    build: (p) =>
      makeDeck(
        p,
        [
          ['spades', [2, 5, 8, 9]],
          ['hearts', [1, 4, 6, 9]],
          ['diamonds', [3, 5, 7, 8]],
          ['clubs', [3, 6, 7, 10]],
        ],
        ['as-flexible', 'espejo', 'dado-cargado', 'quemadura'],
      ),
  },
};

export const DECK_ORDER: DeckId[] = ['clasico', 'avaro', 'blindado', 'caos'];

export interface DifficultyInfo {
  id: Difficulty;
  name: string;
  description: string;
  /** Texto del requisito para desbloquearla. */
  unlock: string;
  /** Dificultad que hay que ganar para desbloquearla (null = abierta desde el inicio). */
  requires: Difficulty | null;
  hpMult: number;
  coinMult: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyInfo> = {
  seguro: { id: 'seguro', name: 'IR A LO SEGURO', description: 'RIVALES NORMALES. RECOMPENSAS NORMALES.', unlock: 'DISPONIBLE DESDE EL INICIO', requires: null, hpMult: 1, coinMult: 1 },
  doble: { id: 'doble', name: 'DOBLE O NADA', description: 'RIVALES +35% PV. MONEDAS x1,5.', unlock: 'GANA TU PRIMERA PARTIDA', requires: 'seguro', hpMult: 1.35, coinMult: 1.5 },
  triple: { id: 'triple', name: 'TRIPLE O NADA', description: 'RIVALES +70% PV. MONEDAS x2.', unlock: 'GANA EN DOBLE O NADA', requires: 'doble', hpMult: 1.7, coinMult: 2 },
  cuadruple: { id: 'cuadruple', name: 'CUADRUPLE O NADA', description: 'RIVALES +110% PV. MONEDAS x2,5.', unlock: 'GANA EN TRIPLE O NADA', requires: 'triple', hpMult: 2.1, coinMult: 2.5 },
  todo: { id: 'todo', name: 'APOSTARLO TODO', description: 'RIVALES +160% PV. MONEDAS x3. SIN PIEDAD.', unlock: 'GANA EN CUÁDRUPLE O NADA', requires: 'cuadruple', hpMult: 2.6, coinMult: 3 },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['seguro', 'doble', 'triple', 'cuadruple', 'todo'];
