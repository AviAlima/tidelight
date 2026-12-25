import * as THREE from 'three';
import { Sim, Bot, PATHS, KINDS, FOES, PERKS, EVENTS, DEBUT, HOME, LAST_WAVE, LIVES } from './sim.js';
import * as model from './models.js';
import * as audio from './audio.js';
import { Post, environment, lit, halo, blob, setRich, U } from './gfx.js';
import { normal } from './look.js';
import { Fx } from './fx.js';
import { svg, image } from './icons.js';
import { VALLEY } from './pick.js';
import { W } from './words.js';
import { Intro, BEATS } from './intro.js';

const { World } = VALLEY ? {} : await import('./world.js'), { Valley } = VALLEY ? await import('./valley.js') : {}, realm = VALLEY ? await import('./kingdom.js') : null;      // only the chosen world is built
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const params = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY = 'tidelight-v1'; let save = { best: 0, helped: 0, helpedFalls: 0, extra: 0, extraFalls: 0, muted: false };      // best: without a single strike; helped: with strikes; extra: also took the three more
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
const marks0 = { best: 0, helped: 0, helpedFalls: 0, extra: 0, extraFalls: 0 }, book = VALLEY ? (save.kingdom = { ...marks0, ...save.kingdom }) : save;      // each world keeps its own records
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
let ratio = Math.min(devicePixelRatio || 1, 2);
const post = new Post(renderer), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 1, VALLEY ? 280 : 160); scene.environment = environment(renderer);
scene.fog = new THREE.Fog(0x000000, 42, 95);
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-14, 21, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 24, bottom: -20, near: 1, far: 60 }); scene.add(sun);
const world = new (VALLEY ? Valley : World)(scene, new Sim(1).sites), tower = new THREE.Group(); tower.visible = !VALLEY; scene.add(tower);      // the lighthouse and its lights
if (!VALLEY) tower.add(model.mesh(model.lighthouse()));
const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })); glass.position.y = 6.12; tower.add(glass);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff })); bulb.position.y = 6.12; tower.add(bulb);
const lampGlow = halo(0xffb64a, 9), lampLight = new THREE.PointLight(0xffb050, 0, 26, 1.2); lampGlow.position.y = 6.12; lampLight.position.set(0, 7.5, 2.5); tower.add(lampGlow, lampLight);
const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const beamMat = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, t: U.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n,e;varying float a;void main(){a=position.x/30.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,e;varying float a;uniform float k,t;void main(){float s=pow(abs(dot(normalize(n),normalize(e))),2.2);float dust=.8+.2*sin(a*46.-t*1.6+n.y*5.)*sin(a*19.+t*.9);gl_FragColor=vec4(mix(vec3(1.,.86,.55),vec3(1.,.72,.36),a)*s*pow(max(0.,1.-a),1.5)*k*dust,1.);}' });
const sweep = new THREE.Group(); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 0.35, 30, 32, 1, true).rotateZ(-Math.PI / 2).translate(15, 0, 0), beamMat); m.rotation.set(0, s, -0.2, 'YXZ'); sweep.add(m); } sweep.position.y = 6.12; tower.add(sweep);

// ---------- people, creatures, labels ----------
const hero = new THREE.Group(), heroBody = model.mesh(model.keeperBody(), model.cloth), legs = [-1, 1].map((k) => { const m = model.mesh(model.keeperLeg()); m.position.set(k * 0.18, 0.4, 0); hero.add(m); return m; });
const lantern = model.mesh(model.lanternModel()), lanternGlow = halo(0xffb64a, 2.6); const arms = [-1, 1].map((k) => { const m = model.mesh(model.keeperArm(k), model.cloth); m.position.set(k * model.SHOULDER[0], model.SHOULDER[1], model.SHOULDER[2]); heroBody.add(m); return m; }), scarf = model.mesh(model.scarfTail(), model.cloth), tool = model.mesh(model.hammer()); scarf.position.set(0.05, 1.2, -0.2); heroBody.add(scarf); tool.position.set(0.19, -0.2, 0.4); tool.rotation.x = 0.7; tool.visible = false; arms[1].add(tool);
lantern.position.set(0.23, -0.26, 0.47); lanternGlow.position.y = -0.2; lantern.add(lanternGlow); lantern.castShadow = false; arms[1].add(lantern); hero.add(heroBody);
const heroLight = new THREE.PointLight(0xffa640, 0, 11, 1.3); heroLight.position.set(0.9, 1.6, 1.6); hero.add(heroLight); hero.scale.setScalar(1.34); const heroShade = blob(); heroShade.scale.setScalar(2.1); scene.add(heroShade); const bow = model.mesh(model.bowModel()); bow.position.set(-0.17, -0.17, 0.39); arms[0].add(bow); scene.add(hero);
const knight = VALLEY ? new realm.Knight() : null, crowd = VALLEY ? new realm.Crowd(scene) : null; if (knight) { hero.clear(); hero.add(knight.group, heroLight); hero.scale.setScalar(1.16); heroShade.scale.set(2.6, 1, 3.6); }
const foeGeo = Object.fromEntries(Object.entries(model.FOE_PARTS).map(([k, p]) => [k, model.bake(p, 0.7)]));
const foeMat = lit({ roughness: 0.38 }, 'mist'), hurtMat = lit({ roughness: 0.38, emissive: new THREE.Color(0.55, 0.36, 0.16) }, 'mist');
const foeMesh = new Map(), dropMesh = new Map(), strikeMesh = new Map(); let mist = 0, gloom = 0, bolts = [];
const strikeGeo = [new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2)], strikeMat = [[0.3, 0xbfe0ff], [1, 0xffffff], [0.42, 0xff5a3c], [1, 0xff7a52]].map(([opacity, color]) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })), boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 5, 7) }), dousedMat = lit({ color: 0x55607c });
const dropGeo = VALLEY ? realm.coin() : model.gem(), dropMat = lit({ roughness: 0.18, metalness: 0.05 }, 'gem');
const arrowGeo = VALLEY ? realm.dart() : model.arrowModel(), spearGeo = VALLEY && realm.spear(), rockGeo = VALLEY && realm.boulder(), arrowMat = lit({ roughness: 0.3 }, 'gem'), shotMesh = new Map();
const barMat = [new THREE.SpriteMaterial({ color: 0x0b2230 }), new THREE.SpriteMaterial({ color: 0xff7d63 })];

const plotGeo = model.bake((VALLEY ? realm : model).plot()); let gold = 0, work = 0, stride = 0;
const pics = Object.fromEntries(['gem', ...Object.keys(KINDS)].map((k) => [k, image(k)]));
const labels = new Set(), label = () => {
  const c = document.createElement('canvas'); c.width = 384; c.height = 192; $('labels').append(c);      // a page element, so the words stay sharp whatever resolution the scene is drawn at
  const s = new THREE.Object3D(); s.key = ''; s.el = c; labels.add(s);
  s.draw = (title, cost, ready, kind) => {
    const key = title + cost + ready + kind + (pics[kind].complete && pics.gem.complete); if (s.key === key) return; s.key = key; const g = c.getContext('2d'), F = 'Rubik, Heebo, "Arial Hebrew", system-ui, sans-serif'; g.clearRect(0, 0, 384, 192); g.textAlign = 'center'; g.direction = 'rtl'; g.lineJoin = 'round';
    g.font = `800 40px ${F}`; g.lineWidth = 11; g.strokeStyle = '#0a2433'; g.strokeText(title, 192, 46); g.fillStyle = '#fff'; g.fillText(title, 192, 46);
    g.font = `900 52px ${F}`; const w = g.measureText(cost).width + 178, x = 192 - w / 2; g.fillStyle = '#061822'; g.beginPath(); g.roundRect(x, 72, w, 98, 49); g.fill(); g.fillStyle = ready ? '#a85a08' : '#1d3d50'; g.beginPath(); g.roundRect(x + 6, 76, w - 12, 86, 43); g.fill(); g.fillStyle = ready ? '#ffc23d' : '#35586c'; g.beginPath(); g.roundRect(x + 6, 76, w - 12, 78, 39); g.fill();
    g.fillStyle = '#0b2635'; g.beginPath(); g.arc(x + w - 46, 115, 38, 0, 7); g.fill(); if (pics[kind].complete) g.drawImage(pics[kind], x + w - 74, 87, 56, 56); g.fillStyle = ready ? '#3a2002' : '#dcebf2'; g.fillText(cost, 192 - 20, 134); if (pics.gem.complete) g.drawImage(pics.gem, x + 20, 96, 38, 38);
  }; return s;
};
document.fonts?.load('800 42px Rubik', 'אב').then(() => { for (const l of labels) l.key = ''; }).catch(() => {});
let sites = [];
const makeSites = () => {
  crowd?.clear(); for (const s of sites) { scene.remove(s.group, s.beam); s.text.el.remove(); labels.delete(s.text); }
  sites = sim.sites.map((site) => {
    const group = new THREE.Group(); group.position.set(site.x, 0, site.z);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0.2, depthWrite: false })); pad.position.y = 0.07;
    const edge = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff1cf })); edge.position.y = 0.08;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb02e })); fill.position.y = 0.09;
    const text = label(); text.position.y = 2; const plot = new THREE.Mesh(plotGeo, model.solid); plot.castShadow = plot.receiveShadow = true; group.add(pad, edge, fill, text, plot); scene.add(group);
    const shade = blob(); shade.scale.setScalar(3.4); shade.position.y = 0.05; shade.visible = false; group.add(shade);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), glow(0xa8fff2, 0.9)); beam.visible = false; scene.add(beam);
    return { site, shade, group, plot, pad, edge, fill, text, beam, level: 0, body: null, age: 9 };
  });
};

