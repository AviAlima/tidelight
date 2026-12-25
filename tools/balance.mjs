// Plays whole games with scripted players, in both worlds. Doing nothing should lose; building should usually win.
import { spawn } from 'node:child_process';
const PLAYERS = { 'stands still': { move: false }, 'never builds': { build: false }, 'builds': {}, 'still, extra': { move: false, extra: true }, 'no build, extra': { build: false, extra: true } };
const [, me, world, name] = process.argv;
if (!name) {                              // every player gets a process of its own, all at once
  const run = (w, p) => new Promise((done) => { let text = ''; const c = spawn(process.execPath, [me, w, p], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => { text += d; }); c.on('close', () => done(text)); });
  const worlds = world ? [world] : ['tide', 'kingdom'], all = await Promise.all(worlds.map((w) => Promise.all(Object.keys(PLAYERS).map((p) => run(w, p)))));
  worlds.forEach((w, i) => console.log(`${w}\n${all[i].join('')}`)); process.exit();
}
globalThis.tideWorld = world; const { Sim, Bot } = await import('../js/sim.js'), opts = PLAYERS[name], out = [], falls = []; let most = 0, time = 0;
for (let seed = 1; seed <= 12; seed++) {
  const sim = new Sim(seed * 7919), bot = new Bot(sim, opts);
  while (!['won', 'lost'].includes(sim.phase) && sim.time < 4000) { sim.step(1 / 60, bot.input()); for (const e of sim.events) if (e.type === 'fall') falls.push(sim.wave + 1); sim.events.length = 0; most = Math.max(most, sim.foes.length); if (opts.extra) sim.extend(); }
  out.push(sim.phase === 'won' ? `W${sim.hp}${sim.falls ? `(${sim.falls} falls)` : ''}` : `L${sim.wave}`); if (seed === 1) time = Math.round(sim.time);
}
console.log(name.padEnd(16), out.join(' '), `(${time}s, at most ${most} at once)`, name === 'builds' && falls.length ? `fell on ${falls}` : '');
