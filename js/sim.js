// All the rules, with no rendering. Runs the same in the browser and in tools/balance.mjs.
export const RADIUS = 17.5, LAST_WAVE = 10, FLASH_COOLDOWN = 24;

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
export const PATHS = [
  { from: 1, ...smooth([[3, 28], [-0.8, 20.5], [2.6, 13.8], [-0.4, 8], [0, 2.9]]) },
  { from: 3, ...smooth([[-28, -6], [-20, -3], [-13, -7], [-7, -4], [-2.7, -1]]) },
  { from: 6, ...smooth([[28, -4], [20, -6], [13.5, -2.4], [8, -3.6], [2.7, -1]]) },
];
export const pointOn = (path, s, side = 0) => {
  let i = 1; while (i < path.at.length - 1 && path.at[i] < s) i++;
  const a = path.pts[i - 1], b = path.pts[i], d = path.at[i] - path.at[i - 1] || 1, t = Math.max(0, Math.min(1, (s - path.at[i - 1]) / d));
  const dx = (b[0] - a[0]) / d, dz = (b[1] - a[1]) / d;
  return { x: a[0] + (b[0] - a[0]) * t - dz * side, z: a[1] + (b[1] - a[1]) * t + dx * side, dx, dz };
};

export const KINDS = {
  lens: { name: 'עדשה', cost: [15, 35, 70], range: [6.5, 7.5, 8.5], power: [11, 23, 44] },
  bell: { name: 'פעמון', cost: [20, 45, 90], range: [4.6, 5.2, 6], power: [13, 27, 52], every: 1.6 },
  horn: { name: 'צופר ערפל', cost: [20, 40, 75], range: [5.5, 6.5, 7.5], power: [2, 2.8, 3.6], every: 3.2 },
  kiln: { name: 'כבשן ענבר', cost: [25, 50, 90], range: [0, 0, 0], power: [1, 2, 4], every: 2.6 },
};
const SITES = [
  ['lens', 4.6, 8.8, 1], ['bell', -1.4, 13.2, 1], ['kiln', -6, 4.6, 1], ['horn', -4.8, 9, 2],
  ['lens', -9.6, -1.6, 3], ['bell', -14.4, -2.6, 3], ['horn', -6.4, -7.6, 4],
  ['lens', 10, -6.4, 6], ['bell', 14.6, 2, 6], ['horn', 6.4, -0.4, 7], ['kiln', 7, 4.4, 4],
];
export const FOES = {
  wisp: { hp: 16, speed: 1.75, harm: 1, amber: 1, r: 0.45 },
  skitter: { hp: 11, speed: 3.1, harm: 1, amber: 1, r: 0.4 },
  hulk: { hp: 130, speed: 1.05, harm: 4, amber: 7, r: 0.95 },
  undertow: { hp: 520, speed: 0.62, harm: 12, amber: 45, r: 1.9 },
};
export const PERKS = {
  power: { name: 'חץ כבד', text: 'חצי הענבר פוגעים חזק יותר ב-35%', max: 5 },
  haste: { name: 'יד מהירה', text: 'השומר יורה מהר יותר ב-25%', max: 5 },
  multi: { name: 'חץ נוסף', text: 'עוד חץ בכל ירייה, למטרה נוספת', max: 3 },
  blast: { name: 'ענבר מתפוצץ', text: 'כל חץ פוגע גם במי שעומד ליד', max: 3 },
  crit: { name: 'עין חדה', text: 'סיכוי של 15% לפגיעה משולשת', max: 4 },
  reach: { name: 'פנס רחוק', text: 'טווח הירי גדל', max: 3 },
  swift: { name: 'מגפיים קלים', text: 'השומר רץ מהר יותר ב-12%', max: 3 },
  magnet: { name: 'מגנט ענבר', text: 'אוספים ענבר ממרחק גדול יותר', max: 3 },
  spark: { name: 'הבזק מהיר', text: 'ההבזק נטען מהר יותר ב-20%', max: 3 },
  mend: { name: 'תיקון המגדלור', text: 'המגדלור מקבל מיד 6 נקודות חיים', max: 99 },
};
export const waveConfig = (n) => {
  const list = [], add = (kind, count, start, gap) => { for (let i = 0; i < count; i++) list.push({ kind, t: start + i * gap }); };
  add('wisp', 6 + n * 4, 0, Math.max(0.35, 1.25 - n * 0.08));
  if (n >= 2) add('skitter', n * 3, 6, Math.max(0.3, 0.9 - n * 0.04));
  if (n >= 3) add('hulk', Math.ceil((n - 1) / 2), 8, 3.5);
  if (n % 5 === 0) add('undertow', n > LAST_WAVE ? 2 : 1, 12, 6);
  return { list: list.sort((a, b) => a.t - b.t), hp: 1.28 ** (n - 1) };
};

