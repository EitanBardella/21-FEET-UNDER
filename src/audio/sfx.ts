// Efectos de sonido sintetizados con Web Audio API (sin archivos externos).

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = false;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function getNoise(ac: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

interface ToneOpts {
  type?: OscillatorType;
  freq: number;
  freqEnd?: number;
  dur: number;
  vol?: number;
  delay?: number;
}

function tone({ type = 'square', freq, freqEnd, dur, vol = 0.4, delay = 0 }: ToneOpts) {
  const ac = audio();
  if (!ac || !master || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

interface NoiseOpts {
  dur: number;
  vol?: number;
  delay?: number;
  filter?: BiquadFilterType;
  freq?: number;
  freqEnd?: number;
}

function noise({ dur, vol = 0.4, delay = 0, filter = 'bandpass', freq = 2000, freqEnd }: NoiseOpts) {
  const ac = audio();
  if (!ac || !master || muted) return;
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = getNoise(ac);
  const f = ac.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t0);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export const sfx = {
  /** Desbloquea el audio (llamar en el primer gesto del usuario). */
  unlock() {
    audio();
  },
  setMuted(value: boolean) {
    muted = value;
  },
  isMuted() {
    return muted;
  },
  /** Carta deslizándose sobre el paño. */
  slide(delay = 0) {
    noise({ dur: 0.12, vol: 0.35, delay, filter: 'bandpass', freq: 3500, freqEnd: 900 });
  },
  /** Volteo de carta. */
  flip(delay = 0) {
    noise({ dur: 0.04, vol: 0.4, delay, filter: 'highpass', freq: 2500 });
    tone({ type: 'triangle', freq: 900, freqEnd: 1400, dur: 0.05, vol: 0.12, delay });
  },
  shuffle(delay = 0) {
    for (let i = 0; i < 6; i++) noise({ dur: 0.05, vol: 0.25, delay: delay + i * 0.05, freq: 3000 });
  },
  button() {
    tone({ type: 'square', freq: 220, freqEnd: 110, dur: 0.08, vol: 0.25 });
    noise({ dur: 0.03, vol: 0.2, filter: 'lowpass', freq: 800 });
  },
  hit() {
    tone({ type: 'square', freq: 440, freqEnd: 660, dur: 0.08, vol: 0.2 });
  },
  stand(delay = 0) {
    tone({ type: 'square', freq: 330, dur: 0.07, vol: 0.18, delay });
    tone({ type: 'square', freq: 247, dur: 0.1, vol: 0.18, delay: delay + 0.08 });
  },
  bust(delay = 0) {
    tone({ type: 'sawtooth', freq: 300, freqEnd: 60, dur: 0.45, vol: 0.3, delay });
    tone({ type: 'square', freq: 150, freqEnd: 40, dur: 0.5, vol: 0.2, delay: delay + 0.05 });
  },
  damage(delay = 0) {
    noise({ dur: 0.3, vol: 0.6, delay, filter: 'lowpass', freq: 1200, freqEnd: 100 });
    tone({ type: 'square', freq: 120, freqEnd: 40, dur: 0.25, vol: 0.35, delay });
  },
  heal(delay = 0) {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.12, vol: 0.22, delay: delay + i * 0.07 }));
  },
  coin(delay = 0) {
    tone({ type: 'square', freq: 988, dur: 0.06, vol: 0.15, delay });
    tone({ type: 'square', freq: 1319, dur: 0.14, vol: 0.15, delay: delay + 0.06 });
  },
  shieldUp(delay = 0) {
    tone({ type: 'triangle', freq: 220, freqEnd: 440, dur: 0.12, vol: 0.25, delay });
    noise({ dur: 0.08, vol: 0.15, delay, filter: 'highpass', freq: 4000 });
  },
  shieldBreak(delay = 0) {
    noise({ dur: 0.25, vol: 0.4, delay, filter: 'highpass', freq: 3000, freqEnd: 800 });
  },
  burn(delay = 0) {
    noise({ dur: 0.35, vol: 0.4, delay, filter: 'bandpass', freq: 600, freqEnd: 2400 });
  },
  magic(delay = 0) {
    [659, 880, 1175].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.1, vol: 0.18, delay: delay + i * 0.05 }));
  },
  select() {
    tone({ type: 'square', freq: 660, dur: 0.05, vol: 0.15 });
  },
  buy() {
    [784, 988, 1319].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.08, vol: 0.16, delay: i * 0.07 }));
  },
  /** Disquete entrando y enganchándose en la disquetera. */
  diskInsert() {
    noise({ dur: 0.35, vol: 0.25, filter: 'bandpass', freq: 1800, freqEnd: 600 });
    noise({ dur: 0.06, vol: 0.5, delay: 0.45, filter: 'lowpass', freq: 1500 });
    tone({ type: 'square', freq: 140, freqEnd: 60, dur: 0.12, vol: 0.25, delay: 0.47 });
  },
  /** Disquetera leyendo. */
  disk() {
    for (let i = 0; i < 10; i++) noise({ dur: 0.05, vol: 0.18, delay: i * 0.11, filter: 'bandpass', freq: 900 + (i % 3) * 300 });
    tone({ type: 'square', freq: 70, dur: 1.1, vol: 0.06 });
  },
  /** Pitido de arranque de PC vieja. */
  boot() {
    tone({ type: 'square', freq: 1000, dur: 0.12, vol: 0.15 });
    [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.18, vol: 0.15, delay: 0.25 + i * 0.12 }));
  },
  win() {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.16, vol: 0.18, delay: i * 0.11 }));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.25, vol: 0.2, delay: i * 0.2 }));
  },
};
