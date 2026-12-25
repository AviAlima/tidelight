// Everything heard is synthesised here; there are no sound files.
let ctx, out, muted = false; const last = {};
export const start = () => {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 2.2; }
  const sea = ctx.createBufferSource(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
  sea.buffer = buf; sea.loop = true; g.gain.value = 0.3; lfo.frequency.value = 0.13; depth.gain.value = 0.16;
  lfo.connect(depth).connect(g.gain); sea.connect(g).connect(out); sea.start(); lfo.start();
};
export const setMuted = (m) => { muted = m; if (out) out.gain.value = m ? 0 : 0.5; };
const tone = (f, to, len, vol, type = 'sine', delay = 0) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
};
const SOUNDS = {
  pick: () => tone(700 + Math.random() * 260, 1250, 0.1, 0.12, 'triangle'), pay: () => tone(420, 520, 0.05, 0.08, 'triangle'),
  zap: () => tone(980, 300, 0.09, 0.06, 'triangle'), die: () => tone(260, 70, 0.2, 0.14),
  bell: () => { tone(523, 515, 1.1, 0.16); tone(1307, 1290, 0.5, 0.06); }, horn: () => { tone(92, 84, 0.8, 0.2, 'sawtooth'); },
  build: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.25, 0.14, 'triangle', i * 0.07)),
  harm: () => tone(150, 45, 0.4, 0.4, 'square'), flash: () => { tone(200, 1800, 0.5, 0.2); tone(1800, 300, 0.9, 0.12, 'sine', 0.4); },
  night: () => [294, 233, 196].forEach((f, i) => tone(f, f, 0.6, 0.16, 'triangle', i * 0.22)), dawn: () => [294, 370, 440, 587].forEach((f, i) => tone(f, f, 0.5, 0.14, 'triangle', i * 0.13)),
  out: () => tone(400, 90, 0.6, 0.2, 'triangle'), lost: () => [220, 185, 147, 110].forEach((f, i) => tone(f, f * 0.98, 0.7, 0.2, 'triangle', i * 0.3)),
  won: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, 0.6, 0.16, 'triangle', i * 0.14)),
};
export const play = (name) => { if (!ctx || muted || !SOUNDS[name]) return; const t = ctx.currentTime; if (t - (last[name] ?? -1) < 0.045) return; last[name] = t; SOUNDS[name](); };
