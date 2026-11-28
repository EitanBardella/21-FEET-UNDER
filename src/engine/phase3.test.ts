import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  FLOORS,
  NODES_PER_FLOOR,
  abilityBlocker,
  activateAbility,
  chooseReward,
  choosePath,
  chooseTarot,
  claimCombat,
  createCombat,
  createRun,
  enemyStep,
  eventAccept,
  eventBlocker,
  generateRoute,
  handTotal,
  isTurnOver,
  leaveEvent,
  playerHit,
  playerStand,
  resolveRound,
  shopBuyAbility,
  startRound,
  updateCombat,
  weakestCards,
  type AbilityId,
  type Card,
  type CombatState,
  type EventId,
  type Mods,
  type RunState,
} from './index';

const n = (id: string, value: number): Card => ({ id, templateId: `n${value}`, suit: 'none', value, rarity: 'common' });

interface Extra {
  abilities?: AbilityId[];
  enemyMods?: Mods;
  playerMods?: Mods;
  chips?: number;
}

/** Mazos en orden fijo: al iniciar la ronda roba primero el rival y luego el jugador. */
function setup(playerDeck: Card[], enemyDeck: Card[], extra: Extra = {}): CombatState {
  return createCombat({
    seed: 42,
    shuffle: false,
    abilities: extra.abilities,
    player: { name: 'P', maxHp: 100, chips: extra.chips ?? 0, deck: playerDeck, mods: extra.playerMods },
    enemy: { name: 'E', maxHp: 50, chips: 10, deck: enemyDeck, mods: extra.enemyMods },
  });
}

function runEnemy(s: CombatState): CombatState {
  let guard = 0;
  while (s.phase === 'enemy_turn' && !isTurnOver(s.enemy) && guard++ < 50) s = enemyStep(s);
  return s;
}

function playRound(s: CombatState, hits: number): CombatState {
  s = startRound(s);
  for (let i = 0; i < hits && s.phase === 'player_turn'; i++) s = playerHit(s);
  if (s.phase === 'player_turn') s = playerStand(s);
  return resolveRound(runEnemy(s));
}

function forceCombatEnd(r: RunState, phase: 'victory' | 'defeat'): RunState {
  return updateCombat(r, (c) => ({ ...c, phase }));
}

describe('fichas activas', () => {
  it('Double Down duplica el daño si ganás y es de 1 uso', () => {
    let s = startRound(setup([n('p1', 10), n('p2', 9)], [n('e1', 10), n('e2', 7)], { abilities: ['doubleDown'] }));
    s = activateAbility(s, 'doubleDown');
    expect(abilityBlocker(s, 'doubleDown')).toBe('YA USADA EN ESTE COMBATE');
    s = resolveRound(runEnemy(playerStand(playerHit(s)))); // 19 vs 17
    expect(s.lastResult).toMatchObject({ winner: 'player', damage: 4, doubled: true });
  });

  it('Intercambio cambia las últimas cartas y cada una vuelve a su dueño', () => {
    let s = startRound(setup([n('p1', 3), n('p2', 4)], [n('e1', 9), n('e2', 2), n('e3', 2), n('e4', 9), n('e5', 9)], { abilities: ['swap'] }));
    s = activateAbility(s, 'swap');
    expect(s.player.hand.map((c) => c.id)).toEqual(['e1']);
    expect(s.enemy.hand.map((c) => c.id)).toEqual(['p1']);
    s = startRound(resolveRound(runEnemy(playerStand(s))));
    expect(s.player.discardPile.map((c) => c.id)).toContain('p1');
    expect(s.enemy.discardPile.map((c) => c.id)).toContain('e1');
    expect(s.player.discardPile.some((c) => c.owner)).toBe(false);
  });

  it('Vistazo cuesta 3 monedas y revela la próxima carta', () => {
    let s = startRound(setup([n('p1', 3), n('p2', 7)], [n('e1', 9)], { abilities: ['peek'], chips: 5 }));
    s = activateAbility(s, 'peek');
    expect(s.player.chips).toBe(2);
    expect(s.flags.peek).toBe(true);
    expect(s.player.drawPile[0].id).toBe('p2');
    expect(abilityBlocker(s, 'peek')).not.toBeNull();
    s = playerHit(s);
    expect(s.flags.peek).toBe(false);
  });

  it('Seguro contra Bust deja el puntaje en 15', () => {
    let s = startRound(setup([n('p1', 10), n('p2', 9), n('p3', 9)], [n('e1', 10), n('e2', 2), n('e3', 10)], { abilities: ['bustInsurance'] }));
    s = activateAbility(s, 'bustInsurance');
    s = playerHit(playerHit(s));
    expect(s.player.status).toBe('bust');
    s = resolveRound(runEnemy(s));
    expect(s.lastResult?.playerScore).toBe(15);
  });

  it('Reciclaje cuesta 5 y descarta tu última carta', () => {
    let s = startRound(setup([n('p1', 8), n('p2', 9)], [n('e1', 10)], { abilities: ['recycle'], chips: 5 }));
    s = activateAbility(playerHit(s), 'recycle');
    expect(handTotal(s.player.hand)).toBe(8);
    expect(s.player.chips).toBe(0);
    expect(s.player.discardPile.map((c) => c.id)).toEqual(['p2']);
  });

  it('Escudo de Emergencia da +8 y solo se usa en tu turno', () => {
    const s = activateAbility(startRound(setup([n('p1', 8)], [n('e1', 10)], { abilities: ['emergencyShield'] })), 'emergencyShield');
    expect(s.player.shield).toBe(8);
    const t = playerStand(startRound(setup([n('p1', 8)], [n('e1', 10)], { abilities: ['emergencyShield'] })));
    expect(abilityBlocker(t, 'emergencyShield')).toBe('SOLO EN TU TURNO');
  });
});

