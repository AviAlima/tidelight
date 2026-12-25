// The opening film. It runs the real rules with a scripted keeper, so everything it shows is what the game does.
import { Sim, PATHS, HOME } from './sim.js';
import { VALLEY } from './pick.js';
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ease = (t) => t * t * (3 - 2 * t);
const foe = (sim, kind, s, side = 0, path = 0, hp = 14) => sim.foes.push(sim.spawn(kind, PATHS[path], s, side, hp));
const night = (sim, wave) => { sim.phase = 'night'; sim.wave = wave; sim.scale = 1; sim.clock = 0; sim.total = 1; sim.queue = [{ kind: VALLEY ? 'pike' : 'wisp', t: 1e9 }]; sim.foes = []; sim.shots = []; sim.event = null; };      // the far-off last creature keeps the night from ending
const stand = (sim, x, z) => Object.assign(sim.hero, { x, z, vx: 0, vz: 0, hp: 100, out: 0 });
const toward = (sim, x, z) => { const dx = x - sim.hero.x, dz = z - sim.hero.z, d = Math.hypot(dx, dz); return d < 0.25 ? { x: 0, z: 0 } : { x: dx / d, z: dz / d }; };
// Each beat: seconds, caption, what to set up, what the keeper does, and the camera's path as [from, to, look from, look to].
const ISLAND = [
  { d: 4.6, text: 'על אי קטן בלב הים, מגדלור אחד עוד דולק', dark: 0.42, start: (s) => { s.rest = 4; stand(s, 2.2, 4.6); }, act: (s, t) => { s.rest = Math.max(1, 4 - t); }, cam: [[15, 5, 30], [7, 6.5, 21], [0, 5, 0], [0, 4.2, 0]] },
  { d: 4.4, text: 'כשהשמש שוקעת, יצורי ערפל עולים מהים', start: (s) => { night(s, 1); stand(s, 0, 4.5); foe(s, 'hulk', 6.2, 0, 0, 200); [[8.6, -0.8], [8.2, 0.9], [4.6, -0.9], [4.2, 0.8], [2.6, 0]].forEach(([q, k], i) => foe(s, i % 2 ? 'skitter' : 'wisp', q - (i % 2) * 2, k, 0, 200)); }, cam: [[2, 2.6, 13.6], [1.5, 2.1, 13.2], [0.1, 1.2, 21], [-0.1, 1.3, 20.5]] },
  { d: 4.8, text: 'גוררים אצבע כדי לרוץ. השומר יורה לבד', finger: true, start: (s) => { night(s, 1); stand(s, -2.6, 9.6); [[14.6, 0.5], [13.4, -0.7], [12, 0.6], [10.6, -0.4]].forEach(([q, k]) => foe(s, 'wisp', q, k, 0, 22)); }, act: (s, t) => toward(s, t < 1.7 ? 2.4 : t < 3.4 ? -1.6 : 1.6, t < 1.7 ? 9.2 : 7.8), follow: [1.2, 9.6, 9.6, 2.4] },
  { d: 4.6, text: 'כל יצור שנפל משאיר ענבר. אספו אותו', start: (s) => { night(s, 1); stand(s, 3.2, 7.4); foe(s, 'hulk', 14.5, 0, 0, 1); [[12.6, 0.6], [16.6, -0.5], [15.8, 0.8]].forEach(([q, k]) => foe(s, 'wisp', q, k, 0, 1)); }, act: (s, t) => { if (t > 0.5) for (const f of s.foes) s.hit(f, 9); return t < 1.3 ? { x: 0, z: 0 } : toward(s, t < 2.6 ? 1.6 : -1, t < 2.6 ? 12.6 : 15.4); }, follow: [2, 7.6, 8.4, 1.6] },
  { d: 6.2, text: 'עומדים בעיגול, משלמים בענבר ובונים', plots: true, start: (s) => { night(s, 1); s.amber = 15; stand(s, 1.8, 7.4); s.sites[0].level = s.sites[0].paid = 0; }, act: (s, t) => { if (t > 3.1 && !s.sent) { s.sent = true; [[13, 0], [11.8, 0.7]].forEach(([q, k]) => foe(s, 'wisp', q, k, 0, 40)); } return toward(s, 3.3, 8.6); }, cam: [[6.6, 4.6, 16.4], [8.4, 5.2, 16.6], [3.9, 1, 8.8], [3.4, 1.2, 9.4]] },
  { d: 4.8, text: 'צפוף מדי? ההבזק פוגע בכל מי שעל האי', start: (s) => { night(s, 1); s.flash = 0; stand(s, 1.6, 5.2); for (let i = 0; i < 16; i++) foe(s, i % 3 ? 'wisp' : 'skitter', 8.5 + i * 0.72, (i % 3 - 1) * 0.8, 0, 30); }, act: (s, t) => { if (t > 1.7) s.useFlash(); }, cam: [[5, 10.5, 27], [2.5, 12, 25.5], [0, 2.6, 8], [0, 3.2, 6]] },
  { d: 4.8, text: 'החזיקו עשרה לילות, עד שיעלה הבוקר', start: (s) => { night(s, 1); s.phase = 'day'; s.rest = 60; s.drops = []; s.sites.forEach((q, i) => { if (q.from <= 2) q.level = 1 + i % 3; }); stand(s, 1.6, 6.2); }, cam: [[-10, 5, 22], [-4, 13, 25], [0, 4.6, 0], [0, 2.4, 2]] },
];
// The valley's film. A rank is three soldiers side by side; `ranks` sends a whole column down the road.
const ranks = (sim, from, n, hp = 200, gap = 1.05) => { for (let i = 0; i < n; i++) for (const k of [-0.8, 0, 0.8]) foe(sim, 'pike', from - i * gap, k, 0, hp); };
const VALE = [
  { d: 4.8, text: 'בעמק ירוק, בין ההרים, טירה אחת עוד עומדת', gold: 0.55, start: (s) => { s.rest = 60; stand(s, 2.6, 7); }, cam: [[-13, 3.4, 25], [-6, 5.4, 18], [0, 5.4, 0], [0, 4.2, 0]] },
  { d: 4.8, text: 'מעבר לנהר מתקרב צבא, שורה אחרי שורה', gold: 0.8, start: (s) => { night(s, 1); stand(s, 0, 6); foe(s, 'captain', 15.6, 0, 0, 200); ranks(s, 14, 13); }, cam: [[3.4, 2.4, 11], [2.6, 2.1, 10.2], [-0.4, 1.4, 20], [-0.4, 1.3, 19]] },
  { d: 4.8, text: 'גוררים אצבע כדי לדהור. הרוכב יורה לבד', gold: 0.5, finger: true, start: (s) => { night(s, 1); stand(s, -3.2, 9.4); for (const [q, k] of [[21.5, 0.6], [20.4, -0.7], [19.2, 0.6], [18, -0.4], [17, 0.5]]) foe(s, 'pike', q, k, 0, 24); }, act: (s, t) => toward(s, t < 1.8 ? 3.4 : t < 3.6 ? -2.6 : 2, t < 1.8 ? 8.4 : 7.4), follow: [1.6, 9.4, 10.4, 2.4] },
  { d: 4.6, text: 'כל חייל שנופל משאיר מטבעות. אספו אותן', gold: 0.5, start: (s) => { night(s, 1); stand(s, 3.4, 6.6); foe(s, 'shield', 21.4, 0, 0, 1); for (const [q, k] of [[20, 0.7], [23, -0.6], [22.4, 0.8], [19.4, -0.5], [24, 0.2]]) foe(s, 'pike', q, k, 0, 1); }, act: (s, t) => { if (t > 0.5) for (const f of s.foes) s.hit(f, 9); return t < 1.2 ? { x: 0, z: 0 } : toward(s, t < 2.7 ? 1.6 : 0.2, t < 2.7 ? 9.4 : 12.4); }, follow: [2.2, 8, 9.4, 1.6] },
  { d: 6.2, text: 'עומדים בעיגול, משלמים ובונים מגדלי חצים', gold: 0.45, plots: true, start: (s) => { night(s, 1); s.amber = 15; stand(s, 1.4, 8); s.sites[0].level = s.sites[0].paid = 0; }, act: (s, t) => { if (t > 2.6 && !s.sent) { s.sent = true; for (const [q, k] of [[20.6, 0], [21.6, 0.7], [21.6, -0.7], [22.8, 0], [23.8, 0.7]]) foe(s, 'pike', q, k, 0, 30); } return toward(s, 2.9, 7.9); }, cam: [[8.6, 5.4, 16.4], [9.6, 5.8, 15.8], [3.2, 1.4, 8.2], [2.8, 1.8, 8.8]] },
  { d: 4.8, text: 'צפוף מדי? מטח החצים פוגע בכולם', gold: 0.85, start: (s) => { night(s, 1); s.flash = 0; stand(s, 2.4, 7.2); ranks(s, 23.6, 11, 30); }, act: (s, t) => { if (t > 1.6) s.useFlash(); }, cam: [[6, 9.5, 27], [3, 11.5, 25.5], [0, 2, 10], [0, 2.6, 8]] },
  { d: 5, text: 'החזיקו עשרה גלים, והעמק שלכם', gold: 0.6, start: (s) => { night(s, 1); s.phase = 'day'; s.rest = 60; s.drops = []; s.sites.forEach((q, i) => { if (q.from <= 5) q.level = 1 + i % 3; }); stand(s, 1.8, 7.2); }, cam: [[-11, 5, 21], [-5, 13, 24], [0, 4.4, 0], [0, 2.4, 2]] },
];
export const BEATS = VALLEY ? VALE : ISLAND;
export class Intro {
  constructor(show, done) { Object.assign(this, { show, done, i: -1, t: 0, sim: new Sim(5) }); this.next(); }
  get beat() { return BEATS[this.i]; }
  next() { this.i++; this.t = 0; if (!this.beat) { this.done(); return; } this.sim.choices = null; this.beat.start(this.sim); this.show(this.beat, this.i); }
  step(dt) { this.t += dt; if (this.t >= this.beat.d) this.next(); }
  input() { this.sim.hp = HOME.hp; return this.beat?.act?.(this.sim, this.t) || { x: 0, z: 0 }; }
  aim(calm) {                              // where the camera is and what it looks at, right now
    const u = calm ? 0.6 : ease(Math.min(1, this.t / this.beat.d)), b = this.beat, h = this.sim.hero;
    if (b.follow) { const turn = calm ? 0 : (u - 0.5) * 0.5, [x, y, z, ahead] = b.follow; return [[h.x + x * Math.cos(turn) + z * Math.sin(turn), y, h.z + z * Math.cos(turn) - x * Math.sin(turn)], [h.x - 0.3, 0.9, h.z + ahead], this.t < 0.05]; }
    return [mix(b.cam[0], b.cam[1], u), mix(b.cam[2], b.cam[3], u), true];
  }
}
