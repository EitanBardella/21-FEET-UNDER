import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { MetaStats } from '../engine';
import { sfx } from '../audio/sfx';
import { storage, type Profile, type Settings } from './storage';

interface AppState {
  settings: Settings;
  setSettings: (fn: (s: Settings) => Settings) => void;
  profile: Profile;
  setProfile: (fn: (p: Profile) => Profile) => void;
  meta: MetaStats;
  setMeta: (fn: (m: MetaStats) => MetaStats) => void;
  settingsOpen: boolean;
  openSettings: (open: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

/** Estado global persistente: ajustes, perfil y estadísticas (todo en localStorage). */
export function AppStateProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsRaw] = useState<Settings>(() => storage.loadSettings());
  const [profile, setProfileRaw] = useState<Profile>(() => storage.loadProfile());
  const [meta, setMetaRaw] = useState<MetaStats>(() => storage.loadMeta());
  const [settingsOpen, openSettings] = useState(false);

  useEffect(() => storage.saveSettings(settings), [settings]);
  useEffect(() => storage.saveProfile(profile), [profile]);
  useEffect(() => storage.saveMeta(meta), [meta]);
  useEffect(() => sfx.setMuted(!settings.sound), [settings.sound]);

  const setSettings = useCallback((fn: (s: Settings) => Settings) => setSettingsRaw(fn), []);
  const setProfile = useCallback((fn: (p: Profile) => Profile) => setProfileRaw(fn), []);
  const setMeta = useCallback((fn: (m: MetaStats) => MetaStats) => setMetaRaw(fn), []);

  const value = useMemo(
    () => ({ settings, setSettings, profile, setProfile, meta, setMeta, settingsOpen, openSettings }),
    [settings, setSettings, profile, setProfile, meta, setMeta, settingsOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp fuera de AppStateProvider');
  return v;
}
