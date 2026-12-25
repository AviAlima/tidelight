import * as THREE from 'three';
import { Sim, Bot, PATHS, KINDS, FOES, LAST_WAVE, FLASH_COOLDOWN, pointOn } from './sim.js';
import * as model from './models.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const params = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'tidelight-v1'; let save = { best: 0, muted: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, 160);
scene.fog = new THREE.Fog(0x000000, 40, 85);
const hemi = new THREE.HemisphereLight(0xffffff, 0x557788, 1), sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-14, 22, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 65 }); scene.add(hemi, sun);

// ---------- the island ----------
const wobble = (a) => 1 + 0.045 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2) + 0.02 * Math.sin(a * 11);
const slab = (r, y, color, wave = 1) => {
  const s = new THREE.Shape(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, d = r * lerp(1, wobble(a), wave); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.25, bevelSegments: 1 }), new THREE.MeshLambertMaterial({ color }));
  m.rotation.x = -Math.PI / 2; m.position.y = y - 1.65; m.receiveShadow = true; scene.add(m); return m;
};
slab(19, -0.18, 0xe9c78f); slab(15.6, 0, 0x5f9f7c);
const ribbon = (path, width, y, color) => {
  const v = [], ix = [], n = 90;
  for (let i = 0; i <= n; i++) { const s = path.len * i / n, w = width * (1 + 0.1 * Math.sin(i * 0.4)); for (const k of [-w, w]) { const p = pointOn(path, s, k); v.push(p.x, y, p.z); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
};
const lanes = PATHS.map((p) => { const g = new THREE.Group(); g.add(ribbon(p, 1.75, 0.03, 0xc79a68), ribbon(p, 1.4, 0.05, 0xe6bf8a)); scene.add(g); return g; });
const seaGeo = new THREE.PlaneGeometry(150, 150, 56, 56).rotateX(-Math.PI / 2), sea = new THREE.Mesh(seaGeo.toNonIndexed(), new THREE.MeshLambertMaterial({ color: 0x2b8f9c, flatShading: true }));
sea.position.y = -0.75; scene.add(sea);
const foam = new THREE.Mesh(new THREE.RingGeometry(19.3, 20.2, 90, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
{ const p = foam.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = wobble(Math.atan2(-p.getZ(i), p.getX(i))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } foam.position.y = -0.42; scene.add(foam);
const put = (parts, x, z, s = 1, r = 0, y = 0) => { const m = model.mesh(parts); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = r; scene.add(m); return m; };
[[-11, 8.5], [-9, 11], [11.5, 9], [8.5, 12.5], [-2, -13], [3, -14], [-15.500, 3.5], [15, -10], [-11, -12]].forEach(([x, z], i) => put(model.palm(), x, z, 0.9 + (i % 3) * 0.2, i * 1.3));
[[-13, 11], [13, 6], [6, -11], [-7, -13], [0, -9], [16, 5.5], [-17, 1]].forEach(([x, z], i) => put(model.rock(), x, z, 0.7 + (i % 3) * 0.25, i * 2));
const boat = put(model.boat(), 15, 17, 1.3, 0.7, -0.7);
put(model.lighthouse(), 0, 0);
const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.05, 10), new THREE.MeshBasicMaterial({ color: 0xffe6a0 })); glass.position.y = 5.6; scene.add(glass);
const lampLight = new THREE.PointLight(0xffc060, 0, 26, 1.3); lampLight.position.set(0, 6.5, 0); scene.add(lampLight);
const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const sweep = new THREE.Group(); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 0.3, 26, 12, 1, true).rotateZ(-Math.PI / 2).translate(13, 0, 0), glow(0xffd98a, 0.13)); m.rotation.set(0, s > 0 ? 0 : Math.PI, -0.13); sweep.add(m); } sweep.position.y = 5.6; scene.add(sweep);

