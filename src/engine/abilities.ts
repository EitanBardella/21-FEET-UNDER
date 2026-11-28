import type { AbilityId } from './types';

export interface AbilityInfo {
  id: AbilityId;
  name: string;
  /** 'combat' = 1 uso por combate; 'coins' = cuesta monedas cada vez. */
  usage: 'combat' | 'coins';
  cost: number;
  description: string;
  /** Precio en la tienda. */
  price: number;
}

export const MAX_ABILITIES = 3;
export const STARTING_ABILITY: AbilityId = 'emergencyShield';

export const ABILITIES: Record<AbilityId, AbilityInfo> = {
  doubleDown: {
    id: 'doubleDown',
    name: 'DOUBLE DOWN',
    usage: 'combat',
    cost: 0,
    description: 'DUPLICA EL DAÑO QUE INFLIJAS SI GANAS ESTA MANO.',
    price: 30,
  },
  swap: {
    id: 'swap',
    name: 'INTERCAMBIO',
    usage: 'combat',
    cost: 0,
    description: 'CAMBIA TU ÚLTIMA CARTA POR LA ÚLTIMA CARTA DEL RIVAL.',
    price: 25,
  },
  peek: {
    id: 'peek',
    name: 'VISTAZO',
    usage: 'coins',
    cost: 3,
    description: 'MIRA LA PRÓXIMA CARTA DE TU MAZO ANTES DE PEDIR.',
    price: 20,
  },
  bustInsurance: {
    id: 'bustInsurance',
    name: 'SEGURO CONTRA BUST',
    usage: 'combat',
    cost: 0,
    description: 'SI TE PASAS EN ESTA MANO, TU PUNTAJE QUEDA EN 15 EN LUGAR DE 0.',
    price: 25,
  },
  recycle: {
    id: 'recycle',
    name: 'RECICLAJE',
    usage: 'coins',
    cost: 5,
    description: 'DESCARTA TU ÚLTIMA CARTA Y RESTA SU VALOR DE TU TOTAL.',
    price: 20,
  },
  emergencyShield: {
    id: 'emergencyShield',
    name: 'ESCUDO DE EMERGENCIA',
    usage: 'combat',
    cost: 0,
    description: 'OTORGA +8 DE ESCUDO AL INSTANTE.',
    price: 20,
  },
};

export const ALL_ABILITIES = Object.keys(ABILITIES) as AbilityId[];

export const INSURANCE_SCORE = 15;
export const EMERGENCY_SHIELD = 8;

export function abilityUsageText(a: AbilityInfo): string {
  return a.usage === 'combat' ? '1 USO POR COMBATE' : `CUESTA ${a.cost} MONEDAS POR USO`;
}
