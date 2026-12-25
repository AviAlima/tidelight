// All the rules, with no rendering. Runs the same in the browser and in tools/balance.mjs.
import * as tide from './tide-rules.js';
import * as kingdom from './kingdom-rules.js';
import { VALLEY } from './pick.js';
const R = VALLEY ? kingdom : tide;
export const { KINDS, FOES, PERKS, EVENTS, DEBUT, HOME } = R;
export const RADIUS = 17.5, LAST_WAVE = 10, FLASH_COOLDOWN = 24, LIVES = 3;

const smooth = (pts) => {               // Catmull-Rom through the waypoints, then evenly spaced samples
  const p = [pts[0], ...pts, pts.at(-1)], raw = [];
  for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, f = (a) => 0.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3);
    raw.push([f(0), f(1)]);
  }
  raw.push(pts.at(-1));
  let len = 0; const at = raw.map((q, i) => (len += i ? Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) : 0));
  return { pts: raw, at, len };
};
export const PATHS = R.WAYS.map(({ from, pts }) => ({ from, ...smooth(pts) }));
export const pointOn = (path, s, side = 0) => {
  let i = 1; while (i < path.at.length - 1 && path.at[i] < s) i++;
  const a = path.pts[i - 1], b = path.pts[i], d = path.at[i] - path.at[i - 1] || 1, t = Math.max(0, Math.min(1, (s - path.at[i - 1]) / d));
  const dx = (b[0] - a[0]) / d, dz = (b[1] - a[1]) / d;
  return { x: a[0] + (b[0] - a[0]) * t - dz * side, z: a[1] + (b[1] - a[1]) * t + dx * side, dx, dz };
};