// ---------- people, creatures, labels ----------
const hero = new THREE.Group(), heroBody = model.mesh(model.keeper()); hero.add(heroBody);
const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a })); lantern.position.set(0.58, 0.87, 0.55); hero.add(lantern);
const heroLight = new THREE.PointLight(0xffb450, 0, 10, 1.4); heroLight.position.set(0, 2.2, 0); hero.add(heroLight); hero.scale.setScalar(1.15); scene.add(hero);
const foeGeo = Object.fromEntries(Object.entries(model.FOE_PARTS).map(([k, p]) => [k, model.bake(p)]));
const foeMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24424c }), hurtMat = new THREE.MeshBasicMaterial({ color: 0xfff3d0 });
const foeMesh = new Map(), dropMesh = new Map();
const dropGeo = new THREE.OctahedronGeometry(0.24), dropMat = new THREE.MeshLambertMaterial({ color: 0xffb02e, emissive: 0xc06a00, flatShading: true });
const barMat = [new THREE.SpriteMaterial({ color: 0x0b2230 }), new THREE.SpriteMaterial({ color: 0xff7d63 })];

const label = () => {
  const c = document.createElement('canvas'); c.width = 320; c.height = 150; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(3.2, 1.5, 1); s.renderOrder = 5; s.key = '';
  s.draw = (title, sub, color) => {
    const key = title + sub + color; if (s.key === key) return; s.key = key; const g = c.getContext('2d'); g.clearRect(0, 0, 320, 150); g.textAlign = 'center'; g.direction = 'rtl'; g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#0b2230';
    for (const [t, y, f, col] of [[title, 52, 40, '#fff6e6'], [sub, 118, 56, color]]) { g.font = `800 ${f}px Rubik, Heebo, "Arial Hebrew", system-ui, sans-serif`; g.strokeText(t, 160, y); g.fillStyle = col; g.fillText(t, 160, y); } tex.needsUpdate = true;
  }; return s;
};
let sites = [];
const makeSites = () => {
  for (const s of sites) scene.remove(s.group, s.beam);
  sites = sim.sites.map((site) => {
    const group = new THREE.Group(); group.position.set(site.x, 0, site.z);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0.28, depthWrite: false })); pad.position.y = 0.07;
    const edge = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1cf })); edge.position.y = 0.08;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb02e })); fill.position.y = 0.09;
    const text = label(); text.position.y = 2; group.add(pad, edge, fill, text); scene.add(group);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), glow(0xa8fff2, 0.9)); beam.visible = false; scene.add(beam);
    return { site, group, pad, edge, fill, text, beam, level: 0, body: null, pop: 0 };
  });
};

// ---------- effects ----------
const rings = [], bits = [], links = [], bitGeo = new THREE.TetrahedronGeometry(0.17);
const ring = (x, z, r, color, life = 0.5) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), glow(color, 0.9)); m.position.set(x, 0.25, z); scene.add(m); rings.push({ m, r, t: 0, life }); };
const burst = (x, z, color, n) => { const mat = new THREE.MeshBasicMaterial({ color }); for (let i = 0; i < n && bits.length < 220; i++) { const m = new THREE.Mesh(bitGeo, mat), a = Math.random() * 6.28, v = 1 + Math.random() * 3; m.position.set(x, 0.7, z); scene.add(m); bits.push({ m, x: Math.cos(a) * v, y: 2 + Math.random() * 4, z: Math.sin(a) * v, t: 0 }); } };
const zapLine = (x, z) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(hero.position.x, 1.2, hero.position.z), new THREE.Vector3(x, 0.8, z)]), m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true })); scene.add(m); links.push({ m, t: 0 }); };
const animateFx = (dt) => {
  for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt / r.life; r.m.scale.setScalar(Math.max(0.01, r.r * (1 - (1 - r.t) ** 3))); r.m.material.opacity = Math.max(0, 1 - r.t); if (r.t >= 1) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rings.splice(i, 1); } }
  for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; b.y -= 13 * dt; b.m.position.x += b.x * dt; b.m.position.y += b.y * dt; b.m.position.z += b.z * dt; b.m.rotation.x += 9 * dt; b.m.scale.setScalar(Math.max(0.01, 1 - b.t * 1.6)); if (b.t > 0.6) { scene.remove(b.m); bits.splice(i, 1); } }
  for (let i = links.length; i--;) { const l = links[i]; l.t += dt * 8; l.m.material.opacity = 1 - l.t; if (l.t >= 1) { scene.remove(l.m); l.m.geometry.dispose(); l.m.material.dispose(); links.splice(i, 1); } }
};