export class Sim {
  constructor(seed = Date.now()) {
    this.seed = seed >>> 0; this.time = 0; this.wave = 0; this.phase = 'day'; this.rest = 14;
    this.hero = { x: 2.5, z: 5, vx: 0, vz: 0, hp: 100, out: 0, zap: 0 };
    this.amber = 20; this.hp = this.maxHp = 20; this.flash = 0; this.kills = 0; this.score = 0; this.endless = false;
    this.combo = this.bestCombo = this.gathered = 0; this.lastKill = -9; this.perks = Object.fromEntries(Object.keys(PERKS).map((k) => [k, 0])); this.choices = null;
    this.foes = []; this.shots = []; this.drops = []; this.events = []; this.queue = []; this.id = 0;
    this.sites = SITES.map(([kind, x, z, from]) => ({ kind, x, z, from, level: 0, paid: 0, cool: 0, target: null }));
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  open(site) { return site.from <= Math.max(1, this.phase === 'day' ? this.wave + 1 : this.wave); }
  price(site) { return site.level < 3 ? KINDS[site.kind].cost[site.level] : 0; }
  nightNow() { if (this.phase === 'day' && !this.choices) this.rest = 0; }
  drop(x, z, value) {
    const lumps = Math.min(value, 9);
    for (let i = 0; i < lumps; i++) { const a = this.rnd() * 6.28, r = this.rnd() * 1.1, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, k = Math.min(1, (RADIUS + 0.5) / Math.hypot(px, pz));    // washes ashore if it fell in the sea
      this.drops.push({ id: this.id++, ox: x, oz: z, x: px * k, z: pz * k, value: Math.floor(value / lumps) + (i < value % lumps ? 1 : 0), age: 0 }); }
  }
  hit(foe, amount, quiet = true, big = false) {
    if (foe.hp <= 0) return;
    foe.hp -= amount; foe.hurt = 0.12; if (!quiet) this.emit('hurt', { x: foe.x, z: foe.z, amount: Math.round(amount), big, kind: foe.kind });
    if (foe.hp <= 0) { this.kills++; this.score += FOES[foe.kind].amber * 10; this.drop(foe.x, foe.z, FOES[foe.kind].amber); this.emit('die', { x: foe.x, z: foe.z, kind: foe.kind, id: foe.id });
      this.combo = this.time - this.lastKill < 2.4 ? this.combo + 1 : 1; this.lastKill = this.time; this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (this.combo % 10 === 0) { this.drop(this.hero.x, this.hero.z, 3); this.emit('combo', { n: this.combo }); } }
  }
  flashTime() { return FLASH_COOLDOWN * 0.8 ** this.perks.spark; }
  choose(i) {
    const key = this.choices?.[i]; if (!key) return; this.choices = null; this.perks[key]++;
    if (key === 'mend') this.hp = Math.min(this.maxHp, this.hp + 6); this.emit('perk', { key });
  }
  useFlash() {
    if (this.flash > 0 || this.phase !== 'night') return false;
    this.flash = this.flashTime(); this.emit('flash');
    for (const f of this.foes) { this.hit(f, 40 * (1 + this.wave * 0.18), false, true); f.slow = 2.5; }
    return true;
  }
  step(dt, input = { x: 0, z: 0 }) {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.time += dt; this.flash = Math.max(0, this.flash - dt);
    if (this.phase === 'day') {
      if (!this.choices) this.rest -= dt;
      if (this.rest <= 0) { this.wave++; this.phase = 'night'; this.clock = 0; const c = waveConfig(this.wave); this.queue = c.list; this.scale = c.hp; this.total = c.list.length; this.emit('night', { wave: this.wave }); }
    } else {
      this.clock += dt;
      const lanes = PATHS.filter((p) => p.from <= this.wave);
      while (this.queue.length && this.queue[0].t <= this.clock) {
        const { kind } = this.queue.shift(), path = kind === 'undertow' ? lanes[0] : lanes[Math.floor(this.rnd() * lanes.length)], hp = FOES[kind].hp * this.scale;
        this.foes.push({ id: this.id++, kind, path, s: 0, side: kind === 'undertow' ? 0 : (this.rnd() - 0.5) * 1.9, hp, max: hp, slow: 0, hurt: 0, x: 0, z: 0, dx: 0, dz: 0 });
      }
      if (!this.queue.length && !this.foes.length) this.dawn();
    }
    this.moveHero(dt, input); this.moveFoes(dt); this.moveShots(dt); this.runSites(dt); this.collect(dt);
    this.foes = this.foes.filter((f) => f.hp > 0);
  }
  dawn() {
    if (this.wave === LAST_WAVE && !this.endless) { this.phase = 'won'; this.score += this.hp * 50; this.emit('won'); return; }
    this.phase = 'day'; this.rest = 12; this.hp = Math.min(this.maxHp, this.hp + 2); this.combo = 0; this.emit('dawn');
    const pool = Object.keys(PERKS).filter((k) => this.perks[k] < PERKS[k].max && (k !== 'mend' || this.hp < 15)); this.choices = [];
    while (this.choices.length < 3) this.choices.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
  }
  goEndless() { this.endless = true; this.phase = 'night'; this.dawn(); }
  moveHero(dt, input) {
    const h = this.hero;
    if (h.out > 0) { h.out -= dt; h.vx = h.vz = 0; if (h.out <= 0) h.hp = 100; return; }
    const m = Math.hypot(input.x, input.z), k = m > 1 ? 1 / m : 1, ease = 1 - Math.exp(-14 * dt), pace = 7.6 * (1 + 0.12 * this.perks.swift);
    h.vx += (input.x * k * pace - h.vx) * ease; h.vz += (input.z * k * pace - h.vz) * ease;
    h.x += h.vx * dt; h.z += h.vz * dt; h.hp = Math.min(100, h.hp + 7 * dt);
    const out = (x, z, r) => { const d = Math.hypot(h.x - x, h.z - z); if (d < r) { h.x = x + (h.x - x) / (d || 1) * r; h.z = z + (h.z - z) / (d || 1) * r; } };
    out(0, 0, 2.5);
    for (const s of this.sites) if (s.level) out(s.x, s.z, 0.75);
    const d = Math.hypot(h.x, h.z); if (d > RADIUS) { h.x *= RADIUS / d; h.z *= RADIUS / d; }
    h.zap -= dt; if (h.zap > 0) return;
    const p = this.perks, reach = 5.6 + p.reach * 1.1, aim = this.foes.filter((f) => f.hp > 0 && f.s > 0.5).map((f) => [Math.hypot(f.x - h.x, f.z - h.z) - FOES[f.kind].r, f]).filter((q) => q[0] < reach).sort((a, b) => a[0] - b[0]).slice(0, 1 + p.multi);
    if (!aim.length) return;
    h.zap = 0.46 / (1 + 0.25 * p.haste); this.emit('shot', { x: aim[0][1].x, z: aim[0][1].z });
    for (const [, f] of aim) this.shots.push({ id: this.id++, x: h.x, z: h.z, tx: f.x, tz: f.z, foe: f, age: 0, crit: this.rnd() < p.crit * 0.15 });
  }
  moveShots(dt) {
    const damage = (7 + this.wave * 1.1) * (1 + 0.35 * this.perks.power);
    this.shots = this.shots.filter((q) => {
      if (q.foe.hp > 0) { q.tx = q.foe.x; q.tz = q.foe.z; }
      const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), go = 17 * dt; q.age += dt; q.dx = dx / (d || 1); q.dz = dz / (d || 1);
      if (d > go + 0.25) { q.x += q.dx * go; q.z += q.dz * go; return q.age < 2; }
      this.emit('strike', { x: q.tx, z: q.tz, crit: q.crit, dx: q.dx, dz: q.dz });
      const amount = damage * (q.crit ? 3 : 1); if (q.foe.hp > 0) this.hit(q.foe, amount, false, q.crit);
      if (this.perks.blast) { const r = 1.3 + 0.35 * this.perks.blast; this.emit('blast', { x: q.tx, z: q.tz, r }); for (const f of this.foes) if (f !== q.foe && f.hp > 0 && Math.hypot(f.x - q.tx, f.z - q.tz) - FOES[f.kind].r < r) this.hit(f, amount * 0.5, false); }
      return false;
    });
  }
  nearest(x, z, r) { let best = null, bd = r; for (const f of this.foes) { if (f.hp <= 0) continue; const d = Math.hypot(f.x - x, f.z - z) - FOES[f.kind].r; if (d < bd) { bd = d; best = f; } } return best; }
  moveFoes(dt) {
    const h = this.hero;
    for (const f of this.foes) {
      if (f.hp <= 0) continue;
      const def = FOES[f.kind];
      f.slow = Math.max(0, f.slow - dt); f.hurt = Math.max(0, f.hurt - dt);
      f.s += def.speed * (f.slow ? 0.5 : 1) * dt; Object.assign(f, pointOn(f.path, f.s, f.side));
      if (f.s >= f.path.len) { f.hp = 0; this.hp = Math.max(0, this.hp - def.harm); this.emit('harm', { x: f.x, z: f.z }); if (!this.hp) { this.phase = 'lost'; this.emit('lost'); return; } continue; }
      if (h.out <= 0 && Math.hypot(f.x - h.x, f.z - h.z) < def.r + 0.5) { h.hp -= (10 + def.harm * 5) * dt; if (h.hp <= 0) { h.out = 4; this.emit('out'); } }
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
      s.target = null;
      if (!s.level) continue;
      const i = s.level - 1;
      if (s.kind === 'lens') { let far = -1; for (const f of this.foes) if (f.hp > 0 && f.s > far && Math.hypot(f.x - s.x, f.z - s.z) - FOES[f.kind].r < k.range[i]) { far = f.s; s.target = f; } if (s.target) this.hit(s.target, k.power[i] * dt); continue; }
      s.cool -= dt; if (s.cool > 0) continue;
      if (s.kind === 'kiln') { s.cool = k.every; if (this.phase === 'night') this.drop(s.x + 1.7, s.z + 0.6, k.power[i]); continue; }
      const near = this.foes.filter((f) => f.hp > 0 && Math.hypot(f.x - s.x, f.z - s.z) - FOES[f.kind].r < k.range[i]);
      if (!near.length) continue;
      s.cool = k.every; this.emit(s.kind, { x: s.x, z: s.z, r: k.range[i] });
      for (const f of near) if (s.kind === 'bell') this.hit(f, k.power[i], false); else { const heavy = f.kind === 'undertow' ? 0.15 : f.kind === 'hulk' ? 0.5 : 1; f.s = Math.max(0, f.s - k.power[i] * heavy); f.slow = 1.8; }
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
      for (const o of [{ x: 0, z: 0, r: 3 }, ...sim.sites.filter((q) => q.level).map((q) => ({ x: q.x, z: q.z, r: 1.2 }))]) {    // walk around whatever is in the way
        const ox = o.x - h.x, oz = o.z - h.z, along = ox * ux + oz * uz, off = ox * uz - oz * ux;
        if (along > 0 && along < Math.min(d, o.r + 1) && Math.abs(off) < o.r) { const k = off > 0 ? -1 : 1, l = Math.hypot(ox, oz) || 1; ux = (k * oz) / l; uz = (-k * ox) / l; break; }
      }
      return { x: ux, z: uz }; };
    if (this.build) {
      const s = sim.sites.filter((q) => sim.open(q) && q.level < 3).sort((a, b) => (sim.price(a) - a.paid) - (sim.price(b) - b.paid))[0];
      if (s && sim.amber >= sim.price(s) - s.paid) return go(s.x, s.z, 1.4);
    }
    const d = sim.drops.slice().sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    return d ? go(d.x, d.z, 0.2) : go(0, 5.5, 0.6);
  }
}
