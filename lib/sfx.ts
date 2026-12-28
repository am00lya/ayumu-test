/** The sounds are made in code. There are no audio files. */

let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  durationS: number,
  type: OscillatorType = "sine",
  gain = 0.12,
  delayS = 0
) {
  if (muted) return;
  const audio = ac();
  if (!audio) return;
  try {
    const t0 = audio.currentTime + delayS;
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationS);
    osc.connect(g).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + durationS + 0.02);
  } catch {
    // never let audio break the game
  }
}

export const sfx = {
  setMuted(m: boolean) {
    muted = m;
  },
  /** Call from a user gesture so the AudioContext is allowed to start. */
  unlock() {
    ac();
  },
  tap() {
    tone(760, 0.05, "sine", 0.11);
  },
  ayumuTap() {
    tone(540, 0.045, "triangle", 0.08);
  },
  success() {
    tone(660, 0.09, "sine", 0.11);
    tone(990, 0.15, "sine", 0.11, 0.09);
  },
  fail() {
    tone(122, 0.28, "sawtooth", 0.15);
    tone(96, 0.32, "sawtooth", 0.1, 0.02);
  },
};