// ---------- game state ----------
let sim, bot, dark = 0, shake = 0, spin = 0, spinUp = 0, clock = 0, bannerTimer;
const COLORS = { wisp: 0x9fd8dc, skitter: 0xf0a6d8, hulk: 0x4c7f86, undertow: 0x6c93d6 };
const banner = (text) => { $('banner').textContent = text; $('banner').classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => $('banner').classList.remove('on'), 2300); };
const show = (s) => { document.body.dataset.screen = s; };
const reset = () => { sim = new Sim(); bot = params.has('bot') ? new Bot(sim) : null; for (const map of [foeMesh, dropMesh]) { for (const m of map.values()) scene.remove(m); map.clear(); } makeSites(); };
const begin = () => { audio.start(); reset(); show('play'); banner('בונים לפני החושך'); };
const finish = (won) => {
  const record = sim.score > save.best; if (record) { save.best = sim.score; store(); }
  $('rtitle').textContent = won ? 'הגיע הבוקר' : 'האור כבה'; $('endless').style.display = won ? '' : 'none';
  $('rsub').textContent = `${won ? `החזקתם ${LAST_WAVE} לילות.` : `הגעתם ללילה ${sim.wave}.`} ${sim.score.toLocaleString('he')} נקודות${record ? ', שיא חדש!' : `. השיא: ${save.best.toLocaleString('he')}`}`;
  setTimeout(() => show('result'), 900);
};
const handle = (e) => {
  audio.play(e.type);
  if (e.type === 'die') { burst(e.x, e.z, COLORS[e.kind], e.kind === 'undertow' ? 50 : e.kind === 'hulk' ? 16 : 7); if (e.kind === 'undertow') shake = 0.7; }
  else if (e.type === 'zap') zapLine(e.x, e.z);
  else if (e.type === 'bell') ring(e.x, e.z, e.r, 0xffc247);
  else if (e.type === 'horn') { ring(e.x, e.z, e.r, 0xff9a80, 0.8); ring(e.x, e.z, e.r * 0.6, 0xff9a80, 0.6); }
  else if (e.type === 'build') { ring(e.site.x, e.site.z, 3, 0xffe08a); burst(e.site.x, e.site.z, 0xffb02e, 14); }
  else if (e.type === 'harm') { shake = 0.45; burst(e.x, e.z, 0xff7d63, 9); }
  else if (e.type === 'flash') { spinUp = 1; ring(0, 0, 24, 0xffe08a, 1.1); if (!calm) { $('flashfx').animate([{ opacity: 0.65 }, { opacity: 0 }], 600); shake = 0.3; } }
  else if (e.type === 'night') banner(e.wave % 5 === 0 ? 'הגאות מתעוררת' : `לילה ${e.wave}`);
  else if (e.type === 'dawn') banner(PATHS.some((p) => p.from === sim.wave + 1) ? 'נפתח שביל חדש מהים' : 'עלה הבוקר');
  else if (e.type === 'out') banner('השומר התעלף, עוד רגע חוזר');
  else if (e.type === 'won' || e.type === 'lost') finish(e.type === 'won');
};