// ---------- effects ----------
let voice = 6, spoke = 0; const told = () => { const n = performance.now(); voice = Math.min(6, voice + (n - spoke) / 90); spoke = n; if (voice < 1) return false; voice--; return true; };      // an army is hit all at once: a few numbers tell the story
const fx = new Fx(scene, camera, $('numbers')); let ghosts = [];

// ---------- game state ----------
const tmpV = new THREE.Vector3(); let freeze = 0, kick = 0, slowmo = 0, aim = 0, aimAt = 0, comboTime = 0, picked = 0, pickTime = 0; let sim, bot, dark = 0, shake = 0, spin = 0, spinUp = 0, clock = 0, bannerTimer;
const COLORS = { wisp: 0x9fd8dc, skitter: 0xf0a6d8, hulk: 0x4c7f86, diver: 0xe8a45c, brood: 0xe08ae0, snuffer: 0x8a80e0, undertow: 0x6c93d6, pike: 0x9a6ac8, rider: 0xd65aa8, shield: 0x8d9cc8, torch: 0xff8a3a, captain: 0xe06ab8, ram: 0xb08a5a, warlord: 0xff5a4a };
const banner = (text) => { $('banner').textContent = text; $('banner').classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => $('banner').classList.remove('on'), 2300); };
const show = (s) => { document.body.dataset.screen = s; };
const reset = () => { sim = new Sim(); bot = params.has('bot') ? new Bot(sim) : null; for (const g of ghosts) scene.remove(g.m); ghosts = []; for (const map of [foeMesh, dropMesh, shotMesh, strikeMesh]) { for (const m of map.values()) scene.remove(m); map.clear(); } makeSites(); };
const begin = () => { film = null; audio.start(); reset(); $('choose').classList.remove('on'); $('combo').classList.remove('on'); drawPerks(); dark = 0.25; camera.position.set(0, 27, 24); show('play'); banner(W.start); };
let film = null;                                   // the opening film, while it plays
const watch = () => {
  audio.start(); reset(); $('choose').classList.remove('on'); drawPerks(); dark = BEATS[0].dark ?? 0; gold = 0.8; show('intro'); $('beats').innerHTML = BEATS.map(() => '<i></i>').join('');
  film = new Intro((beat, i) => { const c = $('caption'); c.textContent = beat.text; c.getAnimations().forEach((a) => a.cancel()); c.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 450, easing: 'ease-out' }); $('finger').classList.toggle('on', !!beat.finger); [...$('beats').children].forEach((e, k) => { e.className = k < i ? 'has' : k === i ? 'now' : ''; e.style.setProperty('--d', `${beat.d}s`); }); if (i) $('cut').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); }, begin);
  sim = film.sim; makeSites();
};
const strikes = (n) => (n === 1 ? 'פסילה אחת' : `${n} פסילות`);
const records = () => [book.best && `שיא טהור: ${book.best.toLocaleString('he')}`, book.helped && `שיא עם ${strikes(book.helpedFalls)}: ${book.helped.toLocaleString('he')}`, book.extra && `שיא עם תוספת (${strikes(book.extraFalls)}): ${book.extra.toLocaleString('he')}`].filter(Boolean);
const finish = (won) => {
  const pure = !sim.falls, key = pure ? 'best' : sim.extended ? 'extra' : 'helped', record = sim.score > book[key]; if (record) { book[key] = sim.score; if (!pure) book[`${key}Falls`] = sim.falls; store(); }
  const more = !won && !sim.extended; $('more').style.display = more ? '' : 'none'; $('again').className = more ? 'flat' : 'big';
  $('rused').textContent = pure ? 'בלי אף פסילה' : `עם ${strikes(sim.falls)}${sim.extended ? ', כולל התוספת' : ''}. לא שיא טהור`; $('rused').classList.toggle('pure', pure); $('best').innerHTML = records().join('<br>');
  $('rtitle').textContent = won ? W.won : W.lost; $('endless').style.display = won ? '' : 'none';
  $('rstats').innerHTML = [['kills', sim.kills, W.kills], ['combo', sim.bestCombo, 'רצף שיא'], ['gem', sim.gathered, W.coins]].map(([, n, t]) => `<div><b>${n}</b><small>${t}</small></div>`).join(''); $('rsub').textContent = `${won ? W.held(LAST_WAVE) : W.reached(sim.wave)} ${sim.score.toLocaleString('he')} נקודות${record ? (pure ? ', שיא טהור חדש!' : sim.extended ? ', שיא חדש עם תוספת!' : ', שיא חדש עם פסילות!') : '.'}`;
  setTimeout(() => show('result'), 900);
};
const height = { wisp: 1.7, skitter: 1.5, hulk: 2.9, diver: 1.6, brood: 2.4, snuffer: 2.9, undertow: 5, pike: 1.9, rider: 2.7, shield: 2.6, torch: 2.3, captain: 3.2, ram: 2.8, warlord: 5 };
const handle = (e) => {
  if (e.type === 'pick') { picked = clock - pickTime < 0.5 ? picked + 1 : 0; pickTime = clock; audio.play('pick', picked); fx.burst(e.x, 0.8, e.z, 0xffb02e, 4, 2.5, 0.28); bump('amber'); return; }
  audio.play(VALLEY && e.type === 'flash' ? 'volley' : VALLEY && e.type === 'bolt' ? 'crash' : e.type, e.type === 'die' ? sim.combo : 0);
  if (e.type === 'die') {
    const big = FOES[e.kind].size === 'big', mid = FOES[e.kind].size === 'mid', m = foeMesh.get(e.id); if (crowd) { const f = sim.foes.find((q) => q.id === e.id); if (f) crowd.drop(f, (x, z) => world.height(x, z)); } if (m) { foeMesh.delete(e.id); m.shade.visible = false; if (m.bars) for (const b of m.bars) b.visible = false; m.material = hurtMat; ghosts.push({ m, t: 0, spin: Math.random() * 6 - 3 }); }
    fx.burst(e.x, 0.9, e.z, COLORS[e.kind], big ? 90 : mid ? 34 : 13, big ? 11 : mid ? 7 : 4.5, big ? 0.7 : 0.42); fx.smoke(e.x, e.z, COLORS[e.kind], big ? 26 : mid ? 11 : 5, big ? 3 : 1, big ? 3 : 1.5, 0.5); fx.ring(e.x, e.z, big ? 11 : mid ? 4 : 1.7, COLORS[e.kind], big ? 1 : 0.4);
    if (mid) { shake = Math.max(shake, 0.3); freeze = 0.05; } if (big) { shake = 1; freeze = 0.12; slowmo = 0.9; kick = 1; }
    if (sim.combo > 2) { comboTime = 2.4; const c = $('combo'); c.firstElementChild.textContent = `×${sim.combo}`; c.classList.add('on'); c.firstElementChild.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 200, easing: 'ease-out' }); }
  } else if (e.type === 'shot') { aim = 0.4; aimAt = Math.atan2(e.x - sim.hero.x, e.z - sim.hero.z); if (!knight) hero.rotation.y = aimAt; fx.burst(hero.position.x + Math.sin(aimAt) * 0.9, knight ? 2.6 : 1.4, hero.position.z + Math.cos(aimAt) * 0.9, 0xffd27a, 5, 1.6, 0.4); }
  else if (e.type === 'strike') { fx.burst(e.x, 1, e.z, e.crit ? 0xff7a3c : 0xffc24a, e.crit ? 20 : 9, e.crit ? 6 : 3.6, e.crit ? 0.5 : 0.36, 2.6, e.dx * 2.5, e.dz * 2.5); fx.ring(e.x, e.z, e.crit ? 2 : 1, 0xffc24a, 0.24, 0.8); if (e.crit) shake = Math.max(shake, 0.12); }
  else if (e.type === 'blast') { fx.ring(e.x, e.z, e.r, 0xff7a2c, 0.35); fx.burst(e.x, 0.6, e.z, 0xff7a2c, 12, 5, 0.45); }
  else if (e.type === 'hurt' && (!VALLEY || told())) fx.number(e.x, height[e.kind], e.z, e.amount, e.big ? 'heavy' : '');
  else if (e.type === 'bell') { fx.ring(e.x, e.z, e.r, 0xffc247, 0.55); const v = sites.find((q) => q.site.x === e.x && q.site.z === e.z); if (v) v.ring = 1; }
  else if (e.type === 'horn') { fx.ring(e.x, e.z, e.r, 0xff8a68, 0.8); fx.ring(e.x, e.z, e.r * 0.6, 0xff8a68, 0.6); fx.smoke(e.x, e.z, 0xe8f6f4, 12, 2.6, 2, 0.35); }
  else if (e.type === 'pay') { if (Math.random() < 0.6) fx.sparks.add({ x: hero.position.x, y: 1.4, z: hero.position.z, vx: (e.x - hero.position.x) * 3.4, vz: (e.z - hero.position.z) * 3.4, vy: 2.6, g: 12, drag: 0, c: [3, 1.6, 0.3], s: 0.5, life: 0.34 }); }
  else if (e.type === 'build') { const v = sites.find((q) => q.site === e.site); v.age = 0; }
  else if (e.type === 'loose') { const v = sites.find((q) => q.site === e.site); if (v) { v.ring = 1; fx.burst(e.site.x + Math.sin(e.site.aim) * 1.1, KINDS[e.site.kind].high ?? 2.6, e.site.z + Math.cos(e.site.aim) * 1.1, 0xffd27a, 4, 1.6, 0.32); } }
  else if (e.type === 'crash') { fx.ring(e.x, e.z, e.r * 1.3, 0xffd9a0, 0.4); fx.smoke(e.x, e.z, 0xc9ab7a, 12, 1.6, 1.5, 0.65); fx.burst(e.x, 0.5, e.z, 0xd6c9ae, 16, 6, 0.4, 1); shake = Math.max(shake, 0.22); }
  else if (e.type === 'clang') fx.burst(e.x, 1.4, e.z, 0xdfe8ff, 5, 4, 0.26, 2);
  else if (e.type === 'ram') { fx.smoke(e.x, e.z, 0xd9c08a, 5, 1.1, 1, 0.5); fx.burst(e.x, 0.7, e.z, 0xffe0a0, 6, 5, 0.3); }
  else if (e.type === 'call') { fx.ring(e.x, e.z, 5, 0xff5a4a, 0.7); fx.ring(e.x, e.z, 3, 0xffb04a, 0.5); shake = Math.max(shake, 0.2); }
  else if (e.type === 'skip') { fx.number(sim.hero.x, 2.6, sim.hero.z, `+${e.n}`, 'heavy'); fx.burst(sim.hero.x, 1.2, sim.hero.z, 0xffb02e, 26, 5, 0.4); audio.play('pick', 4); bump('amber'); }
  else if (e.type === 'refund') {
    const p = hero.position; for (let i = 0; i < Math.min(12, e.n); i++) fx.sparks.add({ x: e.x + Math.random() - 0.5, y: 0.6, z: e.z + Math.random() - 0.5, vx: (p.x - e.x) * 3, vz: (p.z - e.z) * 3, vy: 2.6 + Math.random(), g: 12, drag: 0, c: [3, 1.6, 0.3], s: 0.5, life: 0.36 });
    fx.number(p.x, 2.6, p.z, `+${e.n}`); audio.play('pick', 2); bump('amber');
  }
  else if (e.type === 'combo') { banner(W.combo(e.n)); kick = Math.max(kick, 0.5); fx.ring(sim.hero.x, sim.hero.z, 4, 0xffd45c, 0.6); }
  else if (e.type === 'perk') { banner(PERKS[e.key].name); fx.ring(sim.hero.x, sim.hero.z, 3.5, 0xffd45c, 0.7); fx.burst(sim.hero.x, 1.2, sim.hero.z, 0xffd45c, 40, 6, 0.45); if (e.key === 'mend') bump('hp'); drawPerks(); }
  else if (e.type === 'harm') { shake = 0.55; fx.burst(e.x, 1, e.z, 0xff5a3c, 26, 6, 0.5); $('hurt').animate([{ opacity: 1 }, { opacity: 0 }], 600); bump('hp'); }
  else if (e.type === 'flash' && VALLEY) { volley = 0.9; kick = 1; fx.ring(0, 0, 22, 0xffd98a, 1, 0.5); if (!calm) shake = 0.45; }      // the castle's archers darken the sky
  else if (e.type === 'flash') { spinUp = 1; kick = 1; fx.ring(0, 0, 25, 0xffd98a, 1.1, 0.5); fx.ring(0, 0, 15, 0xffffff, 0.8, 0.5); fx.burst(0, 5.5, 0, 0xffe08a, 60, 13, 0.6); if (!calm) { $('flashfx').animate([{ opacity: 0.55 }, { opacity: 0 }], 600); shake = 0.45; } }
  else if (e.type === 'night') { banner(e.wave % 5 === 0 ? W.bossComes : DEBUT[e.wave] ? `${W.newFoe}: ${DEBUT[e.wave][0]}` : sim.event ? EVENTS[sim.event].name : W.wave(e.wave)); }
  else if (e.type === 'dawn') { banner(PATHS.some((p) => p.from === sim.wave + 1) ? W.newRoad(sim.wave + 1) : W.passed(sim.wave)); kick = 0.6; comboTime = 0; $('combo').classList.remove('on'); setTimeout(offer, 1300); }
  else if (e.type === 'dive' || e.type === 'surface') { fx.smoke(e.x, e.z, 0xe8c98c, 7, 1, 1.2, 0.7); fx.burst(e.x, 0.3, e.z, 0xe8b468, 8, 4, 0.3, 1); }
  else if (e.type === 'douse') { fx.smoke(e.x, e.z, 0x2c2a48, 14, 1.2, 2, 0.7); fx.ring(e.x, e.z, 2.6, 0x8a80e0, 0.6); }
  else if (e.type === 'bolt' && VALLEY) { fx.ring(e.x, e.z, e.r * 1.4, 0xffd9a0, 0.45); fx.smoke(e.x, e.z, 0xb89a6c, 18, 1.8, 1.8, 0.7); fx.burst(e.x, 0.5, e.z, 0xd6c9ae, 24, 7, 0.45, 1); shake = Math.max(shake, calm ? 0 : 0.35); }
  else if (e.type === 'bolt') {
    const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(e.x + (i ? (Math.random() - 0.5) * 1.7 : 0), i * 2.2, e.z + (i ? (Math.random() - 0.5) * 1.7 : 0))), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 32, 0.13, 5), boltMat); scene.add(m); bolts.push({ m, t: 0.2 });
    fx.ring(e.x, e.z, e.r * 1.4, 0xbfe0ff, 0.45); fx.burst(e.x, 0.4, e.z, 0xbfe0ff, 26, 7, 0.45); fx.smoke(e.x, e.z, 0x44506a, 8, 1.2, 1.6); if (!calm) { shake = Math.max(shake, 0.35); $('flashfx').animate([{ opacity: 0.22 }, { opacity: 0 }], 260); }
  }
  else if (e.type === 'fall') {
    if (crowd) for (const f of sim.foes) fx.smoke(f.x, f.z, 0x9a6ac8, 3, 1.2, 1.4, 0.5);
    for (const m of foeMesh.values()) { fx.smoke(m.position.x, m.position.z, 0x9fd8dc, 6, 1.2, 1.6, 0.5); fx.burst(m.position.x, 0.9, m.position.z, 0x9fd8dc, 8, 4, 0.4); }
    shake = 1; slowmo = 0.7; comboTime = 0; $('combo').classList.remove('on'); fx.ring(0, 0, 20, 0xff5a3c, 1, 0.5); $('lives').animate([{ scale: 2 }, { scale: 1 }], { duration: 500, easing: 'ease-out' });
    banner(e.lives === LIVES ? `עוד ${LIVES} פסילות. ${W.again(sim.wave + 1)}` : e.lives === 1 ? 'פסילה! נשארה אחרונה' : `פסילה! נשארו ${e.lives}`);
  }
  else if (e.type === 'out') { banner(W.out); fx.smoke(sim.hero.x, sim.hero.z, 0xffffff, 10); }
  else if (e.type === 'won' || e.type === 'lost') finish(e.type === 'won');
};
const bump = (id) => $(id).parentElement.animate([{ scale: 1.16 }, { scale: 1 }], { duration: 170, easing: 'ease-out' });
const drawPerks = () => { $('perks').innerHTML = Object.entries(sim.perks).filter(([k, n]) => n && k !== 'mend').map(([k, n]) => `<i>${svg(k)}${n > 1 ? `<b>${n}</b>` : ''}</i>`).join(''); };
const offer = () => { if (!sim.choices || bot) return; $('cards').innerHTML = sim.choices.map((k, i) => `<button data-i="${i}" style="--d:${i * 90}ms"><span>${svg(k)}</span><strong>${PERKS[k].name}</strong><small>${PERKS[k].text}</small>${k === 'mend' ? '' : `<em>${Array.from({ length: PERKS[k].max }, (_, j) => `<u class="${j <= sim.perks[k] ? (j === sim.perks[k] ? 'new' : 'has') : ''}"></u>`).join('')}</em>`}</button>`).join(''); $('choose').classList.add('on'); };
$('cards').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !sim.choices) return; sim.choose(+b.dataset.i); $('choose').classList.remove('on'); });

