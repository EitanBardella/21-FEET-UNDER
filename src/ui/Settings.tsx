import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../game/AppState';
import { canInstall, isStandalone, onInstallChange, promptInstall } from '../game/install';
import { sfx } from '../audio/sfx';
import { PixelSprite } from './PixelSprite';
import { COLORS } from './sprites';

const GEAR = ['...#.#...', '.#######.', '.##...##.', '##.....##', '.#.....#.', '##.....##', '.##...##.', '.#######.', '...#.#...'];

/** Botón superior grande (pixel art, cómodo para mouse y táctil). */
export function TopButton({ children, onClick, className = '', title }: { children: ReactNode; onClick: () => void; className?: string; title?: string }) {
  return (
    <button
      type="button"
      title={title}
      onClick={() => {
        sfx.unlock();
        sfx.select();
        onClick();
      }}
      className={`top-btn font-pixel flex items-center gap-[8px] ${className}`}
    >
      {children}
    </button>
  );
}

export function SettingsButton({ onClick, floating }: { onClick: () => void; floating?: boolean }) {
  return (
    <TopButton onClick={onClick} title="AJUSTES" className={floating ? 'absolute right-[14px] top-[14px] z-30' : ''}>
      <PixelSprite rows={GEAR} palette={{ '#': COLORS.gold }} pixel={2} />
      AJUSTES
    </TopButton>
  );
}

export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <TopButton onClick={onClick} className="absolute left-[14px] top-[14px] z-30">
      ◀ {label}
    </TopButton>
  );
}

type Tab = 'guia' | 'opciones' | 'instalar';

