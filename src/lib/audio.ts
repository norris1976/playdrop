type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

function tone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gain: number,
  slideTo?: number,
) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + duration);
  }
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.02);
}

function noise(ctx: AudioContext, duration: number, gain: number, frequency: number) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = 0.7;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  source.start();
  source.stop(ctx.currentTime + duration + 0.02);
}

const MUTE_KEY = "playdrop-muted";

class Sfx {
  private ctx: AudioContext | null = null;
  private failed = false;
  private muted = false;
  private prefsReady = false;

  private readPrefs() {
    if (this.prefsReady || typeof window === "undefined") return;
    this.prefsReady = true;
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      this.muted = false;
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.prefsReady = true;
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {
      /* Private mode should not break the toggle. */
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("playdrop-muted"));
  }

  isMuted() {
    this.readPrefs();
    return this.muted;
  }

  private blocked() {
    this.readPrefs();
    return this.muted;
  }

  unlock() {
    if (this.blocked()) return;
    this.context();
  }

  private context(): AudioContext | null {
    if (this.blocked()) return null;
    if (this.failed || typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
        if (!Ctx) {
          this.failed = true;
          return null;
        }
        this.ctx = new Ctx();
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return this.ctx;
    } catch {
      this.failed = true;
      return null;
    }
  }

  plip(skip: number) {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    const freq = Math.max(280, 920 - skip * 70);
    tone(ctx, freq, 0.09, "sine", 0.06, freq * 0.7);
  }

  plunk() {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    tone(ctx, 140, 0.22, "sine", 0.07, 70);
    noise(ctx, 0.18, 0.05, 240);
  }

  slice() {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    noise(ctx, 0.12, 0.06, 1800);
    tone(ctx, 240, 0.05, "triangle", 0.03);
  }

  chime(accuracy: number) {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    const freq = 480 + accuracy * 3.2;
    tone(ctx, freq, 0.22, "triangle", 0.05);
    if (accuracy >= 99) {
      tone(ctx, freq * 1.25, 0.28, "sine", 0.035);
      tone(ctx, freq * 1.5, 0.32, "sine", 0.025);
    }
  }

  click() {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    tone(ctx, 520, 0.04, "square", 0.02);
  }

  boat() {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    tone(ctx, 660, 0.18, "sine", 0.045);
    tone(ctx, 880, 0.22, "triangle", 0.02);
  }

  foghorn() {
    if (this.blocked()) return;
    const ctx = this.context();
    if (!ctx) return;
    tone(ctx, 110, 0.45, "sawtooth", 0.03, 70);
    noise(ctx, 0.3, 0.02, 180);
  }
}

export const sfx = new Sfx();