// ---------- input ----------
const keys = new Set(), drag = { on: false, x: 0, z: 0 };
const MOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const playing = () => document.body.dataset.screen === 'play';
const pause = (on) => { if (on && playing()) show('paused'); else if (!on && document.body.dataset.screen === 'paused') { audio.start(); show('play'); } keys.clear(); };
addEventListener('keydown', (e) => {
  if (e.repeat) { if (MOVE[e.code]) e.preventDefault(); return; }
  if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); }
  else if (e.code === 'KeyP' || e.code === 'Escape') pause(playing());
  else if (e.code === 'KeyM') $('mute').click();
  else if (playing() && e.code === 'Space') { e.preventDefault(); sim.useFlash(); }
  else if (playing() && e.code === 'Enter') { e.preventDefault(); sim.nightNow(); }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => pause(true)); document.addEventListener('visibilitychange', () => document.hidden && pause(true));
const view = $('view'), stick = $('stick');
view.addEventListener('pointerdown', (e) => { if (!playing()) return; view.setPointerCapture(e.pointerId); Object.assign(drag, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, z: 0 }); stick.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; });
view.addEventListener('pointermove', (e) => { if (!drag.on || e.pointerId !== drag.id) return; const x = e.clientX - drag.ox, y = e.clientY - drag.oy, k = 1 / Math.max(48, Math.hypot(x, y)); drag.x = x * k; drag.z = y * k; stick.firstElementChild.style.transform = `translate(${drag.x * 40}px,${drag.z * 40}px)`; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, (e) => { if (e.pointerId !== drag.id) return; Object.assign(drag, { on: false, x: 0, z: 0 }); stick.style.display = 'none'; stick.firstElementChild.style.transform = ''; });
const input = () => { if (bot) return bot.input(); let x = drag.x, z = drag.z; for (const k of keys) { x += MOVE[k][0]; z += MOVE[k][1]; } return { x, z }; };
const click = (id, fn) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); fn(); });
click('play', begin); click('again', begin); click('restart', begin); click('resume', () => pause(false)); click('pause', () => pause(true)); click('night', () => sim.nightNow()); click('flash', () => sim.useFlash());
click('endless', () => { sim.goEndless(); show('play'); }); click('mute', () => { save.muted = !save.muted; store(); audio.setMuted(save.muted); $('mute').classList.toggle('off', save.muted); });
audio.setMuted(save.muted); $('mute').classList.toggle('off', save.muted); if (save.best) $('best').textContent = `השיא שלך: ${save.best.toLocaleString('he')}`;

// ---------- drawing ----------
const DAY = { sky: new THREE.Color(0x9bd7d5), sun: new THREE.Color(0xfff0cf), sea: new THREE.Color(0x3aa6ad) }, NIGHT = { sky: new THREE.Color(0x14304a), sun: new THREE.Color(0x86a8e8), sea: new THREE.Color(0x1f5a78) };
const sync = (map, list, make, update) => { const live = new Set(); for (const o of list) { live.add(o.id); let m = map.get(o.id); if (!m) { m = make(o); map.set(o.id, m); scene.add(m); } update(m, o); } for (const [id, m] of map) if (!live.has(id)) { scene.remove(m); map.delete(id); } };
const set = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 56 : 42; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

