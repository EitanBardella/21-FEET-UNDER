import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  CATALOG,
  ENEMIES,
  REMOVE_PRICE,
  TAVERN_HEAL,
  buildPlayerStarterDeck,
  canUpgrade,
  catalogCard,
  chooseReward,
  choosePath,
  claimCombat,
  createCombat,
  createRun,
  describeCard,
  enemyStep,
  finalScore,
  handTotal,
  isTurnOver,
  leaveShop,
  normalCard,
  playerHit,
  playerStand,
  resolveRound,
  shopBuy,
  shopRemove,
  shouldEnemyHit,
  shuffle,
  startRound,
  tavernDuplicate,
  tavernRest,
  tavernUpgrade,
  updateCombat,
  upgradeCard,
  type Card,
  type CombatState,
  type RunState,
} from './index';

/** Carta neutra (sin palo ni efecto) para probar valores puros. */
const n = (id: string, value: number): Card => ({ id, templateId: `n${value}`, suit: 'none', value, rarity: 'common' });
const sp = (id: string) => catalogCard(id, `x-${id}`);

/**
 * Combate con mazos en orden fijo. Ojo: al iniciar la ronda roba primero
 * el rival (enemyDeck[0]) y después el jugador (playerDeck[0]).
 */
function setup(playerDeck: Card[], enemyDeck: Card[], hp = { player: 100, enemy: 50 }): CombatState {
  return createCombat({
    seed: 42,
    shuffle: false,
    player: { name: 'P', maxHp: 100, hp: hp.player, deck: playerDeck },
    enemy: { name: 'E', maxHp: 50, hp: hp.enemy, chips: 10, deck: enemyDeck },
  });
}

function runEnemy(s: CombatState): CombatState {
  let guard = 0;
  while (s.phase === 'enemy_turn' && !isTurnOver(s.enemy) && guard++ < 50) s = enemyStep(s);
  return s;
}

/** Juega una ronda completa: el jugador pide `hits` veces y se planta. */
function playRound(s: CombatState, hits: number): CombatState {
  s = startRound(s);
  for (let i = 0; i < hits && s.phase === 'player_turn'; i++) s = playerHit(s);
  if (s.phase === 'player_turn') s = playerStand(s);
  return resolveRound(runEnemy(s));
}

describe('catálogo y mazos', () => {
  it('hay al menos 15 cartas especiales con ids únicos e incluye las pedidas', () => {
    const nonCommon = CATALOG.filter((t) => t.rarity !== 'common');
    expect(nonCommon.length).toBeGreaterThanOrEqual(15);
    expect(new Set(CATALOG.map((t) => t.templateId)).size).toBe(CATALOG.length);
    for (const id of ['as-flexible', 'anulador', 'espejo', 'quemadura', 'el-loco', 'la-muerte']) {
      expect(CATALOG.some((t) => t.templateId === id)).toBe(true);
    }
    expect(CATALOG.filter((t) => t.rarity === 'tarot').length).toBeGreaterThanOrEqual(2);
  });

  it('el mazo inicial tiene 20 cartas de ids únicos', () => {
    const deck = buildPlayerStarterDeck();
    expect(deck).toHaveLength(20);
    expect(new Set(deck.map((x) => x.id)).size).toBe(20);
  });

  it('hay 4 arquetipos de rival y 3 jefes, todos con mazo válido', () => {
    expect(ENEMIES.length).toBeGreaterThanOrEqual(4);
    for (const e of [...ENEMIES, ...BOSSES]) {
      const d = e.buildDeck('t');
      expect(d.length).toBeGreaterThanOrEqual(18);
      expect(new Set(d.map((c) => c.id)).size).toBe(d.length);
    }
  });

  it('todas las cartas tienen descripción', () => {
    for (const t of CATALOG) expect(describeCard(catalogCard(t.templateId, 'd')).length).toBeGreaterThanOrEqual(1);
  });
});

