import { describe, expect, it } from 'vitest';
import {
  ALBUM,
  DECK_ORDER,
  STARTER_DECKS,
  chooseTarot,
  choosePath,
  claimCombat,
  createRun,
  discover,
  emptyMeta,
  isDeckUnlocked,
  isDifficultyUnlocked,
  DIFFICULTY_ORDER,
  mostPlayed,
  recordRunEnd,
  startRound,
  updateCombat,
  visibleAlbumKeys,
  type RunState,
} from './index';

const win = (r: RunState) => claimCombat(updateCombat(r, (c) => ({ ...c, phase: 'victory' })));

describe('mazos iniciales', () => {
  it('el Clásico es una baraja limpia de 20 cartas base', () => {
    const d = STARTER_DECKS.clasico.build('p');
    expect(d).toHaveLength(20);
    expect(d.every((c) => c.rarity === 'common' && !c.effect)).toBe(true);
  });

  it('cada mazo aplica su condición', () => {
    expect(createRun(1, { deckId: 'avaro' }).player).toMatchObject({ maxHp: 80, chips: 50 });
    expect(STARTER_DECKS.caos.build('p').filter((c) => c.rarity !== 'common')).toHaveLength(4);
    let r = createRun(1, { deckId: 'blindado' });
    if (r.screen.kind !== 'combat') throw new Error();
    expect(startRound(r.screen.combat).player.shield).toBeGreaterThanOrEqual(10);
    r = createRun(1, { deckId: 'blindado' });
    expect(r.deckId).toBe('blindado');
  });

  it('solo el Clásico está desbloqueado al principio; el resto se gana', () => {
    const m = emptyMeta();
    expect(DECK_ORDER.filter((d) => isDeckUnlocked(m, d))).toEqual(['clasico']);
    expect(isDeckUnlocked({ ...m, bossesDefeated: 1 }, 'avaro')).toBe(true);
    expect(isDeckUnlocked({ ...m, duelsWon: 10 }, 'blindado')).toBe(true);
    expect(isDeckUnlocked({ ...m, victories: 1 }, 'caos')).toBe(true);
  });
});

describe('dificultad', () => {
  it('Triple o nada sube la vida rival', () => {
    const a = createRun(9, { difficulty: 'seguro' });
    const b = createRun(9, { difficulty: 'triple' });
    if (a.screen.kind !== 'combat' || b.screen.kind !== 'combat') throw new Error();
    expect(b.screen.combat.enemy.maxHp).toBeGreaterThan(a.screen.combat.enemy.maxHp);
    expect(b.screen.combat.enemy.chips).toBeGreaterThan(a.screen.combat.enemy.chips);
  });
});

describe('tarot al derecho e invertido', () => {
  const tarot = (id: 'el-mundo' | 'la-muerte', reversed: boolean): RunState => ({
    ...createRun(4),
    screen: { kind: 'tarot', options: [{ id, reversed }], chipsGained: 0, abilityGained: null },
  });

  it('El Mundo al derecho cura y sube PV; invertido da monedas y baja PV', () => {
    const up = chooseTarot(tarot('el-mundo', false), 0);
    expect(up.player.maxHp).toBe(120);
    const rev = chooseTarot(tarot('el-mundo', true), 0);
    expect(rev.player.maxHp).toBe(90);
    expect(rev.player.chips).toBe(20 + 45);
    expect(rev.player.blessings).toEqual([{ id: 'el-mundo', reversed: true }]);
  });

  it('La Muerte invertida quema 3 cartas', () => {
    expect(chooseTarot(tarot('la-muerte', true), 0).player.deck).toHaveLength(17);
  });
});

describe('estadísticas persistentes', () => {
  it('registra partidas, rachas y carta más jugada', () => {
    let r = createRun(2);
    r = { ...r, stats: { ...r.stats, plays: { 'spades-4': 3, 'hearts-1': 1 }, blackjacks: 2, combatsWon: 3 }, screen: { kind: 'runWon' } };
    let m = recordRunEnd(emptyMeta(), r);
    m = recordRunEnd(m, r);
    expect(m).toMatchObject({ victories: 2, currentStreak: 2, bestStreak: 2, blackjacks: 4, duelsWon: 6 });
    expect(mostPlayed(m)).toEqual({ name: '4 DE PICAS', count: 6 });
    m = recordRunEnd(m, { ...r, screen: { kind: 'gameover' } });
    expect(m.currentStreak).toBe(0);
    expect(m.bestStreak).toBe(2);
  });

  it('el álbum incluye todas las cartas y se descubren al verlas', () => {
    expect(ALBUM.length).toBeGreaterThanOrEqual(70);
    expect(new Set(ALBUM.map((e) => e.key)).size).toBe(ALBUM.length);
    const r = win(createRun(3));
    const m = discover(emptyMeta(), visibleAlbumKeys(r));
    expect(m.discovered.length).toBeGreaterThanOrEqual(20);
    if (r.screen.kind !== 'reward') throw new Error();
    expect(m.discovered).toContain(r.screen.options[0].templateId);
    expect(discover(m, visibleAlbumKeys(r))).toBe(m);
  });

  it('cuenta blackjacks y jugadas por plantilla en combate', () => {
    let r = createRun(5);
    r = choosePath({ ...r, screen: { kind: 'path', options: [{ kind: 'duel', enemyId: 'crupier' }] } }, 0);
    if (r.screen.kind !== 'combat') throw new Error();
    const c = startRound(r.screen.combat);
    expect(Object.values(c.playerPlays).reduce((a, b) => a + b, 0)).toBe(1);
  });
});

describe('dificultades desbloqueables', () => {
  it('solo Ir a lo seguro empieza abierta; cada victoria abre la siguiente', () => {
    let m = emptyMeta();
    expect(DIFFICULTY_ORDER).toHaveLength(5);
    expect(DIFFICULTY_ORDER.filter((d) => isDifficultyUnlocked(m, d))).toEqual(['seguro']);
    const won = (difficulty: (typeof DIFFICULTY_ORDER)[number]): RunState => ({ ...createRun(1, { difficulty }), screen: { kind: 'runWon' } });
    m = recordRunEnd(m, won('seguro'));
    expect(DIFFICULTY_ORDER.filter((d) => isDifficultyUnlocked(m, d))).toEqual(['seguro', 'doble']);
    m = recordRunEnd(m, { ...won('doble'), screen: { kind: 'gameover' } });
    expect(isDifficultyUnlocked(m, 'triple')).toBe(false);
    m = recordRunEnd(m, won('doble'));
    expect(isDifficultyUnlocked(m, 'triple')).toBe(true);
    expect(isDifficultyUnlocked(m, 'todo')).toBe(false);
  });
});