const draw = (dt) => {
  clock += dt; const h = sim.hero, night = sim.phase === 'day' ? 0 : sim.phase === 'won' ? 0 : 1; dark += (night - dark) * (1 - Math.exp(-1.6 * dt));
  scene.background = (scene.background || new THREE.Color()).copy(DAY.sky).lerp(NIGHT.sky, dark); scene.fog.color.copy(scene.background); sun.color.copy(DAY.sun).lerp(NIGHT.sun, dark); sun.intensity = lerp(2.5, 1.25, dark); hemi.intensity = lerp(1.5, 0.95, dark); sea.material.color.copy(DAY.sea).lerp(NIGHT.sea, dark);
  heroLight.intensity = dark * 22; lampLight.intensity = dark * (sim.phase === 'lost' ? 0 : 60); sweep.visible = dark > 0.05 && sim.phase !== 'lost'; spinUp = Math.max(0, spinUp - dt); spin += dt * (0.5 + spinUp * 9); sweep.rotation.y = spin; for (const m of sweep.children) m.material.opacity = dark * (0.11 + spinUp * 0.35);
  glass.material.color.set(sim.phase === 'lost' ? 0x33434c : 0xffe6a0);
  const p = sea.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.16 * Math.sin(x * 0.5 + clock * 1.1) + 0.14 * Math.sin(z * 0.7 - clock * 0.9 + x * 0.2)); } p.needsUpdate = true;
  foam.scale.setScalar(1 + 0.012 * Math.sin(clock * 1.2)); boat.position.y = -0.7 + 0.12 * Math.sin(clock * 1.3); boat.rotation.z = 0.06 * Math.sin(clock);
  const speed = Math.hypot(h.vx, h.vz); hero.position.set(h.x, speed > 0.5 ? Math.abs(Math.sin(clock * 13)) * 0.16 : 0, h.z); if (speed > 0.5) { const want = Math.atan2(h.vx, h.vz), d = Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)); hero.rotation.y += d * (1 - Math.exp(-14 * dt)); } heroBody.rotation.z = speed > 0.5 ? Math.sin(clock * 13) * 0.08 : 0; hero.rotation.z = h.out > 0 ? 1.45 : 0;
  const shownWave = Math.max(1, sim.phase === 'day' ? sim.wave + 1 : sim.wave); lanes.forEach((g, i) => { g.visible = PATHS[i].from <= shownWave; });
  sync(foeMesh, sim.foes, (f) => {
    const m = new THREE.Mesh(foeGeo[f.kind], foeMat); m.castShadow = true;
    if (f.kind === 'hulk' || f.kind === 'undertow') { const w = f.kind === 'hulk' ? 1.8 : 4, y = f.kind === 'hulk' ? 2.7 : 5.5; m.bars = barMat.map((mat, i) => { const s = new THREE.Sprite(mat); s.position.y = y; s.scale.set(w + (i ? 0 : 0.14), i ? 0.2 : 0.34, 1); s.renderOrder = 3 + i; m.add(s); return s; }); m.wide = w; } return m;
  }, (m, f) => { const b = clock * (f.kind === 'skitter' ? 16 : f.kind === 'wisp' ? 4 : 5) + f.id; m.position.set(f.x, (f.kind === 'wisp' ? 0.18 + 0.12 * Math.sin(b) : Math.abs(Math.sin(b)) * 0.1), f.z); m.rotation.set(0, Math.atan2(f.dx, f.dz), f.kind === 'wisp' ? 0 : Math.sin(b) * 0.07); m.material = f.hurt > 0.06 && f.max < 200 * sim.scale ? hurtMat : foeMat; if (m.bars) { m.bars[1].scale.x = Math.max(0.01, m.wide * f.hp / f.max); } });
  sync(dropMesh, sim.drops, () => { const m = new THREE.Mesh(dropGeo, dropMat); m.castShadow = true; return m; }, (m, d) => { m.position.set(d.x, 0.35 + 0.09 * Math.sin(clock * 4 + d.id) + Math.max(0, 0.3 - d.age) * 3, d.z); m.rotation.y = clock * 2 + d.id; });
  for (const v of sites) {
    const s = v.site, cost = sim.price(s); v.group.visible = sim.open(s) && document.body.dataset.screen !== 'title'; if (!v.group.visible) { v.beam.visible = false; continue; }
    if (v.level !== s.level) { v.level = s.level; if (v.body) v.group.remove(v.body); v.body = model.mesh(model.BUILD_PARTS[s.kind](s.level)); v.group.add(v.body); v.pop = 1; }
    if (v.body) { v.pop = Math.max(0, v.pop - dt * 2.5); const k = 1 + Math.sin(v.pop * Math.PI) * 0.3; v.body.scale.set(1.15 / Math.sqrt(k), 1.15 * k, 1.15 / Math.sqrt(k)); if (s.kind === 'lens' && s.target) v.body.rotation.y = Math.atan2(s.target.x - s.x, s.target.z - s.z); }
    const near = Math.hypot(h.x - s.x, h.z - s.z) < 3.6, poor = sim.amber < cost - s.paid; v.pad.visible = v.edge.visible = !s.level || (cost > 0 && near); v.fill.visible = s.paid > 0; if (cost) v.fill.scale.setScalar(Math.max(0.01, Math.sqrt(s.paid / cost)));
    v.text.visible = cost > 0 && (!s.level || near); v.text.position.y = s.level ? 4.2 : 1.7; if (v.text.visible) v.text.draw(s.level ? `${KINDS[s.kind].name} ${s.level + 1}` : KINDS[s.kind].name, String(cost - s.paid), poor ? '#ffffff' : '#ffc247');
    v.beam.visible = !!s.target && s.target.hp > 0; if (v.beam.visible) { const y = 2.3 + s.level * 0.28; v.beam.position.set(s.x, y, s.z); v.beam.lookAt(s.target.x, 0.8 * (FOES[s.target.kind].r + 0.4), s.target.z); const w = (0.6 + s.level * 0.4) * (0.85 + 0.25 * Math.sin(clock * 40)); v.beam.scale.set(w, w, Math.hypot(s.target.x - s.x, y - 0.8, s.target.z - s.z)); }
  }
  shake = Math.max(0, shake - dt); const q = calm ? 0 : shake * 0.5, tall = camera.aspect < 1, title = document.body.dataset.screen === 'title', fx = title ? 0 : h.x * 0.75, fz = title ? 0 : h.z * 0.8;
  const cx = fx + (Math.random() - 0.5) * q, cz = fz + (Math.random() - 0.5) * q; camera.position.lerp(new THREE.Vector3(cx, tall ? 29 : 24, cz + (tall ? 20 : 19)), title ? 1 : 1 - Math.exp(-5 * dt)); camera.lookAt(camera.position.x, 0.5, camera.position.z - (tall ? 19 : 18.5));
  animateFx(dt);
  set('amber', String(sim.amber)); set('hp', String(sim.hp)); const day = sim.phase === 'day'; set('wave', day ? `לילה ${sim.wave + 1} בעוד ${Math.ceil(Math.max(0, sim.rest))}` : `לילה ${sim.wave}${sim.endless ? '' : ` מתוך ${LAST_WAVE}`}`); $('fill').style.width = `${day ? 0 : 100 * (1 - (sim.queue.length + sim.foes.length) / Math.max(1, sim.total || 1))}%`;
  $('night').style.display = day ? '' : 'none'; $('flash').classList.toggle('wait', sim.flash > 0); $('flash').style.setProperty('--p', `${100 * (1 - sim.flash / FLASH_COOLDOWN)}%`);
  const built = sim.sites.some((s) => s.level); set('hint', sim.wave > 2 ? '' : !built ? (sim.paying ? 'עומדים במקום והענבר נשפך פנימה' : 'גשו לעיגול של העדשה ועמדו בו כדי לבנות') : sim.phase === 'night' && sim.drops.length ? 'אספו את הענבר שהיצורים משאירים' : sim.phase === 'night' && sim.flash === 0 && sim.foes.length > 5 ? 'צפוף? ההבזק פוגע בכולם' : '');
  renderer.render(scene, camera);
};
let then = performance.now(), left = 0; const STEP = 1 / 60;
const advance = (dt) => { if (playing()) { left += dt; while (left >= STEP) { left -= STEP; sim.step(STEP, input()); for (const e of sim.events) handle(e); sim.events.length = 0; } } draw(playing() || document.body.dataset.screen === 'title' ? dt : 0.0001); };
reset();
if (params.has('test')) window.tidelight = { advance, begin, get sim() { return sim; }, sites: () => sites }; // stepped by hand from tests
else renderer.setAnimationLoop((now) => { const dt = clamp((now - then) / 1000, 0, 0.1); then = now; advance(dt); });
