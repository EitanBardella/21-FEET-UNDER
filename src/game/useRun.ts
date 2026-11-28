import { useCallback, useEffect, type Dispatch, type SetStateAction } from 'react';
import { enemyStep, isTurnOver, resolveRound, startRound, updateCombat, type RunState } from '../engine';

/** Pausa entre manos: muestra el resultado y reparte la siguiente sola. */
export const ROUND_PAUSE_MS = 1600;

type SetRun = Dispatch<SetStateAction<RunState | null>>;

/** Maneja el ritmo del combate (IA del rival y reparto automático) sobre una run existente. */
export function useRunDriver(run: RunState, setRun: SetRun) {
  const act = useCallback((fn: (r: RunState) => RunState) => setRun((r) => (r ? fn(r) : r)), [setRun]);
  const skipPause = useCallback(() => act((r) => updateCombat(r, startRound)), [act]);

  const combat = run.screen.kind === 'combat' ? run.screen.combat : null;

  useEffect(() => {
    if (!combat) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    if (combat.phase === 'round_start' || combat.phase === 'round_over') {
      t = setTimeout(() => act((r) => updateCombat(r, startRound)), combat.phase === 'round_start' ? 700 : ROUND_PAUSE_MS);
    } else if (combat.phase === 'enemy_turn') {
      const done = isTurnOver(combat.enemy);
      t = setTimeout(() => act((r) => updateCombat(r, (c) => (isTurnOver(c.enemy) ? resolveRound(c) : enemyStep(c)))), done ? 750 : 850);
    }
    return () => clearTimeout(t);
  }, [combat, act]);

  return { act, skipPause };
}
