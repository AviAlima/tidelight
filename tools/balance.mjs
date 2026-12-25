// Plays whole games with scripted players. Doing nothing should lose; building should usually win.
import { Sim, Bot } from '../js/sim.js';
const players = { 'stands still': { move: false }, 'never builds': { build: false }, 'builds': {} };
for (const [name, opts] of Object.entries(players)) {
  const out = [];
  for (let seed = 1; seed <= 12; seed++) {
    const sim = new Sim(seed * 7919), bot = new Bot(sim, opts);
    while (!['won', 'lost'].includes(sim.phase) && sim.time < 1500) { sim.step(1 / 60, bot.input()); sim.events.length = 0; }
    out.push(sim.phase === 'won' ? `W${sim.hp}` : `L${sim.wave}`);
    if (seed === 1) out.time = Math.round(sim.time);
  }
  console.log(name.padEnd(14), out.join(' '), `(${out.time}s)`);
}
