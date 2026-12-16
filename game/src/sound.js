// A few short tones, made with WebAudio on the spot: a chime for a find, a low knock for a miss,
// a bell when a round closes. No files, and silence if the browser has no audio.

let audio = null;

function context() {
  if (audio) return audio;
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctx) return null;
  audio = new Ctx();
  return audio;
}

function tone(freq, start, length, gain, type = 'sine') {
  const ctx = context();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.02);
}

export const sounds = {
  find(streak = 1) {
    const base = 620 + Math.min(streak, 6) * 46;
    tone(base, 0, 0.20, 0.06);
    tone(base * 1.5, 0.05, 0.24, 0.045);
  },
  miss() {
    tone(170, 0, 0.16, 0.05, 'triangle');
    tone(140, 0.05, 0.18, 0.04, 'triangle');
  },
  hint() {
    tone(520, 0, 0.10, 0.035);
    tone(700, 0.09, 0.16, 0.03);
  },
  roundEnd() {
    tone(392, 0, 0.30, 0.05);
    tone(523, 0.12, 0.34, 0.045);
    tone(659, 0.24, 0.44, 0.04);
  },
};
