import { catalogCard, normalCard } from './cards';
import type { AiProfile, Card, Mods, Suit } from './types';

export interface EnemyArchetype {
  id: string;
  name: string;
  /** Frase corta para el cartel del camino. */
  epithet: string;
  maxHp: number;
  chips: number;
  ai: AiProfile;
  boss?: boolean;
  /** Regla pasiva (jefes). */
  rule?: string;
  mods?: Mods;
  buildDeck(prefix: string): Card[];
}

type NormalSuit = Exclude<Suit, 'none'>;

function deck(prefix: string, normals: [NormalSuit, number[]][], specials: string[] = []): Card[] {
  let n = 0;
  const id = () => `${prefix}${n++}`;
  const out: Card[] = [];
  for (const [suit, values] of normals) for (const v of values) out.push(normalCard(id(), suit, v));
  for (const t of specials) out.push(catalogCard(t, id()));
  return out;
}

const R = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const ENEMIES: readonly EnemyArchetype[] = [
  {
    id: 'crupier',
    name: 'CRUPIER HUESUDO',
    epithet: 'EQUILIBRADO',
    maxHp: 34,
    chips: 12,
    ai: { risk: 17 },
    buildDeck: (p) => deck(p, [['clubs', R(1, 10)], ['hearts', R(1, 10)]]),
  },
  {
    id: 'condesa',
    name: 'LA CONDESA ROTA',
    epithet: 'SE CURA',
    maxHp: 30,
    chips: 14,
    ai: { risk: 15 },
    buildDeck: (p) => deck(p, [['hearts', R(1, 10)], ['diamonds', R(1, 8)]], ['vital', 'balsamo']),
  },
  {
    id: 'usurero',
    name: 'EL USURERO',
    epithet: 'CODICIOSO',
    maxHp: 28,
    chips: 22,
    ai: { risk: 18 },
    buildDeck: (p) => deck(p, [['diamonds', R(1, 10)], ['diamonds', R(1, 9)]], ['soborno']),
  },
  {
    id: 'caballero',
    name: 'CABALLERO OXIDADO',
    epithet: 'ACORAZADO',
    maxHp: 38,
    chips: 12,
    ai: { risk: 16 },
    buildDeck: (p) => deck(p, [['spades', R(1, 10)], ['spades', R(1, 8)]], ['broquel', 'muralla']),
  },
];

/** Un jefe por piso, cada uno con una regla pasiva visible en el HUD. */
export const BOSSES: readonly EnemyArchetype[] = [
  {
    id: 'inspector',
    name: 'EL INSPECTOR',
    epithet: 'JEFE DEL PISO 1',
    rule: 'GANA LOS EMPATES: SI EMPATAN, TE HACE 5 DE DAÑO',
    maxHp: 60,
    chips: 35,
    ai: { risk: 17 },
    boss: true,
    mods: { tieDamage: 5 },
    buildDeck: (p) => deck(p, [['clubs', R(1, 10)], ['spades', R(2, 10)]], ['garrote', 'piedra']),
  },
  {
    id: 'ciega',
    name: 'LA CRUPIER CIEGA',
    epithet: 'JEFE DEL PISO 2',
    rule: 'SU PRIMERA CARTA DE CADA RONDA VA BOCA ABAJO',
    maxHp: 58,
    chips: 45,
    ai: { risk: 17 },
    boss: true,
    mods: { blindFirst: true },
    buildDeck: (p) => deck(p, [['hearts', R(1, 10)], ['clubs', R(2, 10)]], ['verdugo', 'balsamo']),
  },
  {
    id: 'banquero',
    name: 'EL GRAN BANQUERO',
    epithet: 'JEFE DEL PISO 3',
    rule: 'SU LIMITE ES 24 Y EMPIEZA CADA RONDA CON 5 DE ESCUDO',
    maxHp: 64,
    chips: 80,
    ai: { risk: 19 },
    boss: true,
    mods: { baseLimit: 24, startShield: 5 },
    buildDeck: (p) => deck(p, [['diamonds', R(1, 10)], ['spades', R(1, 10)]], ['lingote', 'muralla', 'verdugo']),
  },
];

export function bossForFloor(floor: number): EnemyArchetype {
  return BOSSES[Math.min(floor, BOSSES.length) - 1];
}

export function getEnemy(id: string): EnemyArchetype {
  const e = ENEMIES.find((x) => x.id === id) ?? BOSSES.find((x) => x.id === id);
  if (!e) throw new Error(`Rival desconocido: ${id}`);
  return e;
}

/** Escala PV y botín según el piso. */
export function scaledStats(e: EnemyArchetype, floor: number) {
  const mult = 1 + 0.35 * (floor - 1);
  return { maxHp: Math.round(e.maxHp * mult), chips: Math.round(e.chips * mult) };
}