// Past level 3 a building keeps its shape but can always be made stronger, so amber never runs out of uses.
export const costOf = (kind, level) => (level < 3 ? KINDS[kind].cost[level] : Math.round(KINDS[kind].cost[2] * 1.45 ** (level - 2) / 5) * 5);
export const powerOf = (kind, level) => { const p = KINDS[kind].power, extra = Math.max(0, level - 3), v = p[Math.min(level, 3) - 1]; return KINDS[kind].act === 'mint' ? v + extra : KINDS[kind].act === 'horn' ? v + extra * 0.25 : v * (1 + 0.28 * extra); };
export class Sim {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0; this.time = 0; this.wave = 0; this.phase = 'day'; this.rest = 14;
    this.hero = { x: HOME.start[0], z: HOME.start[1], vx: 0, vz: 0, hp: 100, out: 0, zap: 0 };
    this.amber = HOME.coins; this.hp = this.maxHp = HOME.hp; this.flash = 0; this.kills = 0; this.score = 0; this.endless = false; this.lives = LIVES; this.falls = 0; this.extended = false;
    this.combo = this.bestCombo = this.gathered = 0; this.lastKill = -9; this.perks = Object.fromEntries(Object.keys(PERKS).map((k) => [k, 0])); this.choices = null;
    this.foes = []; this.shots = []; this.drops = []; this.events = []; this.queue = []; this.id = 0;
    this.strikes = []; this.born = []; this.bag = []; this.event = null; this.nextBolt = this.nextRain = 0;
    this.sites = R.SITES.map(([kind, x, z, from]) => ({ kind, x, z, from, level: 0, paid: 0, cool: 0, target: null }));
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  open(site) { return site.from <= Math.max(1, this.phase === 'day' ? this.wave + 1 : this.wave); }
  price(site) { return costOf(site.kind, site.level); }
  ticks(kiln) { return this.rest > kiln.cool ? 1 + Math.floor((this.rest - kiln.cool) / KINDS[kiln.kind].every) : 0; }
  mints() { return this.sites.filter((s) => s.level && KINDS[s.kind].act === 'mint'); }
  owed() { return this.phase === 'day' ? this.mints().reduce((sum, s) => sum + this.ticks(s) * powerOf(s.kind, s.level), 0) : 0; }
  nightNow() {                            // an upgrade has to be picked first; skipping the wait pays what the kilns would have made
    if (this.phase !== 'day' || this.choices || this.rest <= 0) return;
    const n = this.owed(); for (const s of this.mints()) s.cool += this.ticks(s) * KINDS[s.kind].every - this.rest;
    this.rest = 0; if (n) { this.amber += n; this.gathered += n; this.score += n; this.emit('skip', { n }); }
  }
  plan() {                                // boss nights stay clean; every event is seen once before any repeats
    const n = this.wave + 1; this.event = null; if (n < 3 || n % 5 === 0) return;
    if (!this.bag.length) { const all = Object.keys(EVENTS); while (all.length) this.bag.push(all.splice(Math.floor(this.rnd() * all.length), 1)[0]); }
    this.event = this.bag.pop();
  }
  on(event) { return this.phase === 'night' && this.event === event; }
  sight() { return this.on('fog') ? 0.72 : 1; }
  seen(f) { return f.hp > 0 && !f.under; }
  spawn(kind, path, s, side, hp) { return { id: this.id++, kind, path, s, side, hp, max: hp, slow: 0, hurt: 0, push: 0, x: 0, z: 0, dx: 0, dz: 0, beat: this.rnd() * 2, under: false, hold: 0, visits: [] }; }
  weather(dt) {
    if (this.on('rain') && (this.nextRain -= dt) <= 0) { this.nextRain = 1.5; const a = this.rnd() * 6.28, r = 11 + this.rnd() * 5.5; this.drop(Math.cos(a) * r, Math.sin(a) * r, 2); }
    if (this.on('storm') && this.foes.length && (this.nextBolt -= dt) <= 0) {
      this.nextBolt = 1.9; const h = this.hero, f = this.foes[Math.floor(this.rnd() * this.foes.length)], me = this.rnd() < 0.4;
      const p = me ? h : pointOn(f.path, f.s + (f.hold ? 0 : FOES[f.kind].speed * 1.2), f.side); this.strikes.push({ id: this.id++, x: p.x, z: p.z, r: 2.3, t: 1.3 });
    }
    this.strikes = this.strikes.filter((q) => {
      if ((q.t -= dt) > 0) return true; const h = this.hero; this.emit('bolt', { x: q.x, z: q.z, r: q.r });
      for (const f of this.foes) if (f.hp > 0 && Math.hypot(f.x - q.x, f.z - q.z) - FOES[f.kind].r < q.r) { this.hit(f, 22 * this.scale, false, true); f.under = false; }
      if (h.out <= 0 && Math.hypot(h.x - q.x, h.z - q.z) < q.r) { h.hp -= 55; if (h.hp <= 0) { h.out = 4; this.emit('out'); } }
      return false;
    });
  }
  drop(x, z, value) {
    const lumps = Math.min(value, 9);
    for (let i = 0; i < lumps; i++) { const a = this.rnd() * 6.28, r = this.rnd() * 1.1, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, k = Math.min(1, (RADIUS + 0.5) / Math.hypot(px, pz));    // washes ashore if it fell in the sea
      this.drops.push({ id: this.id++, ox: x, oz: z, x: px * k, z: pz * k, value: Math.floor(value / lumps) + (i < value % lumps ? 1 : 0), age: 0 }); }
  }
  hit(foe, amount, quiet = true, big = false, arrow = false) {
    if (foe.hp <= 0) return; if (arrow && FOES[foe.kind].armour) { amount *= FOES[foe.kind].armour; if (this.rnd() < 0.4) this.emit('clang', { x: foe.x, z: foe.z }); }      // a wall of shields stops most of an arrow
    foe.hp -= amount; foe.hurt = 0.12; if (!quiet) this.emit('hurt', { x: foe.x, z: foe.z, amount: Math.round(amount), big, kind: foe.kind });
    if (foe.hp <= 0) { this.kills++; this.score += FOES[foe.kind].amber * 10; this.drop(foe.x, foe.z, Math.ceil(FOES[foe.kind].amber * (this.on('fog') ? 1.5 : 1)));
      const kids = FOES[foe.kind].bursts; if (kids) { for (let i = 0; i < 4; i++) this.born.push(this.spawn(kids, foe.path, Math.max(0, foe.s - i * 0.5), (i % 2 ? 1 : -1) * (0.4 + i * 0.15), FOES[kids].hp * this.scale)); this.total += 4; } this.emit('die', { x: foe.x, z: foe.z, kind: foe.kind, id: foe.id });
      this.combo = this.time - this.lastKill < 2.4 ? this.combo + 1 : 1; this.lastKill = this.time; this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (this.combo % 10 === 0) { this.drop(this.hero.x, this.hero.z, 3); this.emit('combo', { n: this.combo }); } }
  }
  flashTime() { return FLASH_COOLDOWN * 0.8 ** this.perks.spark; }
  choose(i) {
    const key = this.choices?.[i]; if (!key) return; this.choices = null; this.perks[key]++;
    if (key === 'mend') this.hp = Math.min(this.maxHp, this.hp + HOME.mend); this.emit('perk', { key });
  }
  useFlash() {
    if (this.flash > 0 || this.phase !== 'night') return false;
    this.flash = this.flashTime(); this.emit('flash');
    for (const f of this.foes) { this.hit(f, 40 * (1 + this.wave * 0.18), false, true); f.slow = 2.5; f.under = false; f.beat = 0; }
    return true;
  }
  step(dt, input = { x: 0, z: 0 }) {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.time += dt; this.flash = Math.max(0, this.flash - dt);
    if (this.phase === 'day') {
      if (!this.choices) this.rest -= dt;
      if (this.rest <= 0) { this.wave++; this.phase = 'night'; this.clock = 0; const c = R.waveConfig(this.wave); this.queue = c.list; this.scale = c.hp; this.total = c.list.length; this.emit('night', { wave: this.wave }); }
    } else {
      this.clock += dt;
      const lanes = PATHS.filter((p) => p.from <= this.wave);
      while (this.queue.length && this.queue[0].t <= this.clock) {
        const { kind, lane, side } = this.queue.shift(), boss = FOES[kind].size === 'big', path = boss ? lanes[0] : lane === undefined ? lanes[Math.floor(this.rnd() * lanes.length)] : lanes[lane % lanes.length], hp = FOES[kind].hp * this.scale;      // a marching column names its road and rank; everyone else comes from anywhere
        this.foes.push(this.spawn(kind, path, 0, boss ? 0 : side ?? (this.rnd() - 0.5) * 1.9, hp * (this.event === 'surge' ? 0.8 : 1)));
      }
      if (!this.queue.length && !this.foes.length) this.dawn();
    }
    this.weather(dt); this.moveHero(dt, input); this.moveFoes(dt); this.moveShots(dt); this.runSites(dt); this.collect(dt);
    this.foes = this.foes.filter((f) => f.hp > 0).concat(this.born); this.born = [];
  }
  dawn() {
    if (this.wave === LAST_WAVE && !this.endless) { this.phase = 'won'; this.score += this.hp * 50; this.emit('won'); return; }
    this.phase = 'day'; this.rest = 12; this.hp = Math.min(this.maxHp, this.hp + 2); this.combo = 0; this.strikes = []; this.plan(); this.emit('dawn');
    const pool = Object.keys(PERKS).filter((k) => this.perks[k] < PERKS[k].max && (k !== 'mend' || this.hp < this.maxHp * 0.75)); this.choices = [];
    while (this.choices.length < 3) this.choices.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
  }
  fall() {                                // the light went out: use up a life and face the same night again
    this.falls++; this.lives--;
    if (this.lives > 0) this.retry(); else { this.phase = 'lost'; this.emit('lost'); }
  }
  retry() {                               // everything built and gathered stays; the lighthouse is whole again
    this.wave--; this.phase = 'day'; this.rest = 14; this.hp = this.maxHp; this.flash = 0; this.combo = 0;
    this.foes = []; this.born = []; this.queue = []; this.shots = []; this.strikes = []; for (const s of this.sites) { s.off = 0; s.target = null; }
    Object.assign(this.hero, { hp: 100, out: 0 }); this.emit('fall', { lives: this.lives });
  }
  extend() { if (this.phase !== 'lost' || this.extended) return; this.extended = true; this.lives = LIVES; this.retry(); }      // three more, once a game
  goEndless() { this.endless = true; this.phase = 'night'; this.dawn(); }
  moveHero(dt, input) {
    const h = this.hero;
    if (h.out > 0) { h.out -= dt; h.vx = h.vz = 0; if (h.out <= 0) h.hp = 100; return; }
    const m = Math.hypot(input.x, input.z), k = m > 1 ? 1 / m : 1, ease = 1 - Math.exp(-14 * dt), pace = HOME.pace * (1 + 0.12 * this.perks.swift);
    h.vx += (input.x * k * pace - h.vx) * ease; h.vz += (input.z * k * pace - h.vz) * ease;
    h.x += h.vx * dt; h.z += h.vz * dt; h.hp = Math.min(100, h.hp + 7 * dt);
    const out = (x, z, r) => { const d = Math.hypot(h.x - x, h.z - z); if (d < r) { h.x = x + (h.x - x) / (d || 1) * r; h.z = z + (h.z - z) / (d || 1) * r; } };
    out(0, 0, HOME.core);
    for (const s of this.sites) if (s.level) out(s.x, s.z, 0.75);
    const d = Math.hypot(h.x, h.z); if (d > RADIUS) { h.x *= RADIUS / d; h.z *= RADIUS / d; }
    h.zap -= dt; if (h.zap > 0) return;
    const p = this.perks, reach = (HOME.reach + p.reach * 1.1) * this.sight(), aim = this.foes.filter((f) => this.seen(f) && f.s > 0.5).map((f) => [Math.hypot(f.x - h.x, f.z - h.z) - FOES[f.kind].r, f]).filter((q) => q[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, 1 + p.multi);
    if (!aim.length) return;
    h.zap = 0.46 / (1 + 0.25 * p.haste); this.emit('shot', { x: aim[0][1].x, z: aim[0][1].z });
    for (const [, f] of aim) this.shots.push({ id: this.id++, x: h.x, z: h.z, tx: f.x, tz: f.z, foe: f, age: 0, crit: this.rnd() < p.crit * 0.15 });
  }
  moveShots(dt) {
    const arrow = (HOME.arrow[0] + this.wave * HOME.arrow[1]) * (1 + 0.35 * this.perks.power);
    this.shots = this.shots.filter((q) => {
      if (q.pierce || q.lob) return this.heavy(q, dt);
      const damage = q.power || arrow; if (q.foe.hp > 0) { q.tx = q.foe.x; q.tz = q.foe.z; }
      const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), go = 17 * dt; q.age += dt; q.dx = dx / (d || 1); q.dz = dz / (d || 1);
      if (d > go + 0.25) { q.x += q.dx * go; q.z += q.dz * go; return q.age < 2; }
      this.emit('strike', { x: q.tx, z: q.tz, crit: q.crit, dx: q.dx, dz: q.dz });
      const amount = damage * (q.crit ? 3 : 1); if (q.foe.hp > 0) this.hit(q.foe, amount, false, q.crit, true);
      if (this.perks.blast && !q.power) { const r = 1.3 + 0.35 * this.perks.blast; this.emit('blast', { x: q.tx, z: q.tz, r }); for (const f of this.foes) if (f !== q.foe && this.seen(f) && Math.hypot(f.x - q.tx, f.z - q.tz) - FOES[f.kind].r < r) this.hit(f, amount * 0.5, false); }
      return false;
    });
  }
  heavy(q, dt) {                          // a ballista bolt flies straight through a column; a catapult stone comes down on it
    q.age += dt;
    if (q.pierce) { const go = 21 * dt; q.x += q.dx * go; q.z += q.dz * go; for (const f of this.foes) if (this.seen(f) && !q.done.has(f.id) && Math.hypot(f.x - q.x, f.z - q.z) < FOES[f.kind].r + 0.55) { q.done.add(f.id); this.hit(f, q.power, false, true); this.emit('strike', { x: f.x, z: f.z, crit: true, dx: q.dx, dz: q.dz }); } return q.age * 21 < q.pierce; }
    const u = Math.min(1, q.age / q.lob); q.x = q.ox + (q.tx - q.ox) * u; q.z = q.oz + (q.tz - q.oz) * u; if (u < 1) return true;
    this.emit('crash', { x: q.tx, z: q.tz, r: q.wide }); for (const f of this.foes) if (this.seen(f) && Math.hypot(f.x - q.tx, f.z - q.tz) - FOES[f.kind].r < q.wide) { this.hit(f, q.power, false, true); f.push = Math.max(f.push, 0.7 * (FOES[f.kind].heavy ?? 1)); } return false;
  }
  nearest(x, z, r) { let best = null, bd = r; for (const f of this.foes) { if (f.hp <= 0) continue; const d = Math.hypot(f.x - x, f.z - z) - FOES[f.kind].r; if (d < bd) { bd = d; best = f; } } return best; }
  moveFoes(dt) {
    const h = this.hero, riding = HOME.trample && h.out <= 0 && Math.hypot(h.vx, h.vz) > 5, leads = this.foes.filter((f) => f.hp > 0 && FOES[f.kind].leads);
    for (const f of this.foes) {
      if (f.hp <= 0) continue;
      const def = FOES[f.kind]; f.led = leads.length > 0 && !def.size && leads.some((q) => q !== f && Math.hypot(q.x - f.x, q.z - f.z) < 5);
      if (def.calls && (f.beat -= dt) <= 0) { f.beat = 7; this.emit('call', { x: f.x, z: f.z }); for (let i = 0; i < 6; i++) this.born.push(this.spawn(def.calls, f.path, Math.max(0, f.s + 1.2 - (i / 3 | 0) * 0.9), (i % 3 - 1) * 0.75, FOES[def.calls].hp * this.scale)); this.total += 6; }
      if (riding && !def.heavy && !(f.dazed > this.time) && Math.hypot(f.x - h.x, f.z - h.z) < 1.15) { f.dazed = this.time + 1; f.push = Math.max(f.push, 1.3); this.hit(f, HOME.trample * this.scale, false); this.emit('ram', { x: f.x, z: f.z }); if (f.hp <= 0) continue; }      // a galloping horse scatters light soldiers
      f.slow = Math.max(0, f.slow - dt); f.hurt = Math.max(0, f.hurt - dt);
      if (def.dives && (f.beat -= dt) <= 0) { f.under = !f.under; f.beat = f.under ? 2.4 : 2; this.emit(f.under ? 'dive' : 'surface', { x: f.x, z: f.z }); }
      if (def.douses) {
        if (!f.hold && f.visits.length < 2) { const s = this.sites.find((q) => q.level && !(q.off > 0) && !f.visits.includes(q) && Math.hypot(q.x - f.x, q.z - f.z) < 4.9); if (s) { f.visits.push(s); f.hold = 6; f.prey = s; this.emit('douse', { x: s.x, z: s.z }); } }
        if (f.hold) { f.hold = Math.max(0, f.hold - dt); f.prey.off = 0.25; }
      }
      if (f.push > 0) {                     // thrown back by a foghorn: fast at first, then sliding to a stop
        const back = Math.min(f.push, (f.push * 6 + 1.2) * dt); f.push = f.s > back ? f.push - back : 0; f.s = Math.max(0, f.s - back);
      } else f.s += f.hold ? 0 : def.speed * (f.slow ? 0.5 : 1) * (this.on('surge') ? 1.3 : 1) * (f.led ? 1.35 : 1) * dt; Object.assign(f, pointOn(f.path, f.s, f.side));
      if (f.s >= f.path.len) { f.hp = 0; this.hp = Math.max(0, this.hp - def.harm); this.emit('harm', { x: f.x, z: f.z }); if (!this.hp) { this.fall(); return; } continue; }
      if (h.out <= 0 && !f.under && Math.hypot(f.x - h.x, f.z - h.z) < def.r + 0.5) { h.hp -= (10 + def.harm * 5) * dt; if (h.hp <= 0) { h.out = 4; this.emit('out'); } }
    }
  }
  runSites(dt) {
    const h = this.hero;
    this.paying = null;
    for (const s of this.sites) {
      if (!this.open(s)) continue;
      const k = KINDS[s.kind], cost = this.price(s);
      if (cost && h.out <= 0 && Math.hypot(h.x - s.x, h.z - s.z) < 1.7 && Math.hypot(h.vx, h.vz) < 1.5) {       // stand still beside it to pay
        this.paying = s;
        s.meter = (s.meter || 0) + dt * Math.max(14, cost / 1.4);
        while (s.meter >= 1 && this.amber > 0 && s.paid < cost) { s.meter--; s.paid++; this.amber--; this.emit('pay', { x: s.x, z: s.z }); }
        s.meter = Math.min(s.meter, 1);
        if (s.paid >= cost) { s.level++; s.paid = 0; this.emit('build', { site: s }); }
      }
      if (s.paid && (h.out > 0 || Math.hypot(h.x - s.x, h.z - s.z) >= 1.7)) {      // walked away before it was finished: the amber comes back
        this.amber += s.paid; this.emit('refund', { x: s.x, z: s.z, n: s.paid }); s.paid = 0; s.meter = 0;
      }
      s.target = null;
      if (!s.level) continue;
      if (s.off > 0) { s.off -= dt; continue; }
      const i = Math.min(s.level, 3) - 1, power = powerOf(s.kind, s.level), range = k.range[i] * this.sight();
      if (k.act === 'beam') { let far = -1; for (const f of this.foes) if (this.seen(f) && f.s > far && Math.hypot(f.x - s.x, f.z - s.z) - FOES[f.kind].r < range) { far = f.s; s.target = f; } if (s.target) this.hit(s.target, power * dt); continue; }
      if (k.act === 'mint' && this.choices) continue;      // the day stands still while an upgrade is being picked
      s.cool -= dt; if (s.cool > 0) continue;
      if (k.act === 'volley' || k.act === 'pierce' || k.act === 'lob') {
        const list = []; for (const f of this.foes) { const d = Math.hypot(f.x - s.x, f.z - s.z); if (this.seen(f) && f.s > 0.5 && d - FOES[f.kind].r < range && d > (k.least || 0)) list.push([f.path.len - f.s, f]); } if (!list.length) continue; list.sort((a, b) => a[0] - b[0]);
        s.cool = k.every; const best = list[0][1], shot = { x: s.x, z: s.z, foe: best, age: 0, crit: false, power: power * (1 + 0.2 * (this.perks.drill || 0)), high: k.high }; s.aim = Math.atan2(best.x - s.x, best.z - s.z);
        if (k.act === 'volley') for (const [, f] of list.slice(0, k.arrows[i])) this.shots.push({ ...shot, id: this.id++, foe: f, tx: f.x, tz: f.z });
        else if (k.act === 'pierce') this.shots.push({ ...shot, id: this.id++, dx: Math.sin(s.aim), dz: Math.cos(s.aim), pierce: range + 3, done: new Set() });
        else { const lob = 0.95, p = pointOn(best.path, best.s + (best.hold ? 0 : FOES[best.kind].speed * (best.slow ? 0.5 : 1) * lob), best.side); this.shots.push({ ...shot, id: this.id++, ox: s.x, oz: s.z, tx: p.x, tz: p.z, lob, wide: k.wide[i] }); }
        this.emit('loose', { site: s }); continue;
      }
      if (k.act === 'shoot') {              // aims at whoever is closest to the lighthouse along its path
        let best = null, left = 1e9; for (const f of this.foes) if (this.seen(f) && f.s > 0.5 && f.path.len - f.s < left && Math.hypot(f.x - s.x, f.z - s.z) - FOES[f.kind].r < range) { left = f.path.len - f.s; best = f; }
        if (best) { s.cool = k.every; s.aim = Math.atan2(best.x - s.x, best.z - s.z); this.shots.push({ id: this.id++, x: s.x, z: s.z, tx: best.x, tz: best.z, foe: best, age: 0, crit: false, power, high: 2.6 }); this.emit('loose', { site: s }); }
        continue;
      }
      if (k.act === 'mint') { s.cool = k.every; this.drop(s.x + 1.7, s.z + 0.6, power); continue; }
      const near = this.foes.filter((f) => (k.act === 'ring' ? f.hp > 0 : this.seen(f)) && Math.hypot(f.x - s.x, f.z - s.z) - FOES[f.kind].r < range);
      if (!near.length) continue;
      s.cool = k.every; this.emit(s.kind, { x: s.x, z: s.z, r: range });
      for (const f of near) if (k.act === 'ring') { this.hit(f, power, false); if (f.under) { f.under = false; f.beat = 2.6; } } else { f.push = Math.max(f.push, power * (FOES[f.kind].heavy ?? 1)); f.slow = 1.8; }
    }
  }
  collect(dt) {
    const h = this.hero, reach = 3.2 + this.perks.magnet * 1.2, all = this.phase === 'day';      // at dawn every last piece flies to the keeper
    this.drops = this.drops.filter((d) => {
      d.age += dt; if (h.out > 0 || d.age < 0.42) return true;
      const dx = h.x - d.x, dz = h.z - d.z, l = Math.hypot(dx, dz);
      if (l < 0.7) { this.amber += d.value; this.gathered += d.value; this.score += d.value; this.emit('pick', { x: d.x, z: d.z }); return false; }
      if (l < reach || all) { const v = Math.min(l, (all ? 24 : 14) * dt) / l; d.x += dx * v; d.z += dz * v; }
      return true;
    });
  }
}