// ---------- input ----------
const keys = new Set(), drag = { on: false, x: 0, z: 0 };
const MOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const playing = () => document.body.dataset.screen === 'play';
const pause = (on) => { if (params.has('test')) return; if (on && playing()) show('paused'); else if (!on && document.body.dataset.screen === 'paused') { audio.start(); show('play'); } keys.clear(); };
addEventListener('keydown', (e) => {
  if (e.repeat) { if (MOVE[e.code]) e.preventDefault(); return; }
  if (film) { if (e.code === 'Escape') begin(); else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); film.next(); } return; }
  if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); }
  else if (e.code === 'KeyP' || e.code === 'Escape') pause(playing());
  else if (e.code === 'KeyM') $('mute').click();
  else if (playing() && e.code === 'Space') { e.preventDefault(); sim.useFlash(); }
  else if (playing() && sim.choices && /^Digit[123]$/.test(e.code)) $('cards').children[e.code.at(-1) - 1]?.click();
  else if (playing() && e.code === 'Enter') { e.preventDefault(); sim.nightNow(); }
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => pause(true)); document.addEventListener('visibilitychange', () => document.hidden && pause(true));
const view = $('view'), stick = $('stick');
view.addEventListener('pointerdown', (e) => { if (!playing()) return; view.setPointerCapture(e.pointerId); Object.assign(drag, { on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, z: 0 }); stick.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; });
view.addEventListener('pointermove', (e) => { if (!drag.on || e.pointerId !== drag.id) return; const x = e.clientX - drag.ox, y = e.clientY - drag.oy, k = 1 / Math.max(48, Math.hypot(x, y)); drag.x = x * k; drag.z = y * k; stick.firstElementChild.style.transform = `translate(${drag.x * 40}px,${drag.z * 40}px)`; });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, (e) => { if (e.pointerId !== drag.id) return; Object.assign(drag, { on: false, x: 0, z: 0 }); stick.style.display = 'none'; stick.firstElementChild.style.transform = ''; });
const input = () => { if (film) return film.input(); if (bot) return bot.input(); let x = drag.x, z = drag.z; for (const k of keys) { x += MOVE[k][0]; z += MOVE[k][1]; } return { x, z }; };
const click = (id, fn) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); fn(); });
click('skip', begin); $('intro').addEventListener('click', (e) => { if (film && e.target.id !== 'skip') film.next(); }); click('again', begin); click('restart', begin); click('resume', () => pause(false)); click('pause', () => pause(true)); click('night', () => sim.nightNow()); click('flash', () => sim.useFlash());
for (const b of document.querySelectorAll('.worlds')) b.addEventListener('click', () => { const u = new URL(location.href); u.searchParams.delete('world'); location.href = u; });      // a fresh page: one visit plays one world
click('more', () => { sim.extend(); audio.start(); show('play'); }); click('endless', () => { sim.goEndless(); show('play'); }); click('mute', () => { save.muted = !save.muted; store(); audio.setMuted(save.muted); $('mute').classList.toggle('off', save.muted); });
audio.setMuted(save.muted); $('mute').classList.toggle('off', save.muted);
$('night').textContent = W.go; $('flash').ariaLabel = W.flashLabel; $('flash').querySelector('span').textContent = W.flash; $('boss').querySelector('b').textContent = W.boss; $('choose').querySelector('h2').textContent = W.choose; $('endless').textContent = W.endless; document.body.dataset.world = VALLEY ? 'kingdom' : 'tide';