describe('puntaje', () => {
  it('suma valores incluyendo negativos y pasarse vale 0', () => {
    expect(handTotal([n('a', 10), n('b', -3), n('c', 5)])).toBe(12);
    expect(finalScore([n('a', 10), n('b', 10), n('c', 5)])).toBe(0);
    expect(finalScore([n('a', -2)])).toBe(0);
  });

  it('el As Flexible vale 11 o 1', () => {
    const ace = sp('as-flexible');
    expect(handTotal([ace, n('a', 9)])).toBe(20);
    expect(handTotal([ace, n('a', 9), n('b', 5)])).toBe(15);
    expect(handTotal([ace, { ...ace, id: 'ace2' }])).toBe(12);
  });

  it('respeta un límite distinto de 21', () => {
    expect(finalScore([n('a', 10), n('b', 10), n('c', 4)], 24)).toBe(24);
  });
});

describe('rng', () => {
  it('shuffle es determinista y no muta', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffle(input, 7)[0]).toEqual(shuffle(input, 7)[0]);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('ronda', () => {
  it('al iniciar, roba el rival y luego el jugador', () => {
    const s = startRound(setup([n('p1', 5), n('p2', 6)], [n('e1', 7)]));
    expect(s.phase).toBe('player_turn');
    expect(s.player.hand.map((x) => x.id)).toEqual(['p1']);
    expect(s.enemy.hand.map((x) => x.id)).toEqual(['e1']);
  });

  it('superar 21 es bust y llegar a 21 planta automáticamente', () => {
    let s = startRound(setup([n('p1', 10), n('p2', 9), n('p3', 5)], [n('e1', 7)]));
    s = playerHit(playerHit(s));
    expect(s.player.status).toBe('bust');
    expect(s.phase).toBe('enemy_turn');

    let t = startRound(setup([n('p1', 10), n('p2', 11)], [n('e1', 7)]));
    t = playerHit(t);
    expect(t.player.status).toBe('stood');
  });

  it('el daño es la diferencia de puntaje y empate no hace daño', () => {
    // Rival: 10 -> pide 6 -> 16 (pierde vs 19, arriesga) -> 26 bust.
    let s = playRound(setup([n('p1', 10), n('p2', 9)], [n('e1', 10), n('e2', 6), n('e3', 10)]), 1);
    expect(s.lastResult).toMatchObject({ playerScore: 19, enemyScore: 0, winner: 'player', damage: 19 });
    expect(s.enemy.hp).toBe(31);

    s = playRound(setup([n('p1', 10), n('p2', 8)], [n('e1', 10), n('e2', 8)]), 1);
    expect(s.lastResult?.winner).toBe('tie');
    expect(s.player.hp).toBe(100);
  });

  it('victoria: el rival en 0 PV y el jugador cobra sus fichas', () => {
    const s = playRound(setup([n('p1', 10), n('p2', 10)], [n('e1', 1), n('e2', 1)], { player: 100, enemy: 5 }), 1);
    expect(s.phase).toBe('victory');
    expect(s.player.chips).toBe(10);
  });
});

describe('palos', () => {
  it('corazones curan, picas dan escudo, diamantes dan fichas', () => {
    let s = startRound(setup([normalCard('h', 'hearts', 2), normalCard('s', 'spades', 2), normalCard('d', 'diamonds', 2)], [n('e1', 5)], { player: 90, enemy: 50 }));
    expect(s.player.hp).toBe(91);
    s = playerHit(s);
    expect(s.player.shield).toBe(1);
    s = playerHit(s);
    expect(s.player.chips).toBe(1);
  });

  it('el escudo absorbe daño antes que los PV', () => {
    const muralla = sp('muralla'); // ♠4: +1 palo +8 efecto = 9 de escudo
    // Jugador: 4 (muralla). Rival: 10 -> 18 se planta. Daño 14: 9 al escudo, 5 a PV.
    const s = playRound(setup([muralla], [n('e1', 10), n('e2', 8)]), 0);
    expect(s.lastResult).toMatchObject({ winner: 'enemy', damage: 14, absorbed: 9 });
    expect(s.player.hp).toBe(95);
    expect(s.player.shield).toBe(0);
  });

  it('los tréboles suman daño si ganás la mano', () => {
    // Jugador ♣10 + ♣9 = 19 (+2 por tréboles). Rival 10 + 8 = 18. Daño = 1 + 2.
    const s = playRound(setup([normalCard('a', 'clubs', 10), normalCard('b', 'clubs', 9)], [n('e1', 10), n('e2', 8)]), 1);
    expect(s.lastResult).toMatchObject({ winner: 'player', base: 1, bonus: 2, damage: 3 });
  });

  it('el escudo se reinicia en cada ronda', () => {
    let s = startRound(setup([normalCard('s', 'spades', 2), n('p2', 3)], [n('e1', 5), n('e2', 5)]));
    expect(s.player.shield).toBe(1);
    s = resolveRound(runEnemy(playerStand(s)));
    s = startRound(s);
    expect(s.player.shield).toBe(0);
  });
});

describe('cartas especiales', () => {
  it('Anulador resta 3', () => {
    let s = startRound(setup([n('p1', 10), sp('anulador')], [n('e1', 5)]));
    s = playerHit(s);
    expect(handTotal(s.player.hand)).toBe(7);
  });

  it('Espejo copia la última carta del rival', () => {
    let s = startRound(setup([n('p1', 4), sp('espejo')], [n('e1', 9)]));
    s = playerHit(s);
    expect(s.player.hand[1].runtimeValue).toBe(9);
    expect(handTotal(s.player.hand)).toBe(13);
  });

  it('Quemadura descarta la última carta del rival', () => {
    let s = startRound(setup([n('p1', 4), sp('quemadura')], [n('e1', 9)]));
    s = playerHit(s);
    expect(s.enemy.hand).toHaveLength(0);
    expect(s.enemy.discardPile.map((c) => c.id)).toEqual(['e1']);
  });

  it('El Loco sube el límite a 24 solo esta ronda', () => {
    let s = startRound(setup([sp('el-loco'), n('p1', 10), n('p2', 10), n('p3', 3), n('p4', 5)], [n('e1', 10), n('e2', 10), n('e3', 10), n('e4', 10)]));
    expect(s.player.bustLimit).toBe(24);
    s = playerHit(playerHit(playerHit(s))); // 0 + 10 + 10 + 3 = 23
    expect(s.player.status).toBe('playing');
    s = resolveRound(runEnemy(playerStand(s)));
    expect(s.lastResult?.playerScore).toBe(23);
    s = startRound(s);
    expect(s.player.bustLimit).toBe(21);
  });

  it('La Muerte agrega +10 si ganás con exactamente 21', () => {
    // Jugador: Muerte(1) + 10 + 10 = 21. Rival: 10 + 8 = 18.
    const s = playRound(setup([sp('la-muerte'), n('p1', 10), n('p2', 10)], [n('e1', 10), n('e2', 8)]), 2);
    expect(s.lastResult).toMatchObject({ winner: 'player', base: 3, bonus: 10, damage: 13 });
  });

  it('Vampiro cura la mitad del daño al ganar', () => {
    const s = playRound(setup([sp('vampiro'), n('p1', 10)], [n('e1', 10), n('e2', 2)], { player: 80, enemy: 50 }), 1);
    // ♥6 cura 1 al jugarse (81). 16 vs 12: daño 4 -> cura 2.
    expect(s.lastResult?.damage).toBe(4);
    expect(s.player.hp).toBe(83);
  });

  it('las mejoras aumentan el bonus de palo y el efecto', () => {
    const b = upgradeCard(sp('broquel'));
    expect(describeCard(b).join(' ')).toContain('+2 DE ESCUDO');
    expect(describeCard(b).join(' ')).toContain('OTORGA 6 DE ESCUDO');
    expect(canUpgrade(sp('espejo'))).toBe(false);
  });
});

describe('IA del rival', () => {
  it('decide según la situación y su perfil de riesgo', () => {
    expect(shouldEnemyHit(5, 0, true)).toBe(false);
    expect(shouldEnemyHit(11, 5, false)).toBe(true);
    expect(shouldEnemyHit(18, 15, false)).toBe(false);
    expect(shouldEnemyHit(16, 19, false, 21, 17)).toBe(true);
    expect(shouldEnemyHit(16, 19, false, 21, 15)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Bucle roguelike
// ---------------------------------------------------------------------------

function forceCombatEnd(r: RunState, phase: 'victory' | 'defeat', chipsBonus = 0): RunState {
  return updateCombat(r, (c) => ({ ...c, phase, player: { ...c.player, chips: c.player.chips + chipsBonus } }));
}

describe('run', () => {
  it('empieza en combate y al ganar ofrece 3 cartas', () => {
    let r = createRun(123);
    expect(r.screen.kind).toBe('combat');
    r = claimCombat(forceCombatEnd(r, 'victory', 12));
    expect(r.screen.kind).toBe('reward');
    if (r.screen.kind !== 'reward') return;
    expect(r.screen.options).toHaveLength(3);
    expect(r.screen.chipsGained).toBe(12);
    expect(r.player.chips).toBe(32);
    expect(r.step).toBe(1);
  });

  it('elegir recompensa agrega la carta; saltar no', () => {
    const r0 = claimCombat(forceCombatEnd(createRun(1), 'victory'));
    if (r0.screen.kind !== 'reward') throw new Error();
    const pick = r0.screen.options[0];
    const r1 = chooseReward(r0, pick.id);
    expect(r1.player.deck).toHaveLength(21);
    expect(r1.player.deck.some((c) => c.id === pick.id)).toBe(true);
    expect(r1.screen.kind).toBe('path');
    const r2 = chooseReward(r0, null);
    expect(r2.player.deck).toHaveLength(20);
  });

  it('taberna: curar 25 PV, mejorar o duplicar', () => {
    const base: RunState = { ...createRun(9), screen: { kind: 'tavern' } };
    const hurt = { ...base, player: { ...base.player, hp: 50 } };
    expect(tavernRest(hurt).player.hp).toBe(50 + TAVERN_HEAL);
    const target = base.player.deck[0];
    expect(tavernUpgrade(base, target.id).player.deck[0].level).toBe(1);
    const dup = tavernDuplicate(base, target.id);
    expect(dup.player.deck).toHaveLength(21);
    expect(dup.player.deck.filter((c) => c.templateId === target.templateId)).toHaveLength(2);
    expect(dup.screen.kind).toBe('path');
  });

  it('tienda: comprar 1 carta y eliminar 1 carta por 15 fichas', () => {
    let r = createRun(11);
    r = { ...r, player: { ...r.player, chips: 100 } };
    // Forzar una tienda desde un camino
    r = { ...r, screen: { kind: 'path', options: [{ kind: 'shop' }] } };
    r = choosePath(r, 0);
    if (r.screen.kind !== 'shop') throw new Error();
    const offer = r.screen.offers[0];
    r = shopBuy(r, offer.card.id);
    expect(r.player.chips).toBe(100 - offer.price);
    expect(r.player.deck).toHaveLength(21);
    // Solo se puede comprar una
    if (r.screen.kind !== 'shop') throw new Error();
    const again = shopBuy(r, r.screen.offers[0].card.id);
    expect(again).toBe(r);
    const chips = r.player.chips;
    r = shopRemove(r, r.player.deck[0].id);
    expect(r.player.chips).toBe(chips - REMOVE_PRICE);
    expect(r.player.deck).toHaveLength(20);
    r = leaveShop(r);
    expect(r.screen.kind).toBe('path');
  });

  it('perder termina la partida', () => {
    const r = claimCombat(forceCombatEnd(createRun(2), 'defeat'));
    expect(r.screen.kind).toBe('gameover');
  });

  it('los PV del jugador persisten entre combates', () => {
    let r = createRun(4);
    r = updateCombat(r, (c) => ({ ...c, phase: 'victory', player: { ...c.player, hp: 61 } }));
    r = claimCombat(r);
    expect(r.player.hp).toBe(61);
  });
});
