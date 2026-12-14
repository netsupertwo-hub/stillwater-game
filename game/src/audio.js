// Stillwater — synthesized sound. No audio files, everything is WebAudio.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator(), gain = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.1, lowpass = 1200, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const gain = c.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.05, 2400); tone(660, 0.25, "sine", 0.03, 990); },
  splash(big = false) { noise(big ? 0.5 : 0.3, big ? 0.16 : 0.09, 900); tone(180, 0.2, "sine", 0.05, 90); },
  plip() { tone(520, 0.12, "sine", 0.06, 260); },
  bite() { tone(1180, 0.1, "triangle", 0.12); tone(1560, 0.14, "triangle", 0.12, null, 0.09); },
  hook(perfect = false) {
    tone(perfect ? 1320 : 880, 0.16, "triangle", 0.13);
    if (perfect) tone(1760, 0.22, "triangle", 0.11, null, 0.1);
    noise(0.2, 0.08, 1400);
  },
  reelTick() { tone(2400, 0.03, "square", 0.015); },
  strain() { tone(140, 0.18, "sawtooth", 0.035, 110); },
  snap() { noise(0.18, 0.18, 3200); tone(900, 0.3, "sawtooth", 0.06, 160); },
  escape() { tone(500, 0.4, "sine", 0.09, 220); noise(0.4, 0.08, 800, 0.05); },
  coin() { tone(1568, 0.09, "square", 0.05); tone(2093, 0.16, "square", 0.05, null, 0.08); },
  buy() { sfx.coin(); tone(1046, 0.14, "triangle", 0.08, null, 0.16); },
  quest() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, "triangle", 0.09, null, i * 0.1)); },
  caught(rarity = 0) {
    const base = [523, 659, 784, 1046, 1318];
    const n = 3 + Math.min(2, rarity);
    for (let i = 0; i < n; i++) tone(base[i], 0.28, "triangle", 0.11, null, i * 0.11);
    if (rarity >= 3) tone(2093, 0.5, "sine", 0.08, null, n * 0.11);
  },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, "sine", 0.08, null, i * 0.22)); },
  click() { tone(760, 0.06, "triangle", 0.05); },
  denied() { tone(220, 0.16, "square", 0.05, 180); },
};
