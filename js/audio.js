// Everything heard is synthesised here; there are no sound files.
let ctx, out, muted = false, valley = false; const last = {};
export const start = (world) => {
  if (world) valley = world === 'kingdom';
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 2.2; }
  const sea = ctx.createBufferSource(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
  sea.buffer = buf; sea.loop = true; g.gain.value = valley ? 0.11 : 0.3; lfo.frequency.value = valley ? 0.07 : 0.13; depth.gain.value = valley ? 0.06 : 0.16; if (valley) sea.playbackRate.value = 1.7;      // surf on the island, a breeze in the valley
  lfo.connect(depth).connect(g.gain); sea.connect(g).connect(out); sea.start(); lfo.start();
};
export const setMuted = (m) => { muted = m; if (out) out.gain.value = m ? 0 : 0.5; };
const tone = (f, to, len, vol, type = 'sine', delay = 0) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
};
const SCALE = [0, 3, 5, 7, 10]; let grit;
const hiss = (len, vol, freq) => { if (!grit) { grit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = grit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = grit; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, len + 0.02); };
// The tune is composed as it plays: a slow bass and plucked notes from one five-note scale.
const ROOTS = [0, 0, -4, -2, 0, 3, -4, -5]; let next = 0, beat = 0;
// The valley marches: a lute over a drone in the dorian mode, war drums and low horns once the army comes, birds while it is quiet.
const DORIAN = [0, 2, 3, 5, 7, 9, 10, 12], WALK = [0, 4, 7, 4, 2, 4, 5, 3, 0, 4, 7, 6, 4, 2, 1, 0], BASS = [0, 0, -5, -2, 0, 3, -2, -5];
const march = (night) => {
  const len = night ? 0.2 : 0.27; if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.2) {
    const at = next - ctx.currentTime, bar = Math.floor(beat / 8) % 8, i = beat % 8, root = 164.8 * 2 ** (BASS[bar] / 12);
    if (i === 0) { tone(root / 2, root / 2, len * 7, 0.075, 'triangle', at); tone(root * 0.75, root * 0.75, len * 7, 0.035, 'triangle', at); }
    if (night) { if (i % 4 === 0) tone(105, 44, 0.2, 0.2, 'sine', at); else if (i === 3 || i === 6 || i === 7) tone(150, 70, 0.1, 0.09, 'sine', at); if (i === 0 && bar % 4 === 2) tone(root, root * 1.005, len * 6, 0.03, 'sawtooth', at); }
    if (i % 2 === 0 || (beat * 7 + bar) % 5 === 0) { const k = DORIAN[WALK[(beat + bar * 3) % 16]], f = 329.6 * 2 ** ((k + (bar === 6 ? -2 : 0)) / 12); tone(f, f, len * 2.6, 0.04, 'triangle', at); tone(f * 2, f * 2, len * 0.8, 0.012, 'square', at); }
    if (!night && beat % 29 === 11) for (let q = 0; q < 3; q++) tone(2300 + q * 260, 2900 - q * 120, 0.08, 0.018, 'sine', at + q * 0.11);
    beat++; next += len;
  }
};
export const music = (night, on) => {
  if (!ctx || muted || !on || ctx.state !== 'running') return; if (valley) { march(night); return; } const len = night ? 0.23 : 0.31; if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.2) {
    const at = next - ctx.currentTime, bar = Math.floor(beat / 8) % 8, root = 146.8 * 2 ** (ROOTS[bar] / 12), i = beat % 8;
    if (i % 4 === 0) tone(root / 2, root / 2, len * 3.4, 0.1, 'triangle', at); if (night && i % 2 === 0) tone(i % 4 ? 90 : 120, 42, 0.11, i % 4 ? 0.06 : 0.12, 'sine', at);
    if (((beat * 5 + bar * 3) % 8) < (night ? 5 : 3)) { const f = root * 2 * 2 ** (SCALE[(beat * 3 + bar) % 5] / 12); tone(f, f, len * 2.2, 0.035, 'triangle', at); }
    beat++; next += len;
  }
};
const SOUNDS = {
  crash: () => { tone(90, 34, 0.34, 0.34); hiss(0.3, 0.2, 380); }, clang: () => { tone(1900, 1750, 0.12, 0.05, 'square'); tone(2750, 2600, 0.18, 0.04, 'triangle'); }, ram: () => { tone(140, 60, 0.14, 0.2); hiss(0.08, 0.1, 700); }, call: () => { tone(147, 220, 0.5, 0.14, 'sawtooth'); tone(220, 220, 0.6, 0.1, 'sawtooth', 0.45); },
  volley: () => { hiss(0.7, 0.3, 2600); for (let i = 0; i < 6; i++) tone(620 - i * 40, 190, 0.18, 0.07, 'triangle', i * 0.05); tone(100, 40, 0.4, 0.25, 'sine', 0.35); },
  pick: (n) => { const f = 523 * 2 ** (SCALE[n % 5] / 12 + Math.min(2, Math.floor(n / 5))); tone(f, f * 1.01, 0.14, 0.13, 'triangle'); tone(f * 2, f * 2, 0.07, 0.04); }, pay: () => tone(420, 520, 0.05, 0.08, 'triangle'),
  shot: () => { tone(520, 170, 0.13, 0.13, 'triangle'); hiss(0.07, 0.07, 3200); }, loose: () => { tone(300, 120, 0.12, 0.06, 'triangle'); hiss(0.05, 0.03, 2200); }, strike: () => { tone(210, 80, 0.09, 0.15); hiss(0.05, 0.08, 1500); }, blast: () => { tone(120, 40, 0.28, 0.2); hiss(0.2, 0.12, 700); },
  die: (n) => { const f = 220 * 2 ** (SCALE[(n - 1) % 5] / 12 + Math.min(2, Math.floor((n - 1) / 5))); tone(f * 1.5, f, 0.16, 0.12, 'triangle'); hiss(0.12, 0.08, 900); },
  land: () => { tone(110, 38, 0.32, 0.4); hiss(0.18, 0.18, 500); }, combo: () => [0, 4, 7, 12, 16].forEach((k, i) => tone(523 * 2 ** (k / 12), 523 * 2 ** (k / 12), 0.22, 0.12, 'triangle', i * 0.05)), perk: () => [0, 7, 12, 19].forEach((k, i) => tone(392 * 2 ** (k / 12), 392 * 2 ** (k / 12), 0.4, 0.13, 'triangle', i * 0.08)),
  bell: () => { tone(523, 515, 1.1, 0.16); tone(1307, 1290, 0.5, 0.06); }, horn: () => { tone(92, 84, 0.8, 0.2, 'sawtooth'); },
  omen: () => [0, 3, 10].forEach((k, i) => tone(330 * 2 ** (k / 12), 330 * 2 ** (k / 12), 0.7, 0.09, 'triangle', i * 0.16)), bolt: () => { hiss(0.5, 0.35, 420); tone(90, 32, 0.55, 0.35, 'triangle'); hiss(0.09, 0.2, 4200); }, douse: () => { hiss(0.6, 0.12, 2600); tone(330, 110, 0.5, 0.12, 'triangle'); }, dive: () => hiss(0.22, 0.07, 480), surface: () => { hiss(0.18, 0.09, 800); tone(130, 260, 0.14, 0.08, 'triangle'); },
  build: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.25, 0.14, 'triangle', i * 0.07)),
  harm: () => tone(150, 45, 0.4, 0.4, 'square'), flash: () => { tone(200, 1800, 0.5, 0.2); tone(1800, 300, 0.9, 0.12, 'sine', 0.4); },
  night: () => [294, 233, 196].forEach((f, i) => tone(f, f, 0.6, 0.16, 'triangle', i * 0.22)), dawn: () => [294, 370, 440, 587].forEach((f, i) => tone(f, f, 0.5, 0.14, 'triangle', i * 0.13)),
  out: () => tone(400, 90, 0.6, 0.2, 'triangle'), fall: () => { [294, 220, 165].forEach((f, i) => tone(f, f * 0.97, 0.45, 0.18, 'triangle', i * 0.16)); hiss(0.5, 0.12, 600); }, lost: () => [220, 185, 147, 110].forEach((f, i) => tone(f, f * 0.98, 0.7, 0.2, 'triangle', i * 0.3)),
  won: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, 0.6, 0.16, 'triangle', i * 0.14)),
};
export const play = (name, n = 0) => { if (!ctx || muted || !SOUNDS[name]) return; const t = ctx.currentTime; if (t - (last[name] ?? -1) < 0.045) return; last[name] = t; SOUNDS[name](n); };
