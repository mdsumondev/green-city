// WebAudio-generated sound effects — no external audio files.
// All sounds are tiny synthesized blips/noise bursts, safe to call anywhere.

let ctx: AudioContext | null = null;
let muted = false;

try {
  muted = typeof localStorage !== "undefined" && localStorage.getItem("gc_muted") === "1";
} catch {
  muted = false;
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem("gc_muted", value ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
}

function audio(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, duration: number, type: OscillatorType, gain = 0.08, slideTo?: number): void {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  } catch {
    /* ignore */
  }
}

function noise(duration: number, gain = 0.05, lowpass = 1200): void {
  const ac = audio();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  } catch {
    /* ignore */
  }
}

export const sfx = {
  click(): void {
    tone(660, 0.07, "sine", 0.05);
  },
  dig(): void {
    noise(0.18, 0.08, 500);
    tone(140, 0.12, "triangle", 0.06, 90);
  },
  plant(): void {
    tone(520, 0.12, "sine", 0.07, 780);
  },
  water(): void {
    noise(0.5, 0.05, 2400);
    tone(300, 0.4, "sine", 0.03, 180);
  },
  harvest(): void {
    tone(880, 0.1, "sine", 0.07);
    window.setTimeout(() => tone(1174, 0.14, "sine", 0.07), 90);
  },
  success(): void {
    tone(523, 0.12, "sine", 0.08);
    window.setTimeout(() => tone(659, 0.12, "sine", 0.08), 110);
    window.setTimeout(() => tone(784, 0.2, "sine", 0.08), 220);
  },
  error(): void {
    tone(220, 0.18, "sawtooth", 0.05, 160);
  },
};