// ---------- drawing ----------
const sync = (map, list, make, update) => { const live = new Set(); for (const o of list) { live.add(o.id); let m = map.get(o.id); if (!m) { m = make(o); map.set(o.id, m); scene.add(m); } update(m, o); } for (const [id, m] of map) if (!live.has(id)) { scene.remove(m); map.delete(id); } };
const set = (id, text, e = $(id)) => { if (e.textContent !== text) e.textContent = text; };
const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.size(innerWidth * ratio | 0, innerHeight * ratio | 0); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 50 : 38; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
// Two looks: smooth (a phone's default) draws less detail, max draws everything. Either way the picture stays sharp.
const LOOKS = { smooth: { name: 'חלק', lush: 0.3, shadow: 1024, samples: 2 }, max: { name: 'מקסימום', lush: 1, shadow: 2048, samples: 4 } };
const SHARP = Math.min(devicePixelRatio || 1, 2), LEAST = Math.min(SHARP, 1.6); let meter = null;
const look = () => {
  const k = LOOKS[save.look] ? save.look : normal, q = LOOKS[k]; ratio = SHARP; setRich(k === 'max'); world.thin(q.lush); post.samples(q.samples);
  renderer.shadowMap.autoUpdate = k === 'max'; renderer.shadowMap.needsUpdate = true; world.trim(k !== 'max'); renderer.shadowMap.type = k === 'max' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null;
  scene.traverse((o) => { for (const m of [o.material].flat()) if (m) m.needsUpdate = true; }); meter = { n: 0, ms: 0, was: 0, tries: 0 }; resize();
  for (const b of document.querySelectorAll('.look')) b.innerHTML = `גרפיקה: <b>${q.name}</b>`;
}; look();
for (const b of document.querySelectorAll('.look')) b.addEventListener('click', () => { save.look = (LOOKS[save.look] ? save.look : normal) === 'max' ? 'smooth' : 'max'; store(); look(); });
const pace = (ms) => {                             // a slow device gets slightly fewer pixels, but only while that really helps: a phone saving battery is held at 30 frames whatever we draw
  if (!playing() || clock < 3 || ms > 200 || !meter || meter.tries > 1) return; meter.ms += ms; if (++meter.n < 120) return; const mean = meter.ms / meter.n; meter.n = meter.ms = 0;
  if (meter.was) { if (mean > meter.was * 0.9) { ratio = meter.from; meter.tries = 9; resize(); } meter.was = 0; return; }
  if (mean > 22 && ratio > LEAST) { meter.was = mean; meter.from = ratio; meter.tries++; ratio = Math.max(LEAST, ratio * 0.89); resize(); }
};
const DAYLIGHT = new THREE.Color(0xffe6b8), SUNSET = new THREE.Color(0xff8440), MOONLIGHT = new THREE.Color(0x6f9bff), RIMS = [new THREE.Color(0.5, 0.42, 0.28), new THREE.Color(0.28, 0.5, 0.85)];

