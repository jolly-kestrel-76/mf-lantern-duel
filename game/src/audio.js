// Tiny WebAudio sound effects — oscillators only, no audio files.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  click()   { tone(660, 0.07, 'triangle', 0.08); },
  draw()    { tone(440, 0.09, 'triangle', 0.06, 0, 620); },
  attack()  { tone(220, 0.16, 'sawtooth', 0.1, 0, 90); tone(880, 0.08, 'square', 0.04, 0.02, 440); },
  shield()  { tone(392, 0.18, 'sine', 0.12); tone(587, 0.22, 'sine', 0.1, 0.06); },
  poison()  { tone(330, 0.25, 'sine', 0.1, 0, 196); },
  heal()    { tone(523, 0.16, 'sine', 0.1); tone(659, 0.16, 'sine', 0.1, 0.09); tone(784, 0.24, 'sine', 0.1, 0.18); },
  star()    { tone(1046, 0.12, 'triangle', 0.09); tone(1318, 0.16, 'triangle', 0.09, 0.07); },
  hurt()    { tone(160, 0.2, 'sawtooth', 0.12, 0, 80); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, i * 0.13)); },
  defeat()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.12, i * 0.16)); },
};