describe('jefes', () => {
  it('El Inspector gana los empates con 5 de daño', () => {
    const s = playRound(setup([n('p1', 10), n('p2', 8)], [n('e1', 10), n('e2', 8)], { enemyMods: BOSSES[0].mods }), 1);
    expect(s.lastResult).toMatchObject({ winner: 'enemy', damage: 5, tieBreak: true });
    expect(s.player.hp).toBe(95);
  });

  it('La Crupier Ciega juega su primera carta boca abajo hasta resolver', () => {
    let s = startRound(setup([n('p1', 5)], [n('e1', 9), n('e2', 9)], { enemyMods: BOSSES[1].mods }));
    expect(s.enemy.hiddenCardId).toBe('e1');
    s = runEnemy(playerStand(s));
    expect(s.enemy.hiddenCardId).toBe('e1');
    s = resolveRound(s);
    expect(s.enemy.hiddenCardId).toBeNull();
    expect(s.events.some((e) => e.type === 'reveal')).toBe(true);
  });

  it('El Gran Banquero tiene límite 24 y 5 de escudo por ronda', () => {
    const s = startRound(setup([n('p1', 5)], [n('e1', 9)], { enemyMods: BOSSES[2].mods }));
    expect(s.enemy.bustLimit).toBe(24);
    expect(s.enemy.shield).toBe(5);
  });
});

