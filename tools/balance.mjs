// Plays whole games with scripted players. Doing nothing should lose; building should usually win.
import { Sim, Bot } from '../js/sim.js';
const players = { 'stands still': { move: false }, 'never builds': { build: false }, 'builds': {}, 'still, extra': { move: false, extra: true }, 'no build, extra': { build: false, extra: true } };
for (const [name, opts] of Object.entries(players)) {
  const out = [];
  for (let seed = 1; seed <= 12; seed++) {
    const sim = new Sim(seed * 7919), bot = new Bot(sim, opts);
    while (!['won', 'lost'].includes(sim.phase) && sim.time < 4000) { sim.step(1 / 60, bot.input()); sim.events.length = 0; if (opts.extra) sim.extend(); }
    out.push(sim.phase === 'won' ? `W${sim.hp}${sim.falls ? `(${sim.falls} falls)` : ''}` : `L${sim.wave}`);
    if (seed === 1) out.time = Math.round(sim.time);
  }
  console.log(name.padEnd(16), out.join(' '), `(${out.time}s)`);
}
