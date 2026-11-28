import type { Card } from './types';

export const BUST_LIMIT = 21;

export function cardValue(c: Card): number {
  return c.runtimeValue ?? c.value;
}

/** Total de la mano. Los Ases Flexibles valen 11, o 1 si con 11 te pasarías. */
export function handTotal(hand: readonly Card[], limit = BUST_LIMIT): number {
  let total = 0;
  let flex = 0;
  for (const c of hand) {
    if (c.effect?.type === 'flexAce') {
      total += 11;
      flex++;
    } else {
      total += cardValue(c);
    }
  }
  while (total > limit && flex > 0) {
    total -= 10;
    flex--;
  }
  return total;
}

export function isBust(hand: readonly Card[], limit = BUST_LIMIT): boolean {
  return handTotal(hand, limit) > limit;
}

/** Puntaje que cuenta para el daño: pasarse = 0, nunca negativo. */
export function finalScore(hand: readonly Card[], limit = BUST_LIMIT): number {
  const total = handTotal(hand, limit);
  return total > limit ? 0 : Math.max(0, total);
}
