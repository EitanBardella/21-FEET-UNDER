import { createContext, useCallback, useContext, useMemo, useState, type PointerEvent, type ReactNode } from 'react';
import { RARITY_NAMES, cardTitle, describeCard, type Card } from '../engine';
import { COLORS } from './sprites';

/** Lo que se muestra en el panel inferior al inspeccionar algo (carta, ficha, nodo). */
export interface InfoItem {
  title: string;
  tag?: string;
  color: string;
  lines: string[];
}

export function rarityColor(c: Card): string {
  return c.rarity === 'tarot' || c.rarity === 'rare' ? COLORS.gold : c.rarity === 'special' ? COLORS.paper : COLORS.paperShade;
}

export function cardInfo(c: Card): InfoItem {
  return { title: cardTitle(c), tag: RARITY_NAMES[c.rarity], color: rarityColor(c), lines: describeCard(c) };
}

export const HIDDEN_CARD_INFO: InfoItem = {
  title: 'CARTA OCULTA',
  tag: 'JEFE',
  color: COLORS.paperShade,
  lines: ['LA CRUPIER CIEGA JUEGA SU PRIMERA CARTA BOCA ABAJO.', 'SE REVELA CUANDO AMBOS SE PLANTEN.'],
};

interface InspectCtx {
  item: InfoItem | null;
  setItem: (c: InfoItem | null) => void;
}

const Ctx = createContext<InspectCtx>({ item: null, setItem: () => {} });

export function InspectProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<InfoItem | null>(null);
  const value = useMemo(() => ({ item, setItem }), [item]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInspected() {
  return useContext(Ctx);
}

/** Props para que un elemento se muestre en el panel al pasar el mouse o tocarlo. */
export function useInspectHandlers() {
  const { setItem } = useContext(Ctx);
  return useCallback(
    (target: Card | InfoItem) => {
      const info = 'templateId' in target ? cardInfo(target) : target;
      return {
        onPointerEnter: (e: PointerEvent) => {
          if (e.pointerType === 'mouse') setItem(info);
        },
        onPointerLeave: (e: PointerEvent) => {
          if (e.pointerType === 'mouse') setItem(null);
        },
        onPointerDown: () => setItem(info),
      };
    },
    [setItem],
  );
}