function Toggle({ label, value, options, onChange }: { label: string; value: boolean; options: [string, string]; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-[16px]">
      <span className="font-pixel text-[10px] text-paper">{label}</span>
      <div className="flex gap-[6px]">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            className={`pixel-btn-small font-pixel text-[9px] ${value === v ? '' : 'pixel-btn-dark'}`}
            onClick={() => {
              sfx.select();
              onChange(v);
            }}
          >
            {options[v ? 1 : 0]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[4px]">
      <span className="font-pixel text-[9px] text-gold">{title}</span>
      <div className="font-term text-[19px] leading-[18px] text-paper">{children}</div>
    </div>
  );
}

/** Modal de ajustes, disponible en todas las pantallas. */
export function SettingsModal({ onExitToMenu }: { onExitToMenu?: () => void }) {
  const { settings, setSettings, settingsOpen, openSettings } = useApp();
  const [tab, setTab] = useState<Tab>('guia');
  const [installable, setInstallable] = useState(canInstall());
  useEffect(() => onInstallChange(() => setInstallable(canInstall())), []);
  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && openSettings(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen, openSettings]);

  return (
    <AnimatePresence>
      {settingsOpen && (
        <motion.div
          className="absolute inset-0 z-[60] flex items-center justify-center bg-void/85"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onPointerDown={(e) => e.target === e.currentTarget && openSettings(false)}
        >
          <motion.div
            className="pixel-panel flex h-[470px] w-[760px] flex-col gap-[12px] p-[18px]"
            initial={{ scale: 0.92, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          >
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[16px] text-gold">AJUSTES</span>
              <button type="button" className="pixel-btn-small pixel-btn-dark font-pixel text-[10px]" onClick={() => openSettings(false)}>
                CERRAR ✕
              </button>
            </div>
            <div className="flex gap-[8px]">
              {(
                [
                  ['guia', 'GUIA RAPIDA'],
                  ['opciones', 'SONIDO Y MESA'],
                  ['instalar', 'INSTALAR APP'],
                ] as [Tab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`pixel-btn-small font-pixel text-[9px] ${tab === id ? '' : 'pixel-btn-dark'}`}
                  onClick={() => {
                    sfx.select();
                    setTab(id);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="pixel-inset flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto bg-ink p-[14px]">
              {tab === 'guia' && (
                <>
                  <Section title="EL OBJETIVO">
                    PEDÍ CARTAS (HIT) O PLANTATE (STAND). SI SUPERAS 21 TE PASAS Y TU PUNTAJE VALE 0. QUIEN TENGA MÁS PUNTOS GANA LA MANO Y LE HACE AL OTRO TANTO DAÑO COMO LA DIFERENCIA.
                  </Section>
                  <Section title="LOS PALOS">
                    <span className="text-blood">CORAZONES</span> CURAN AL JUGARSE · <span className="text-[#8fa3ad]">PICAS</span> DAN ESCUDO · <span className="text-gold">DIAMANTES</span> DAN MONEDAS · TRÉBOLES SUMAN DAÑO SI GANAS LA MANO.
                  </Section>
                  <Section title="ESCUDO">EL ESCUDO ABSORBE DAÑO ANTES QUE LOS PV. SE VACÍA AL EMPEZAR CADA MANO.</Section>
                  <Section title="FICHAS ACTIVAS">
                    LAS FICHAS A LA IZQUIERDA DE TU RETRATO SON HABILIDADES: TÓCALAS EN TU TURNO. ALGUNAS SON DE 1 USO POR COMBATE Y OTRAS CUESTAN MONEDAS.
                  </Section>
                  <Section title="LA RUTA">
                    CADA PISO TIENE 5 NODOS: DUELOS, TIENDAS, TABERNAS Y EVENTOS. AL FINAL TE ESPERA UN JEFE CON UNA REGLA PROPIA. VENCE A LOS 3 JEFES PARA GANAR.
                  </Section>
                  <Section title="ATAJOS">H = PEDIR · S = PLANTARSE · ESPACIO = SIGUIENTE MANO · ESC = CERRAR.</Section>
                </>
              )}
              {tab === 'opciones' && (
                <>
                  <Toggle label="SONIDO" value={settings.sound} options={['SILENCIADO', 'ACTIVADO']} onChange={(v) => setSettings((s) => ({ ...s, sound: v }))} />
                  <Toggle label="FUMAR" value={settings.smoking} options={['PROHIBIDO', 'PERMITIDO']} onChange={(v) => setSettings((s) => ({ ...s, smoking: v }))} />
                  <span className="font-term text-[18px] text-paper-shade">
                    CON "FUMAR: PERMITIDO" APARECE UN CENICERO SOBRE LA MESA DURANTE LOS COMBATES. NO AFECTA AL JUEGO.
                  </span>
                  <span className="font-term text-[18px] text-paper-shade">TU PARTIDA SE GUARDA SOLA EN ESTE DISPOSITIVO DESPUÉS DE CADA JUGADA.</span>
                  {onExitToMenu && (
                    <button
                      type="button"
                      className="pixel-btn-small pixel-btn-red font-pixel self-start text-[10px]"
                      onClick={() => {
                        openSettings(false);
                        onExitToMenu();
                      }}
                    >
                      GUARDAR Y VOLVER AL MENU
                    </button>
                  )}
                </>
              )}
              {tab === 'instalar' && (
                <>
                  {isStandalone() ? (
                    <Section title="YA ESTÁ INSTALADA">ESTÁS JUGANDO DESDE LA APP INSTALADA. FUNCIONA SIN CONEXIÓN.</Section>
                  ) : installable ? (
                    <button
                      type="button"
                      className="pixel-btn-small font-pixel self-start text-[11px]"
                      onClick={() => {
                        sfx.buy();
                        void promptInstall();
                      }}
                    >
                      INSTALAR 21 FEET UNDER ▶
                    </button>
                  ) : (
                    <span className="font-term text-[18px] text-paper-shade">
                      TU NAVEGADOR NO OFRECIÓ LA INSTALACIÓN DIRECTA. USA LOS PASOS DE ABAJO.
                    </span>
                  )}
                  <Section title="PC (CHROME / EDGE)">ABRE EL JUEGO Y PULSA EL ÍCONO DE INSTALAR EN LA BARRA DE DIRECCIONES, O MENÚ ⋮ → INSTALAR APLICACIÓN.</Section>
                  <Section title="ANDROID (CHROME)">MENÚ ⋮ → AGREGAR A PANTALLA PRINCIPAL (O INSTALAR APP). SE ABRE A PANTALLA COMPLETA Y EN HORIZONTAL.</Section>
                  <Section title="IPHONE / IPAD (SAFARI)">BOTÓN COMPARTIR → AGREGAR A INICIO. GIRA EL DISPOSITIVO PARA JUGAR EN HORIZONTAL.</Section>
                  <Section title="SIN CONEXIÓN">UNA VEZ ABIERTO CON INTERNET, EL JUEGO QUEDA GUARDADO Y FUNCIONA 100% OFFLINE.</Section>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