describe('ruta y run', () => {
  it('5 nodos: duelo, 3 variables (fijos o bifurcaciones) y jefe; 1-2 servicios', () => {
    for (let seed = 0; seed < 60; seed++) {
      const route = generateRoute(createRun(seed));
      expect(route).toHaveLength(NODES_PER_FLOOR);
      expect(route[0].options).toEqual([expect.objectContaining({ kind: 'duel' })]);
      expect(route[4].options).toEqual([expect.objectContaining({ kind: 'boss' })]);
      const services = route.flatMap((x) => x.options).filter((o) => o.kind === 'shop' || o.kind === 'tavern').length;
      expect(services).toBeGreaterThanOrEqual(1);
      expect(services).toBeLessThanOrEqual(2);
      for (const node of route) expect(node.options.length).toBeLessThanOrEqual(2);
    }
  });

  it('el camino muestra las opciones del nodo actual de la ruta', () => {
    const r = chooseReward(claimCombat(forceCombatEnd(createRun(5), 'victory')), null);
    if (r.screen.kind !== 'path') throw new Error();
    expect(r.screen.options).toEqual(r.route[1].options);
  });

  it('jefe: Tarot obligatorio + ficha activa; el Tarot pasa de piso', () => {
    let r: RunState = createRun(3);
    r = { ...r, step: 4, screen: { kind: 'path', options: r.route[4].options } };
    r = choosePath(r, 0);
    if (r.screen.kind !== 'combat') throw new Error();
    expect(r.screen.combat.isBoss).toBe(true);
    expect(r.screen.combat.enemyId).toBe('inspector');
    r = claimCombat(forceCombatEnd(r, 'victory'));
    if (r.screen.kind !== 'tarot') throw new Error();
    expect(r.screen.options).toHaveLength(2);
    expect(r.player.abilities).toHaveLength(2);
    const next = chooseTarot(r, 0);
    expect(next.floor).toBe(2);
    expect(next.step).toBe(0);
    expect(next.player.blessings).toEqual([r.screen.options[0]]);
    expect(next.route[4].options[0].enemyId).toBe('ciega');
  });

  it('El Mundo sube PV máximos; las lecturas entran al combate como reglas', () => {
    let r: RunState = { ...createRun(8), screen: { kind: 'tarot', options: [{ id: 'el-mundo', reversed: false }, { id: 'la-luna', reversed: false }], chipsGained: 0, abilityGained: null } };
    r = chooseTarot(r, 0);
    expect(r.player.maxHp).toBe(120);
    expect(r.player.hp).toBe(120);
    let t: RunState = { ...createRun(8), screen: { kind: 'tarot', options: [{ id: 'la-luna', reversed: false }, { id: 'el-mundo', reversed: false }], chipsGained: 0, abilityGained: null } };
    t = chooseTarot(t, 0);
    t = choosePath({ ...t, screen: { kind: 'path', options: [{ kind: 'duel', enemyId: 'crupier' }] } }, 0);
    if (t.screen.kind !== 'combat') throw new Error();
    expect(startRound(t.screen.combat).player.shield).toBeGreaterThanOrEqual(4);
  });

  it('vencer al jefe del piso 3 gana la run', () => {
    let r: RunState = { ...createRun(6), floor: FLOORS };
    r = choosePath({ ...r, screen: { kind: 'path', options: [{ kind: 'boss', enemyId: 'banquero' }] } }, 0);
    r = claimCombat(forceCombatEnd(r, 'victory'));
    expect(r.screen.kind).toBe('runWon');
    expect(r.stats.combatsWon).toBe(1);
  });

  it('la tienda vende una ficha activa si hay lugar', () => {
    let r = createRun(12);
    r = choosePath({ ...r, player: { ...r.player, chips: 100 }, screen: { kind: 'path', options: [{ kind: 'shop' }] } }, 0);
    if (r.screen.kind !== 'shop' || !r.screen.abilityOffer) throw new Error();
    const { id, price } = r.screen.abilityOffer;
    r = shopBuyAbility(r);
    expect(r.player.abilities).toContain(id);
    expect(r.player.chips).toBe(100 - price);
  });
});

describe('eventos', () => {
  const at = (eventId: EventId, chips = 50): RunState => {
    const r = createRun(21);
    return { ...r, player: { ...r.player, chips }, screen: { kind: 'event', eventId, result: null } };
  };

  it('Apuesta a ciegas: 15 monedas por una carta rara', () => {
    const r = eventAccept(at('apuesta'));
    expect(r.player.chips).toBe(35);
    expect(r.player.deck.at(-1)?.rarity).toBe('rare');
    expect(eventBlocker(at('apuesta', 10))).not.toBeNull();
    expect(leaveEvent(r).screen.kind).toBe('path');
  });

  it('Pacto de sangre: -15 PV máximos y quema las 2 cartas más débiles', () => {
    const base = at('pacto');
    const weak = weakestCards(base.player.deck).map((c) => c.id);
    const r = eventAccept(base);
    expect(r.player.maxHp).toBe(85);
    expect(r.player.deck).toHaveLength(18);
    expect(r.player.deck.some((c) => weak.includes(c.id))).toBe(false);
  });

  it('Duplicador clona la carta elegida; Mesa abandonada da una ficha', () => {
    const base = at('duplicador');
    expect(eventAccept(base, base.player.deck[0].id).player.deck).toHaveLength(21);
    expect(eventAccept(at('mesa')).player.abilities).toHaveLength(2);
  });
});

describe('estadísticas', () => {
  it('cuenta cartas jugadas y mayor daño', () => {
    const s = playRound(setup([n('p1', 10), n('p2', 9)], [n('e1', 10), n('e2', 6), n('e3', 10)]), 1);
    expect(s.playerCardsPlayed).toBe(2);
    expect(s.maxDamageDealt).toBe(19);
  });
});