// A scripted player: builds when it can afford to, otherwise sweeps up amber.
export class Bot {
  constructor(sim, { build = true, move = true } = {}) { Object.assign(this, { sim, build, move }); }
  input() {
    const { sim } = this, h = sim.hero; if (sim.choices) sim.choose(0); if (!this.move) return { x: 0, z: 0 };
    if (sim.phase === 'night' && sim.foes.length > 9) sim.useFlash();
    const go = (x, z, stop) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); if (d < stop) return { x: 0, z: 0 };
      let ux = dx / d, uz = dz / d;
      for (const o of [{ x: 0, z: 0, r: HOME.core + 0.5 }, ...sim.sites.filter((q) => q.level).map((q) => ({ x: q.x, z: q.z, r: 1.2 }))]) {    // walk around whatever is in the way
        const ox = o.x - h.x, oz = o.z - h.z, along = ox * ux + oz * uz, off = ox * uz - oz * ux;
        if (along > 0 && along < Math.min(d, o.r + 1) && Math.abs(off) < o.r) { const k = off > 0 ? -1 : 1, l = Math.hypot(ox, oz) || 1; ux = (k * oz) / l; uz = (-k * ox) / l; break; }
      }
      return { x: ux, z: uz }; };
    if (this.build) {
      const s = sim.sites.filter((q) => sim.open(q)).sort((a, b) => (sim.price(a) - a.paid) - (sim.price(b) - b.paid))[0];
      if (s && sim.amber >= sim.price(s) - s.paid) return go(s.x, s.z, 1.4);
    }
    const d = sim.drops.slice().sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    return d ? go(d.x, d.z, 0.2) : go(0, HOME.idle, 0.6);
  }
}