const project = new THREE.Vector3(), marks = PATHS.map(() => { const e = document.createElement('div'); e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2 22 20 12 15 2 20z"/></svg><b></b>'; $('marks').append(e); return e; });
const guide = () => {                              // points at creatures that are off the screen, and shows the boss's health
  const boss = sim.foes.filter((f) => FOES[f.kind].size === 'big'); $('boss').classList.toggle('on', boss.length > 0); if (boss.length) $('bosshp').style.width = `${100 * boss.reduce((a, f) => a + Math.max(0, f.hp), 0) / boss.reduce((a, f) => a + f.max, 0)}%`;
  PATHS.forEach((p, i) => {
    let lead = null, n = 0; for (const f of sim.foes) if (f.path === p) { project.set(f.x, 0.8, f.z).project(camera); if (Math.abs(project.x) < 0.96 && Math.abs(project.y) < 0.92) { lead = null; n = 0; break; } n++; if (!lead || f.s > lead.s) lead = { s: f.s, x: project.x, y: project.y }; }
    const e = marks[i]; e.classList.toggle('on', !!lead); if (!lead) return; const k = Math.min(0.88 / Math.max(0.01, Math.abs(lead.x)), 0.66 / Math.max(0.01, Math.abs(lead.y))); e.style.left = `${(lead.x * k + 1) * 50}%`; e.style.top = `${(1 - lead.y * k) * 50}%`; e.firstElementChild.style.rotate = `${Math.atan2(lead.x * innerWidth, lead.y * innerHeight)}rad`; set(null, String(n), e.lastElementChild);
  });
};
const BARS = { hulk: [1.8, 2.95], brood: [1.5, 2.45], snuffer: [1.2, 2.95] };
const FOGGY = new THREE.Color(0x7fa3b4); let volley = 0;
const weather = (dt) => {                          // what tonight's event does to the air, plus the falling bolts and their warning circles
  const h = sim.hero, near = (r) => (Math.random() - 0.5) * r;
  if (mist > 0.3 && Math.random() < dt * 14) fx.puffs.add({ x: h.x + near(24), y: 0.8, z: h.z + near(30), vx: 0.7, drag: 0, c: [0.62, 0.75, 0.82], s: 6, grow: 0.5, a: 0.2, life: 3.4 });
  if (sim.on('rain')) for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) fx.sparks.add({ x: h.x + near(24), y: 13, z: h.z + near(30), vy: -13, g: 0, drag: 0, c: [1.6, 0.9, 0.2], s: 0.34, life: 1 });
  if (sim.on('surge') && !VALLEY) for (const f of sim.foes) if (!f.under && Math.random() < dt * 7) fx.trail(f.x - f.dx * 0.7, 0.4, f.z - f.dz * 0.7, 0x6fd0ff, 0.9);
  for (const f of sim.foes) { if (f.under && Math.random() < dt * 16) fx.smoke(f.x, f.z, 0xe8c98c, 1, 0.3, 0.9, 0.8); if (f.hold && Math.random() < dt * 26) { const u = Math.random(), s = f.prey; fx.trail(lerp(s.x, f.x, u), lerp(1.8, 2.1, u), lerp(s.z, f.z, u), 0xa890ff, 0.8); } }
  if (volley > 0) { volley -= dt; for (let i = 0; i < 9; i++) { const f = sim.foes[Math.random() * sim.foes.length | 0], x = (f?.x ?? 0) + near(4), z = (f?.z ?? 0) + near(4); fx.sparks.add({ x: x * 0.8, y: 9, z: z * 0.8, vx: x * 0.6, vz: z * 0.6, vy: -24, g: 0, drag: 0, c: [3, 1.7, 0.5], s: 0.6, life: 0.34 }); if (i % 4 === 0) fx.burst(x, 0.3, z, 0xffc24a, 3, 3, 0.3); } }
  if (VALLEY) for (const q of sim.strikes) if (q.t < 0.55) fx.puffs.add({ x: q.x, y: q.t * 26 + 0.5, z: q.z - q.t * 6, drag: 0, c: [0.42, 0.38, 0.33], s: 1.7, a: 0.95, life: 0.1 });
  bolts = bolts.filter((b) => { if ((b.t -= dt) > 0) return true; scene.remove(b.m); b.m.geometry.dispose(); return false; });
  sync(strikeMesh, sim.strikes, () => { const g = new THREE.Group(); for (let i = 0; i < 2; i++) g.add(new THREE.Mesh(strikeGeo[i], strikeMat[i])); return g; }, (m, q) => { m.position.set(q.x, 0.14, q.z); m.children[1].scale.setScalar(q.r); m.children[0].scale.setScalar(Math.max(0.01, q.r * (1 - q.t / 1.3))); const risk = Math.hypot(h.x - q.x, h.z - q.z) < q.r ? 2 : 0; m.children.forEach((c, i) => { c.material = strikeMat[i + risk]; }); });      // red while the keeper stands inside
};
const tallNow = () => camera.aspect < 1;
const ride = (dt, h) => {                          // the archer on horseback: the horse faces where it runs, the rider turns to shoot
  const speed = Math.hypot(h.vx, h.vz), low = world.height(h.x, h.z), wet = low < -0.3, e = 1 - Math.exp(-9 * dt), pay = sim.paying && speed < 0.6 && aim <= 0 ? Math.atan2(sim.paying.x - h.x, sim.paying.z - h.z) : null, want = speed > 0.5 ? Math.atan2(h.vx, h.vz) : pay;
  if (want !== null) hero.rotation.y += Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)) * e; hero.position.x = h.x; hero.position.z = h.z; hero.position.y += (low - hero.position.y) * (1 - Math.exp(-14 * dt)); aim = Math.max(0, aim - dt);
  knight.pose(dt, clock, { speed, aim, aimAt, heading: hero.rotation.y, down: h.out > 0 }); heroShade.position.set(h.x, low + 0.06, h.z); heroShade.rotation.y = hero.rotation.y; heroShade.visible = !wet;
  if (speed > 4 && Math.random() < dt * 20) { if (wet) fx.burst(h.x, 0, h.z, 0xdff6ff, 4, 3.4, 0.4, 1.2); else fx.smoke(h.x - Math.sin(hero.rotation.y) * 0.9, h.z - Math.cos(hero.rotation.y) * 0.9, 0xe0c794, 1, 0.5, 0.95, 0.4); }
};
const draw = (dt) => {
  clock += dt; const h = sim.hero, fight = sim.phase !== 'day' && sim.phase !== 'won', dusk = VALLEY ? (fight ? (sim.wave % 5 === 0 ? 0.42 : 0.1) : 0) : fight ? 1 : 0, night = film?.beat.dark ?? dusk; dark += (night - dark) * (1 - Math.exp(-(night > dark ? 1.4 : 0.85) * dt)); const late = sim.phase === 'day' ? clamp(1 - sim.rest / 5.5, 0, 1) : 0, sunk = VALLEY ? (film ? film.beat.gold ?? 0.5 : fight ? 0.75 : late * 0.6) : Math.max(late, Math.min(1, 3.6 * dark * (1 - dark))); gold += (sunk - gold) * (1 - Math.exp(-2.2 * dt)); U.uGold.value = gold;      // the sun sinks through the last seconds of the day
  const lost = sim.phase === 'lost'; world.update(clock, dark, gold, !!film); scene.fog.color.copy(VALLEY ? world.sky : world.sea.material.uniforms.sky.value); scene.background = scene.fog.color; mist += ((sim.on('fog') ? 1 : 0) - mist) * (1 - Math.exp(-1.2 * dt)); gloom += ((sim.on('storm') ? 1 : 0) - gloom) * (1 - Math.exp(-2 * dt)); scene.fog.near = lerp(42, 19, mist); scene.fog.far = lerp(95, 50, mist); if (mist > 0.02) scene.fog.color.lerp(FOGGY, mist * 0.8); weather(dt); sun.color.copy(DAYLIGHT).lerp(SUNSET, gold * (1 - dark)).lerp(MOONLIGHT, dark); { const low = gold * (1 - dark); sun.position.set(-14 - low * 8, 21 - low * 9, 11 - low * 3); } sun.intensity = lerp(3.5, 1.05, dark) * (1 - gloom * 0.4); scene.environmentIntensity = lerp(0.6, 0.2, dark); U.uDark.value = lost ? 0 : dark; U.uRim.value.copy(RIMS[0]).lerp(RIMS[1], dark);
  spinUp = Math.max(0, spinUp - dt); spin += dt * (0.45 + spinUp * 9); sweep.rotation.y = spin; U.uBeam.value.set(VALLEY ? 0 : Math.cos(spin), VALLEY ? 0 : -Math.sin(spin)); U.uFlash.value = spinUp * spinUp; sweep.visible = dark > 0.05 && !lost; beamMat.uniforms.k.value = dark * (0.34 + spinUp * 0.8);
  heroLight.intensity = dark * 7; lampLight.intensity = lost ? 0 : dark * 10;
  world.light(sites.filter((v) => v.site.level && !(v.site.off > 0) && KINDS[v.site.kind].act !== 'horn').map(({ site: s }) => [s.x, s.z, 3 + Math.min(s.level, 5) * 0.45, { lens: '#2f9fb8', kiln: '#ff8228', bell: '#b87a2c', bow: '#c8842f' }[s.kind] || '#c8842f']));
  if (Math.random() < dt * 9) fx.sparks.add({ x: world.fire[0] + (Math.random() - 0.5) * 0.4, y: 0.4, z: world.fire[1] + (Math.random() - 0.5) * 0.4, vy: 1.5 + Math.random(), g: 0, drag: 0.4, c: [2.4, 0.9, 0.2], s: 0.55, life: 0.8 }); lanternGlow.material.opacity = 0.15 + dark * 0.6; lampGlow.material.opacity = lost ? 0 : 0.18 + dark * 0.75; bulb.material.color.setRGB(1, 0.82, 0.45).multiplyScalar(lost ? 0.1 : 1.2 + dark * 4); glass.material.color.setRGB(1, 0.86, 0.6).multiplyScalar(lost ? 0.2 : 1);
  if (knight) ride(dt, h); else {
  const speed = Math.hypot(h.vx, h.vz); hero.position.set(h.x, (speed > 0.5 ? Math.abs(Math.sin(clock * 11)) * 0.12 : 0) + world.height(h.x, h.z), h.z); if (speed > 0.5) { const want = Math.atan2(h.vx, h.vz), d = Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)); hero.rotation.y += d * (1 - Math.exp(-14 * dt)) * (aim > 0 ? 0 : 1); } aim = Math.max(0, aim - dt); bow.position.z = 0.39 - Math.max(0, aim - 0.25) * 1.6; heroShade.position.set(h.x, world.height(h.x, h.z) + 0.06, h.z); if (speed > 4 && Math.random() < dt * 9) fx.smoke(h.x, h.z, 0xe8d3a8, 1, 0.3, 0.7, 0.35); heroBody.rotation.z = speed > 0.5 ? Math.sin(clock * 11) * 0.07 : 0; stride += (Math.min(1, speed / 6) - stride) * (1 - Math.exp(-12 * dt)); work += ((sim.paying && sim.amber > 0 && sim.phase !== 'lost' ? 1 : 0) - work) * (1 - Math.exp(-12 * dt)); heroBody.rotation.x = stride * 0.2 - Math.max(0, aim - 0.2) * 0.35 + work * 0.12; heroBody.position.y = 0;
  { const beat = Math.sin(clock * 11), hit = Math.abs(Math.sin(clock * 7.5)), was = heroBody.hit || 0; heroBody.hit = hit; const shoot = Math.min(1, aim * 5), breath = Math.sin(clock * 2.4); heroBody.scale.set(1 + (1 - stride) * breath * -0.008, 1 + stride * 0.04 * Math.cos(clock * 22) + (1 - stride) * breath * 0.018, 1);      // arms swing while running, the bow comes up to shoot, the hammer falls while building
    arms[0].rotation.set(lerp(beat * 0.75 * stride + breath * 0.05, -0.55, shoot), lerp(0, 0.35, shoot), 0); arms[1].rotation.set(lerp(-beat * 0.6 * stride - breath * 0.05, 0.35 - hit * 1.9, work), 0, 0); tool.visible = work > 0.3; lantern.visible = !tool.visible; scarf.rotation.set(-0.9 + stride * 0.95 + Math.sin(clock * 9) * 0.16 * (0.3 + stride), Math.sin(clock * 6.5) * 0.3 * (0.3 + stride), 0);
    if (work > 0.6 && was > 0.12 && hit <= 0.12) { const s = sim.paying; if (s) fx.burst(lerp(h.x, s.x, 0.55), 0.7, lerp(h.z, s.z, 0.55), 0xffd27a, 7, 3.4, 0.32); } if (sim.paying) { const want = Math.atan2(sim.paying.x - h.x, sim.paying.z - h.z); if (aim <= 0) hero.rotation.y += Math.atan2(Math.sin(want - hero.rotation.y), Math.cos(want - hero.rotation.y)) * (1 - Math.exp(-10 * dt)); } } lantern.rotation.set(Math.sin(clock * 5) * 0.12 * Math.min(1, speed), 0, Math.sin(clock * 3) * 0.1); legs.forEach((l, i) => { l.rotation.x = speed > 0.5 ? Math.sin(clock * 11 + i * Math.PI) * 0.85 : 0; }); hero.rotation.z = h.out > 0 ? 1.45 : 0; }
  const shownWave = Math.max(1, sim.phase === 'day' ? sim.wave + 1 : sim.wave); world.setOpen(PATHS.filter((p) => p.from <= shownWave).length);
  if (crowd) crowd.update(dt, clock, sim.foes, (x, z) => world.height(x, z), camera, !!film); else sync(foeMesh, sim.foes, (f) => {
    const m = new THREE.Mesh(foeGeo[f.kind], foeMat); m.castShadow = true; m.shade = blob(); m.shade.scale.setScalar(FOES[f.kind].r * 3.4); m.add(m.shade);
    if (BARS[f.kind]) { const [w, y] = BARS[f.kind]; m.bars = barMat.map((mat, i) => { const s = new THREE.Sprite(mat); s.position.y = y; s.scale.set(w + (i ? 0 : 0.14), i ? 0.2 : 0.34, 1); s.renderOrder = 3 + i; m.add(s); return s; }); m.wide = w; } return m;
  }, (m, f) => { const b = clock * (f.kind === 'skitter' ? 16 : f.kind === 'wisp' ? 4 : 5) + f.id; const lift = f.kind === 'wisp' ? 0.2 + 0.14 * Math.sin(b) : Math.abs(Math.sin(b)) * 0.1, low = world.height(f.x, f.z), rise = Math.min(1, f.s / 2.5); m.thrown = (m.thrown || 0) + (Math.min(1, f.push / 1.2) - (m.thrown || 0)) * (1 - Math.exp(-(f.push > 0 ? 16 : 7) * dt)); if (f.push > 0.15 && !f.under && Math.random() < dt * 22) fx.smoke(f.x, f.z, 0xe8d3a8, 1, 0.5, 0.9, 0.5); m.dip = (m.dip || 0) + ((f.under ? 1 : 0) - (m.dip || 0)) * (1 - Math.exp(-9 * dt)); m.position.set(f.x, low + lift + m.thrown * 0.35 - (1 - rise) * 1.6 - m.dip * 1.75, f.z); m.shade.position.y = 0.06 - lift - m.thrown * 0.35; const sq = 1 + (f.kind === 'wisp' ? 0.07 : 0.03) * Math.sin(b * 1.5); m.scale.set(1 / sq, sq, 1 / sq); m.rotation.set(-m.thrown * 0.5, Math.atan2(f.dx, f.dz), f.kind === 'wisp' ? 0 : Math.sin(b) * 0.07, 'YXZ'); m.material = f.hurt > 0.06 && f.max < 200 * sim.scale ? hurtMat : foeMat; if (m.bars) { for (const b of m.bars) b.visible = !film; m.bars[1].scale.x = Math.max(0.01, m.wide * f.hp / f.max); } });
  sync(dropMesh, sim.drops, () => { const m = new THREE.Mesh(dropGeo, dropMat); m.castShadow = true; return m; }, (m, d) => { m.position.set(d.x, (VALLEY ? world.float(d.x, d.z) : world.height(d.x, d.z)) + 0.45 + 0.09 * Math.sin(clock * 4 + d.id) , d.z); m.rotation.y = clock * 2 + d.id; const u = Math.min(1, d.age / 0.4); if (u < 1) { m.position.x = lerp(d.ox, d.x, u); m.position.z = lerp(d.oz, d.z, u); m.position.y += Math.sin(u * Math.PI) * 1.9; } });
  sync(shotMesh, sim.shots, (q) => { if (q.lob || q.pierce) { const m = new THREE.Mesh(q.lob ? rockGeo : spearGeo, model.solid); m.castShadow = true; return m; } const m = new THREE.Mesh(arrowGeo, arrowMat); m.add(halo(0xffa52e, 1.1, 0.7)); return m; }, (m, q) => { if (q.lob) { const u = q.age / q.lob; m.position.set(q.x, 2.4 * (1 - u) + 0.2 + Math.sin(u * Math.PI) * 5.2, q.z); m.rotation.set(clock * 7, 0, clock * 5); m.scale.setScalar(1.35); if (Math.random() < 0.5) fx.smoke(q.x, q.z, 0xcdbb98, 0); fx.trail(q.x, m.position.y, q.z, 0xc9ab7a, 0.4); return; } if (q.pierce) { m.position.set(q.x, Math.max(0.95, q.high - q.age * 5), q.z); m.rotation.y = Math.atan2(q.dx, q.dz); for (let i = 0; i < 3; i++) fx.trail(q.x - q.dx * i * 0.4, m.position.y, q.z - q.dz * i * 0.4, 0xffd98a, 0.6); return; } m.position.set(q.x, (knight && !q.high ? 1.25 + 1.4 * Math.max(0, 1 - q.age * 5) : 1.25) + Math.sin(Math.min(1, q.age * 4) * Math.PI) * 0.25 + (q.high ? (q.high - 0.6) * Math.max(0, 1 - q.age * 3) : 0), q.z); m.rotation.y = Math.atan2(q.dx || 0, q.dz || 1); m.rotation.z = clock * 14; m.scale.setScalar(q.crit ? 2.1 : 1.6); for (let i = 0; i < 2; i++) fx.trail(q.x - (q.dx || 0) * i * 0.2, m.position.y, q.z - (q.dz || 0) * i * 0.2, q.crit ? 0xff6a2c : 0xffa52e, q.crit ? 0.75 : 0.5); });
  ghosts = ghosts.filter((g) => { g.t += dt * 3.6; const k = g.t < 0.3 ? 1 + g.t : Math.max(0, 1.3 - (g.t - 0.3) * 1.9); g.m.scale.set(k * 1.05, k * (1 + g.t * 0.5), k * 1.05); g.m.position.y += dt * 1.6; g.m.rotation.y += g.spin * dt; if (k <= 0) scene.remove(g.m); return k > 0; });
  for (const v of sites) {
    const s = v.site, cost = sim.price(s); v.group.visible = sim.open(s) && (!film || s.level > 0 || (!!film.beat.plots && s === sim.sites[0])); if (!v.group.visible) { v.beam.visible = false; continue; }
    if (v.level !== s.level) { v.level = s.level; if (v.body) { v.group.remove(v.body); v.body.traverse((o) => o.geometry?.dispose()); } v.body = VALLEY ? realm.building(s.kind, s.level) : model.mesh(model.building(s.kind, s.level)); v.group.add(v.body); v.plot.visible = false; v.orbit = null; if (s.level > 4 && !VALLEY) { v.orbit = model.mesh(model.orbit(s.kind, Math.min(8, s.level - 2))); v.orbit.position.y = 1.5; v.body.add(v.orbit); } v.shade.visible = true; if (s.kind === 'bow') { const lv = Math.min(s.level, 3); v.head = model.mesh(model.bowHead(lv)); v.head.position.y = model.bowDeck(lv); v.head.rotation.y = s.aim ?? Math.atan2(s.x, s.z); v.bolt = model.mesh(model.bowBolt()); v.head.add(v.bolt); v.body.add(v.head); } }
    if (v.body) {                                              // a new building drops in, lands and wobbles
      const was = v.age; v.age += dt; const L = 0.26, fall = v.age < L ? 5.5 * (1 - (v.age / L) ** 2) : 0, w = v.age - L, sq = w > 0 && w < 0.6 ? 1 - 0.32 * Math.exp(-w * 7) * Math.cos(w * 22) : 1; v.body.position.y = fall; const big = [1.02, 1.14, 1.26][Math.min(s.level, 3) - 1] + 0.03 * clamp(s.level - 3, 0, 6); if (v.orbit) { v.orbit.rotation.y = clock * 0.9; v.orbit.position.y = 1.5 + 0.12 * Math.sin(clock * 2 + s.x); } v.body.scale.set(big / Math.sqrt(sq), big * sq, big / Math.sqrt(sq)); if (s.level > 3 && !(s.off > 0) && Math.random() < dt * Math.min(12, 2 + s.level)) fx.sparks.add({ x: s.x + (Math.random() - 0.5) * 1.8, y: 0.4, z: s.z + (Math.random() - 0.5) * 1.8, vy: 1.6, g: 0, drag: 0.3, c: [2.2, 1.4, 0.4], s: 0.3, life: 1.3 });      // past level 3 it grows a little and glitters
      if (was < L && v.age >= L) { shake = Math.max(shake, 0.4); kick = Math.max(kick, 0.35); fx.smoke(s.x, s.z, 0xf0dfb8, 16, 2.2, 1.6, 0.6); fx.ring(s.x, s.z, 3.4, 0xffe08a); fx.burst(s.x, 0.8, s.z, 0xffb02e, 34, 7, 0.42); audio.play('land'); }
      v.ring = Math.max(0, (v.ring || 0) - dt * 1.4); if (VALLEY) realm.work(v.body, s, v.ring, dt, clock); v.body.rotation.z = s.kind === 'bell' ? Math.sin(v.ring * 24) * v.ring * 0.13 : 0; if (s.kind === 'bow') { const o = v.head, load = clamp((0.75 - v.ring) / 0.4, 0, 1); if (s.aim !== undefined) o.rotation.y += Math.atan2(Math.sin(s.aim - o.rotation.y), Math.cos(s.aim - o.rotation.y)) * (1 - Math.exp(-18 * dt)); const kickback = Math.max(0, v.ring - 0.6) * 0.5; o.position.x = -Math.sin(o.rotation.y) * kickback; o.position.z = -Math.cos(o.rotation.y) * kickback; v.bolt.visible = load > 0; v.bolt.position.z = (1 - load) * -0.35; } if (s.kind === 'lens' && s.target) v.body.rotation.y = Math.atan2(s.target.x - s.x, s.target.z - s.z); if (s.kind === 'kiln' && Math.random() < dt * 4) fx.puffs.add({ x: s.x, y: 2.1, z: s.z - 0.2, vy: 1.1, vx: 0.3, drag: 0.4, c: [0.3, 0.33, 0.4], s: 0.6, grow: 2, a: 0.3, life: 1.6 });
      if (s.target && s.target.hp > 0 && Math.random() < dt * 30) fx.burst(s.target.x, 0.8, s.target.z, 0x9ff4ff, 2, 3, 0.35);
    }
    if (v.body) { const out = s.off > 0; v.body.traverse((o) => { if (o.isMesh) o.material = out ? dousedMat : o.userData.mat || model.solid; }); if (out && Math.random() < dt * 12) fx.puffs.add({ x: s.x, y: 1.6, z: s.z, vy: 1.2, drag: 0.5, c: [0.13, 0.12, 0.22], s: 1.1, grow: 1.6, a: 0.6, life: 1.1 }); }
    const near = Math.hypot(h.x - s.x, h.z - s.z) < 3.6, poor = sim.amber < cost - s.paid; v.pad.visible = v.edge.visible = near && cost > 0; v.fill.visible = s.paid > 0; if (cost) v.fill.scale.setScalar(Math.max(0.01, Math.sqrt(s.paid / cost)));
    v.text.visible = cost > 0 && (!s.level || (near && !film)); v.text.position.y = s.level ? 4.4 : film ? 2 : 1.5;  if (v.text.visible) v.text.draw(s.level ? `${KINDS[s.kind].name} · ${s.level + 1}` : KINDS[s.kind].name, String(cost - s.paid), !poor, s.kind);
    v.beam.visible = !!s.target && s.target.hp > 0 && !(s.off > 0); if (v.beam.visible) { const lv = Math.min(s.level, 5), y = 2.3 + Math.min(s.level, 3) * 0.28; v.beam.position.set(s.x, y, s.z); v.beam.lookAt(s.target.x, 0.8 * (FOES[s.target.kind].r + 0.4), s.target.z); const w = (0.6 + lv * 0.4) * (0.85 + 0.25 * Math.sin(clock * 40)); v.beam.scale.set(w, w, Math.hypot(s.target.x - s.x, y - 0.8, s.target.z - s.z)); }
  }
  shake = Math.max(0, shake - dt); kick = Math.max(0, kick - dt * 2.6); { const f = (tallNow() ? 50 : 38) - kick * kick * 3.5; if (Math.abs(f - camera.fov) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } } const q = calm ? 0 : shake * 0.7, tall = camera.aspect < 1, lookX = h.x * 0.75, fz = h.z * 0.8;
  const cx = lookX + (Math.random() - 0.5) * q, cz = fz + (Math.random() - 0.5) * q; 
  if (film) { const [p, l, cut] = film.aim(calm); if (cut) camera.position.set(...p); else camera.position.lerp(tmpV.set(...p), 1 - Math.exp(-6 * dt)); camera.position.x += (Math.random() - 0.5) * q * 0.4; camera.lookAt(...l); }
  else { camera.position.lerp(tmpV.set(cx, tall ? 25 : 22, cz + (tall ? 20 : 19)), 1 - Math.exp(-5 * dt)); camera.rotation.set(tall ? -0.93 : -0.9, 0, 0); }
  fx.step(dt, innerHeight * ratio); guide(); audio.music(sim.phase === 'night' ? 1 : 0, playing() || !!film);
  if (comboTime > 0) { comboTime -= dt; $('combotime').style.width = `${clamp(comboTime / 2.4, 0, 1) * 100}%`; if (comboTime <= 0) $('combo').classList.remove('on'); }
  $('low').style.opacity = sim.hp > 0 && sim.hp <= HOME.hp * 0.3 && playing() ? 0.55 + 0.35 * Math.sin(clock * 5) : 0;
  set('amber', String(sim.amber)); set('hp', String(sim.hp)); if ($('lives').dataset.n !== String(sim.lives)) { $('lives').dataset.n = sim.lives; $('lives').ariaLabel = `נשארו ${sim.lives} פסילות`; $('lives').innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < sim.lives ? 'has' : ''}"></i>`).join(''); } const day = sim.phase === 'day'; set('wave', day ? W.until(sim.wave + 1, Math.ceil(Math.max(0, sim.rest))) : sim.endless ? W.wave(sim.wave) : W.of(sim.wave, LAST_WAVE)); $('fill').style.width = `${day ? 0 : 100 * (1 - (sim.queue.length + sim.foes.length) / Math.max(1, sim.total || 1))}%`;
  $('night').style.display = day ? '' : 'none'; $('flash').classList.toggle('wait', sim.flash > 0); $('flash').style.setProperty('--p', `${100 * (1 - sim.flash / sim.flashTime())}%`); $('flash').classList.toggle('ready', !sim.flash && sim.phase === 'night'); $('night').disabled = !!sim.choices; if (day) { const n = sim.owed(); set('night', `${W.go}${n ? ` · ${W.coinsGained(n)}` : ''}`); }
  const built = sim.sites.some((s) => s.level); const now = sim.phase === 'night' && sim.event || ''; if ($('tonight').dataset.k !== now) { $('tonight').dataset.k = now; $('tonight').innerHTML = now ? svg(now) : ''; } $('hint').classList.toggle('fresh', sim.wave > 2);
  const omen = day && sim.event && !sim.choices; $('omen').classList.toggle('on', !!omen); if (omen && $('omen').dataset.k !== sim.event) { const o = $('omen'), k = sim.event; o.dataset.k = k; audio.play('omen'); o.children[0].innerHTML = svg(k); o.querySelector('b').textContent = `${W.omen}: ${EVENTS[k].name}`; o.querySelector('small').textContent = EVENTS[k].text; }
  const by = sites.filter((v) => v.group.visible && (day || !v.site.level) && Math.hypot(h.x - v.site.x, h.z - v.site.z) < 2.5).sort((a, b) => Math.hypot(h.x - a.site.x, h.z - a.site.z) - Math.hypot(h.x - b.site.x, h.z - b.site.z))[0]?.site.kind;      // beside a building the hint says what it is for
  set('hint', by ? `${KINDS[by].name}: ${KINDS[by].text}` : sim.wave > 2 ? (sim.phase === 'night' && sim.clock < 9 && DEBUT[sim.wave]?.[1]) || '' : !built ? (sim.paying ? W.hints.paying : W.hints.build) : sim.phase === 'night' && sim.drops.length ? W.hints.collect : sim.phase === 'night' && sim.flash === 0 && sim.foes.length > 5 ? W.hints.flash : '');
  camera.updateMatrixWorld(); for (const v of sites) {
    const e = v.text.el; let on = v.group.visible && v.text.visible; if (on) { v.text.getWorldPosition(project); const far = -tmpV.copy(project).applyMatrix4(camera.matrixWorldInverse).z; project.project(camera); on = far > 1 && Math.abs(project.x) < 1.4 && Math.abs(project.y) < 1.2; if (on) { const wide = (film ? 1.9 : 3.3) * innerHeight / (2 * far * Math.tan(camera.fov * Math.PI / 360)); e.style.transform = `translate(${(project.x + 1) * innerWidth / 2 - 192}px,${(1 - project.y) * innerHeight / 2 - 96}px) scale(${wide / 384})`; } }
    if (v.shown !== on) { v.shown = on; e.style.display = on ? 'block' : 'none'; }
  }
  if (!renderer.shadowMap.autoUpdate && (odd = !odd)) renderer.shadowMap.needsUpdate = true;      // smooth: shadows every other frame
  post.render(scene, camera);
};
let odd = false, then = performance.now(), left = 0; const STEP = 1 / 60;
for (const e of document.querySelectorAll('[data-icon]')) e.innerHTML = svg(e.dataset.icon);
const advance = (real) => {
  if (film) film.step(real); const live = playing() || film;
  let dt = real; if (live) { if (freeze > 0) { freeze -= real; dt = 0.0001; } else if (slowmo > 0) { slowmo -= real; dt = real * 0.35; } } if (live) { left += dt; while (left >= STEP) { left -= STEP; sim.step(STEP, input()); for (const e of sim.events) handle(e); sim.events.length = 0; } } draw(live ? dt : 0.0001); };
reset();
const ready = async () => {                        // the shaders are prepared behind the opening picture, so the film starts on a finished frame
  renderer.setRenderTarget(post.main); await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 6000))]).catch(() => {}); renderer.setRenderTarget(null);
};
export const enter = async () => {
  await ready(); if (params.has('test')) { window.tidelight = { advance, renderer, scene, camera, post, begin, watch, pace, world, get ratio() { return ratio; }, get film() { return film; }, get sim() { return sim; }, sites: () => sites }; begin(); return; }      // stepped by hand from tests
  if (bot) begin(); else watch(); advance(0.016); then = performance.now(); renderer.setAnimationLoop((now) => { const dt = clamp((now - then) / 1000, 0, 0.1); pace(now - then); then = now; advance(dt); });
};
