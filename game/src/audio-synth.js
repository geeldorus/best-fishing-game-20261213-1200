// WebAudio synthesis only: plucks, splashes, reel clicks and a soft
// harbour pad. No audio files, nothing loaded over the network.

import { G } from './state.js';

let ctx = null;
let padStarted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (G.muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.1, freq = 900, delay = 0) {
  if (G.muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.05, 1600); tone(520, 0.3, 'sine', 0.04, 240); },
  splash() { noiseBurst(0.28, 0.12, 700); noiseBurst(0.18, 0.07, 1200, 0.05); },
  nibble() { tone(880, 0.09, 'sine', 0.05); },
  bite() { tone(1174, 0.14, 'triangle', 0.14); tone(1568, 0.2, 'triangle', 0.12, null, 0.08); noiseBurst(0.2, 0.1, 800); },
  hook() { tone(392, 0.18, 'triangle', 0.13, 587); },
  reel() { noiseBurst(0.05, 0.03, 2400); },
  strain() { tone(196, 0.16, 'sawtooth', 0.035, 174); },
  snap() { noiseBurst(0.12, 0.16, 3000); tone(880, 0.3, 'sine', 0.08, 220); },
  landed() { [523, 659, 784].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.09)); noiseBurst(0.3, 0.08, 600, 0.05); },
  coins() { [1318, 1568, 2093].forEach((f, i) => tone(f, 0.18, 'sine', 0.07, null, i * 0.06)); },
  release() { tone(659, 0.4, 'sine', 0.08, 988); noiseBurst(0.35, 0.06, 500, 0.1); },
  snatch() { noiseBurst(0.7, 0.16, 420); tone(330, 0.7, 'triangle', 0.1, 147); },
  buy() { tone(784, 0.15, 'triangle', 0.1); tone(1046, 0.22, 'triangle', 0.1, null, 0.08); },
  feat() { [659, 880, 1108, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.08)); },
  bell() { tone(587, 1.1, 'sine', 0.07); tone(1174, 0.7, 'sine', 0.03); },
};

export function startPad() {
  if (padStarted || G.muted) return;
  const c = ac(); if (!c) return;
  padStarted = true;
  const notes = [196, 246.9, 293.7, 392];
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    g.gain.value = 0.012;
    lfo.frequency.value = 0.07 + i * 0.03;
    lfoGain.gain.value = 0.007;
    lfo.connect(lfoGain).connect(g.gain);
    osc.connect(g).connect(c.destination);
    osc.start(); lfo.start();
  });
}
