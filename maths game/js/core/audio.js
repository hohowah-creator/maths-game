import { state } from './state.js';

export const SFX = (() => {
  let c = null;
  const ctx = () => {
    if (typeof window === 'undefined') return null;
    if (!c) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) c = new AC(); }
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    return c;
  };
  const unlock = () => { ctx(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }
  const play = (f, d, dur, type = 'triangle', vol = 0.12, f2 = null) => {
    if (state.mute) return;
    const a = ctx(); if (!a) return;
    const t0 = a.currentTime + d, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  };
  return {
    click: () => play(680, 0, 0.05, 'triangle', 0.06, 840),
    correct: (combo = 1) => { const m = Math.pow(2, Math.min(combo - 1, 7) / 12); [523, 659, 784, 1046].forEach((f, i) => play(f * m, i * 0.05, 0.2, 'triangle', 0.12)); },
    wrong: () => { play(290, 0, 0.14, 'sine', 0.12, 230); play(200, 0.1, 0.2, 'triangle', 0.1, 175); },
    buy: () => [880, 1175, 1568, 2093].forEach((f, i) => play(f, i * 0.055, 0.22, 'sine', 0.11)),
    atk: () => { play(340, 0, 0.09, 'sawtooth', 0.1, 120); play(620, 0.05, 0.1, 'triangle', 0.08); },
    crit: () => { play(140, 0, 0.18, 'sawtooth', 0.14, 60); [1046, 1318, 1760].forEach((f, i) => play(f, i * 0.04, 0.22, 'triangle', 0.11)); },
    ult: () => [392, 523, 659, 784, 1046, 1318, 1568].forEach((f, i) => play(f, i * 0.05, 0.3, 'triangle', 0.12)),
    bossHit: () => play(120, 0, 0.24, 'sawtooth', 0.15, 48),
    win: () => [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.32], [784, 0.32]].forEach(([f, d]) => play(f, d, 0.42, 'triangle', 0.12))
  };
})();
