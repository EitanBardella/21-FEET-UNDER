// Persistencia en localStorage, todo en try/catch: si no hay almacenamiento el juego funciona igual sin guardar.
// Las claves conservan el prefijo histórico "mazmorra21" para no perder partidas ya guardadas.
import { normalizeMeta, type MetaStats, type RunState } from '../engine';
import { DEFAULT_PORTRAIT, type PortraitConfig } from '../ui/portrait';
import type { CardBackId } from '../ui/cardBacks';

const KEYS = {
  run: 'mazmorra21.run.v4',
  meta: 'mazmorra21.meta.v1',
  profile: 'mazmorra21.profile.v1',
  settings: 'mazmorra21.settings.v1',
};

export interface Profile {
  name: string;
  portrait: PortraitConfig;
  cardBack: CardBackId;
}

export interface Settings {
  sound: boolean;
  smoking: boolean;
}

export const DEFAULT_PROFILE: Profile = { name: 'APOSTADOR', portrait: DEFAULT_PORTRAIT, cardBack: 'clasico' };
export const DEFAULT_SETTINGS: Settings = { sound: true, smoking: false };

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* sin almacenamiento: se ignora */
  }
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignorar */
  }
}

/** Una run guardada solo se acepta si tiene la forma de la versión actual. */
function isValidRun(r: unknown): r is RunState {
  const x = r as RunState | null;
  return !!x && typeof x === 'object' && !!x.player && Array.isArray(x.route) && !!x.screen && typeof x.deckId === 'string' && !!x.stats?.plays;
}

export const storage = {
  loadRun(): RunState | null {
    const r = read<RunState>(KEYS.run);
    return isValidRun(r) ? r : null;
  },
  saveRun(run: RunState | null) {
    if (run) write(KEYS.run, run);
    else remove(KEYS.run);
  },
  loadMeta(): MetaStats {
    return normalizeMeta(read<Partial<MetaStats>>(KEYS.meta));
  },
  saveMeta(meta: MetaStats) {
    write(KEYS.meta, meta);
  },
  loadProfile(): Profile {
    const p = read<Partial<Profile>>(KEYS.profile);
    return { ...DEFAULT_PROFILE, ...(p ?? {}), portrait: { ...DEFAULT_PORTRAIT, ...(p?.portrait ?? {}) } };
  },
  saveProfile(p: Profile) {
    write(KEYS.profile, p);
  },
  loadSettings(): Settings {
    return { ...DEFAULT_SETTINGS, ...(read<Partial<Settings>>(KEYS.settings) ?? {}) };
  },
  saveSettings(s: Settings) {
    write(KEYS.settings, s);
  },
};
