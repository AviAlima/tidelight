// The island itself: ground, sea, plants and weather.
import * as THREE from 'three';
import { PATHS, pointOn } from './sim.js';
import { U, BEAM, lit, halo, softTexture } from './gfx.js';
import * as model from './models.js';
const SIZE = 64, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, k) => { const v = Math.sin(x * 91.7 + k * 47.3) * 9731.1; return v - Math.floor(v); };
const wobble = (a) => 1 + 0.045 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2) + 0.02 * Math.sin(a * 11);
const samples = PATHS.map((p) => Array.from({ length: 90 }, (_, i) => pointOn(p, p.len * i / 89)));
const toPath = (x, z, open) => { let d = 99; for (let i = 0; i < open; i++) for (const p of samples[i]) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2 < d * d ? Math.hypot(p.x - x, p.z - z) : d); return d; };
const ISLETS = [[-9.5, 22.4, 2.7], [11.5, 24, 2.3], [-22.5, 7.5, 2.8], [23, -13.5, 3], [-15.5, -19, 2.6], [23.5, 6, 2.2]];      // x, z, radius
export class World {
  constructor(scene, sites) {
    this.scene = scene; this.open = 0; this.sites = sites;
    const c = this.canvas = document.createElement('canvas'); c.width = c.height = 2048; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const g = this.geo = new THREE.PlaneGeometry(SIZE, SIZE, 180, 180).rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(g, lit({ map: this.tex, vertexColors: false, roughness: 0.95, envMapIntensity: 0.55 }, 'ground')); ground.receiveShadow = true; scene.add(ground);
    this.heights = new Uint8Array(256 * 256 * 4); this.htex = new THREE.DataTexture(this.heights, 256, 256); this.htex.magFilter = this.htex.minFilter = THREE.LinearFilter;
    this.water(); this.plants(); this.props(); this.air(); this.setOpen(1);
  }
  height(x, z) {
    const r = Math.hypot(x, z), d = r / wobble(Math.atan2(-z, x)); let y = -2 * step(15.4, 23.5, d);
    for (const [ix, iz, ir] of ISLETS) { const q = Math.hypot(x - ix, z - iz) / ir; if (q < 1.5) y = Math.max(y, -2 + 2.05 * step(1.5, 0.45, q)); }
    if (d > 15) { const p = toPath(x, z, this.open); y = Math.max(y, -0.1 - 2.2 * step(1.55, 3.1, p)); } return y;
  }
  setOpen(n) {
    if (this.open === n) return; this.open = n; const P = this.geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, this.height(P.getX(i), P.getZ(i))); P.needsUpdate = true; this.geo.computeVertexNormals();
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = (j * 256 + i) * 4; this.heights[k] = clamp((this.height((i + 0.5) / 256 * SIZE - SIZE / 2, (j + 0.5) / 256 * SIZE - SIZE / 2) + 2.2) / 2.4, 0, 1) * 255; this.heights[k + 3] = 255; } this.htex.needsUpdate = true;
    this.paint(); this.tufts = this.sow(this.grass, 1); this.thin(); this.flowers.count = this.sow(this.flowers, 2); this.bushes.count = this.sow(this.bushes, 3);
  }
  trim(on) { for (const m of this.small ??= this.scene.children.filter((o) => o.isInstancedMesh && o.castShadow && o !== this.bushes)) m.castShadow = !on; }      // little things cast no shadow in the smooth look
  thin(k = this.lush ?? 1) { this.lush = k; this.grass.count = this.tufts * k | 0; }
  paint() {
    const g = this.canvas.getContext('2d'), K = 2048 / SIZE; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ecc98e'; g.fillRect(0, 0, 2048, 2048); g.setTransform(K, 0, 0, K, 1024, 1024);
    const spots = (n, colors, a, b, R, alpha) => { for (let i = 0; i < n; i++) { const q = r() * 6.283, d = Math.sqrt(r()) * R; g.globalAlpha = alpha * (0.5 + r() * 0.5); g.fillStyle = colors[r() * colors.length | 0]; g.beginPath(); g.ellipse(Math.cos(q) * d, Math.sin(q) * d, a + r() * b, (a + r() * b) * 0.7, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
    spots(2600, ['#f8dfae', '#d9ae72', '#fff0cc', '#c99c62'], 0.04, 0.1, 26, 0.5);
    const edge = (R, jag) => { g.beginPath(); for (let i = 0; i <= 420; i++) { const a = i / 420 * 6.283185, d = R * wobble(a) + jag * (Math.sin(a * 47) * 0.5 + Math.sin(a * 83 + 1) * 0.35 + Math.sin(a * 131) * 0.25); g.lineTo(Math.cos(a) * d, -Math.sin(a) * d); } g.closePath(); };
    g.save(); g.shadowColor = '#7d6a3a'; g.shadowBlur = 16; g.fillStyle = '#4f9a62'; edge(15.5, 0.17); g.fill(); g.restore(); g.save(); edge(15.5, 0.17); g.clip(); g.filter = 'none';
    spots(170, ['#6fbd6c', '#3f8a5c', '#8ccb6c', '#58a868'], 0.8, 1.7, 16, 0.32); spots(2600, ['#8ed070', '#3d8654', '#b4de7c', '#69b868'], 0.05, 0.13, 16.5, 0.55); g.restore();
    for (const [x, z, R] of ISLETS) { g.fillStyle = '#5aa566'; for (let i = 0; i < 26; i++) { const q = r() * 6.283, d = Math.sqrt(r()) * R * 0.36; g.globalAlpha = 0.6; g.beginPath(); g.arc(x + Math.cos(q) * d, z + Math.sin(q) * d, 0.25 + r() * 0.3, 0, 7); g.fill(); } g.globalAlpha = 1; }
    for (let i = 0; i < this.open; i++) {
      const p = PATHS[i], dab = (w, color, jitter, stepLen) => { g.fillStyle = color; for (let d = 0; d < p.len; d += stepLen) { const q = pointOn(p, d, (r() - 0.5) * jitter); g.beginPath(); g.arc(q.x, q.z, w * (0.9 + r() * 0.2), 0, 7); g.fill(); } };
      g.globalAlpha = 0.35; dab(1.85, '#6d5a34', 0.3, 0.3); g.globalAlpha = 1; dab(1.62, '#b98652', 0.25, 0.22); dab(1.45, '#dcae74', 0.2, 0.2); g.globalAlpha = 0.35; dab(0.8, '#f2cf98', 0.7, 0.3); g.globalAlpha = 1;
      const slab = (x, z, w, a, color, lift) => { g.fillStyle = color; g.beginPath(); for (let k = 0; k < 7; k++) { const t = a + k / 7 * 6.283 + (hash(x, k) - 0.5) * 0.5, q = w * (0.8 + hash(z, k) * 0.32); g.lineTo(x + Math.cos(t) * q * 1.12 + lift, z + Math.sin(t) * q * 0.86 + lift); } g.closePath(); g.fill(); };
      for (let d = 0.2; d < p.len; d += 0.62) for (let k = -2; k <= 2; k++) { if (r() < (Math.abs(k) === 2 ? 0.55 : 0.2)) continue; const q = pointOn(p, d + (k & 1) * 0.31 + r() * 0.12, k * 0.58 + (r() - 0.5) * 0.12), w = 0.25 + r() * 0.07, a = Math.atan2(q.dz, q.dx), tone = r(); slab(q.x, q.z, w * 1.16, a, 'rgba(96,60,30,.5)', 0.035); slab(q.x, q.z, w, a, `hsl(${31 + tone * 7},${38 + tone * 12}%,${62 + tone * 13}%)`, 0); slab(q.x, q.z, w * 0.72, a, 'rgba(255,240,205,.2)', -0.03); }
    }
    const v = g.createRadialGradient(0, 0, 2, 0, 0, 4.4); v.addColorStop(0, 'rgba(30,50,30,.6)'); v.addColorStop(1, 'rgba(30,50,30,0)'); g.fillStyle = v; g.fillRect(-5, -5, 10, 10); this.tex.needsUpdate = true;
  }
  water() {
    const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, h: { value: this.htex }, sky: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, shallow: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 w;uniform float uTime;void main(){vec3 p=position;float far=smoothstep(17.,30.,length(p.xz));p.y+=far*(.14*sin(p.x*.45+uTime*1.1)+.12*sin(p.z*.6-uTime*.9));vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec3 w;uniform float uTime,uDark,uFlash,uGold;uniform vec2 uBeam;uniform sampler2D h,uPool;uniform vec3 sky,deep,shallow;${BEAM}
        float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
        vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float r=hh(i+g);vec2 o=g+.5+.38*sin(uTime*.7+6.28*vec2(r,fract(r*7.3)))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
        void main(){vec2 uv=w.xz/${SIZE}.+.5;float bed=(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))?texture2D(h,uv).r*2.4-2.2:-2.2;float depth=max(0.,-.5-bed);
        float a=n(w.xz*.9+uTime*.35),b=n(w.xz*1.7-uTime*.4),c=n(w.xz*4.+uTime*.6);vec3 N=normalize(vec3((a-.5)*.7+(c-.5)*.35,1.,(b-.5)*.7+(c-.5)*.3));vec3 V=normalize(cameraPosition-w);
        float k=1.-exp(-depth*1.7);vec3 col=mix(shallow,deep,k);vec2 e=cell(w.xz*.62+vec2(a,b)*.3);float web=smoothstep(.13,.02,e.y-e.x);col+=shallow*web*mix(.34,.13,k);
        float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);col=mix(col,sky,fr*.75+.05);vec3 L=normalize(vec3(-.5,.72,.42)),H=normalize(L+V);float sp=pow(clamp(dot(N,H),0.,1.),170.);col+=mix(vec3(1.,.93,.75)*2.6,vec3(.55,.75,1.)*1.5,uDark)*sp;
        vec3 ML=normalize(vec3(-.2,.215,-.95));float mp=pow(clamp(dot(normalize(vec3(N.x*.55,N.y,N.z*.55)),normalize(ML+V)),0.,1.),90.);col+=mix(vec3(1.9,1.,.45)*uGold,vec3(.75,.9,1.2),uDark)*mp*(uDark+uGold)*.8;float edge=depth+(b-.5)*.16;float f1=smoothstep(.13,.05,edge);float wave=fract(uTime*.13+a*.12);float f2=smoothstep(.075,.0,abs(edge-(1.-wave)*.75))*smoothstep(0.,.25,wave)*(1.-wave*.35)*smoothstep(.32,.6,c+.15);float w2=fract(uTime*.13+.5+a*.12);float f3=smoothstep(.05,.0,abs(edge-(1.-w2)*1.05))*smoothstep(0.,.3,w2)*(1.-w2)*smoothstep(.4,.62,b+.08);vec2 lc=cell(w.xz*2.1+vec2(b,a)*.5);float lace=smoothstep(.16,.03,lc.y-lc.x)*smoothstep(.62,.1,edge)*(.35+.65*wave);float foam=clamp(f1+f2*.85+f3*.6+lace*.5,0.,1.);col=mix(col,mix(vec3(.98,1.,.98),vec3(.42,.6,.74),uDark),foam);
        col+=vec3(1.,.74,.36)*beamAt(w)*(.07+sp*2.+web*.22+.1*smoothstep(.45,.75,a*.6+b*.4));col+=texture2D(uPool,uv).rgb*uDark*(.12+web*.12+sp);float fog=smoothstep(34.,72.,length(w.xz));col=mix(col,sky,fog);gl_FragColor=vec4(col,max(foam,mix(.62,.97,k)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(190, 190, 90, 90).rotateX(-Math.PI / 2), m); this.sea.position.y = -0.5; this.sea.renderOrder = 0; this.scene.add(this.sea);
  }
  sow(mesh, kind) {
    let s = kind * 991, n = 0; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < mesh.max * 1.7 && n < mesh.max; i++) {
      let a = r() * 6.283, d = Math.sqrt(r()) * 15.1; if (kind === 2) { const g = i / 9 | 0; a = g * 2.399 + r() * 0.12; d = 4.5 + (g * 3.7) % 10.4 + r() * 0.9; } if (kind === 3) d = r() < 0.7 ? 13.4 + r() * 1.5 : 6 + r() * 7; const x = Math.cos(a) * d * wobble(a), z = -Math.sin(a) * d * wobble(a), u = r(), v = r();
      if (Math.hypot(x, z) < 3.1 || toPath(x, z, this.open) < 1.95 || this.sites.some((q) => Math.hypot(q.x - x, q.z - z) < (kind === 3 ? 2.3 : 1.6)) || (kind === 3 && toPath(x, z, this.open) < 2.5)) continue;
      o.position.set(x, 0, z); o.rotation.set(0, u * 6.28, 0); o.scale.setScalar(kind === 1 ? 0.65 + v * 0.75 : kind === 3 ? 0.75 + v * 0.7 : 0.9 + v * 0.5); if (kind === 1) o.scale.y *= 0.8 + 0.5 * Math.sin(x * 0.7) * Math.cos(z * 0.6); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix);
      if (kind === 1) c.setHSL(0.27 + u * 0.1, 0.35, 0.72 + v * 0.2); else if (kind === 3) c.setHSL(0.25 + u * 0.12, 0.3, 0.8); else c.set([0xffffff, 0xff9fc0, 0xffd45c, 0xb7a4ff][(i / 9 | 0) % 4]); mesh.setColorAt(n++, c);
    } mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; return n;
  }
  many(geo, mat, max) { const m = new THREE.InstancedMesh(geo, mat, max); m.max = max; m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); this.scene.add(m); return m; }
  plants() { this.grass = this.many(model.tuft(), lit({ side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.6 }, 'grass'), 5200); this.bushes = this.many(model.bush(), lit({ roughness: 0.8 }, 'flower'), 46); this.bushes.castShadow = true; this.flowers = this.many(model.flower(), lit({}, 'flower'), 260); }
  props() {
    const put = (parts, x, z, s = 1, r = 0, y = 0) => { const m = model.mesh(parts); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = r; this.scene.add(m); return m; };
    this.palms = [[-11.5, 8.2], [-9.4, 11.4], [12, 8.6], [8.8, 12.4], [-2.4, -13], [3.2, -14], [-15.6, 4], [15.2, -10], [-11, -12], [-13, 6.6]].map(([x, z], i) => put(model.palm(), x, z, 0.95 + (i % 3) * 0.17, i * 1.7, this.height(x, z) - 0.05));
    [[-13.6, 11], [13.8, 5.6], [6, -11], [-7, -13], [0.5, -8.5], [16.6, 6.6], [-17.4, 1.4], [6.4, 16.8], [-7.6, 16.4]].forEach(([x, z], i) => put(model.rock(i + 1), x, z, 0.75 + (i % 3) * 0.28, i * 2, Math.max(-0.5, this.height(x, z))));
    put(model.barrel(), 2.9, -2.9, 1, 0); put(model.barrel(), 3.6, -2.2, 0.9, 1); put(model.crate(), 2.3, -3.8, 1, 0.4); put(model.crate(), -2.7, -3.4, 1.1, 0.9); put(model.barrel(), -3.3, -2.6, 0.95, 2);
    const dock = put(model.pier(), 11.8, 12.6, 1, 0.72, -0.1); const l = halo(0xffb64a, 3.4, 0.8); l.position.set(0.76, 2.05, 4.6); dock.add(l); this.dockGlow = l;
    this.boat = put(model.boat(), 17.4, 14.6, 1.15, 0.85, -0.65); const s = model.mesh(model.sail(), lit({ side: THREE.DoubleSide, roughness: 0.9 })); this.boat.add(s);
    this.furnish(put);
    let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D(), c = new THREE.Color();
    const beach = (geo, n, a0, a1, tint, size) => { const m = this.many(geo, model.solid, n); m.castShadow = true; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = (a0 + r() * (a1 - a0)) * wobble(a), x = Math.cos(a) * d, z = -Math.sin(a) * d; o.position.set(x, this.height(x, z), z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(size * (0.6 + r())); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(tint[r() * tint.length | 0])); } };
    beach(model.pebble(), 150, 15.7, 19, [0xffffff, 0xd8e4e4, 0xffe2c4], 0.95); beach(model.starfish(), 16, 16.3, 17.8, [0xffffff, 0xffd0a0], 1.15);
  }
  furnish(put) {
    const G = Object.fromEntries(['lampPost', 'fencePost', 'driftwood', 'campfire', 'rowboat', 'netRack', 'palm'].map((k) => [k, model.bake(model[k]())])), fixed = [];
    const free = (x, z, path, site) => toPath(x, z, 3) > path && this.sites.every((s) => Math.hypot(s.x - x, s.z - z) > site), still = (geo) => { const m = new THREE.Mesh(geo, model.solid); m.castShadow = m.receiveShadow = true; this.scene.add(m); return m; };
    this.lamps = PATHS.map((p, k) => {                 // lanterns along each path, lit once the path is open
      const at = []; for (let d = p.len - 3.6, side = 1; d > 0 && at.length < 4; d -= 0.5) { const last = at.at(-1); if (last && last.d - d < 3.4) continue; for (const s of [side, -side]) { const q = pointOn(p, d, s * 2.05); if (Math.hypot(q.x, q.z) > 15.6 || Math.hypot(q.x, q.z) < 3.6 || !free(q.x, q.z, 1.85, 1.75)) continue; at.push({ d, x: q.x, z: q.z, turn: Math.atan2(q.dx * s, -q.dz * s) + Math.PI / 2 }); side = -s; break; } }
      const list = at.map((q) => { const c = pointOn(p, q.d), turn = Math.atan2(-(c.z - q.z), c.x - q.x); return [G.lampPost, q.x, 0, q.z, 1.1, turn]; }), m = list.length ? still(model.join(list)) : new THREE.Object3D(); m.lights = list.map(([, x, , z, , t]) => [x + Math.cos(t) * 0.45, z - Math.sin(t) * 0.45]); m.path = k; return m;
    });
    let prev = null; const N = 64;                     // a fence along the edge of the grass, open where the paths come through
    for (let i = 0; i <= N; i++) { const a = i / N * 6.28318, d = 14.75 * wobble(a), x = Math.cos(a) * d, z = -Math.sin(a) * d; if (!free(x, z, 2.5, 1.9) || Math.hypot(x - 11, z - 11.6) < 2.6 || hash(i % N, 5) < 0.1) { prev = null; continue; } const post = (q, k) => fixed.push([G.fencePost, q[0], -0.02, q[1], 1, hash(k, 2) * 6]); if (prev) { if (!prev[2]) post(prev, i - 1); post([x, z], i); fixed.push([model.bake(model.fenceRail(x - prev[0], 0, z - prev[1], 0.05)), prev[0], 0, prev[1]]); prev = [x, z, 1]; } else prev = [x, z]; }
    for (const [k, x, z, s, t] of [['driftwood', -7.4, 17.1, 1, 0.4], ['driftwood', 16.4, -3.9 - 4.4, 0.9, 2], ['driftwood', -16.6, -7.8, 1.1, 1.2], ['rowboat', 8.4, 16, 1.25, 0.9], ['netRack', 15.2, 9.6, 1.1, -0.7], ['rowboat', -16.2, 6.8, 1.2, 2.2]]) fixed.push([G[k], x, this.height(x, z), z, s, t]);
    ISLETS.forEach(([x, z], i) => { fixed.push([model.bake(model.stack(i * 3 + 1)), x + (i % 2 ? -0.5 : 0.5), -0.25, z - 0.3, 0.85 + (i % 3) * 0.14, i]); if (i % 2 === 0) fixed.push([G.palm, x - 0.7, -0.05, z + 0.4, 0.8, i]); });
    still(model.join(fixed)); this.fire = [-11.2, 13.2]; put(model.campfire(), this.fire[0], this.fire[1], 1.15, 0.5, this.height(...this.fire)); this.fireGlow = halo(0xff8a2e, 3, 0.8); this.fireGlow.position.set(this.fire[0], 0.6, this.fire[1]); this.scene.add(this.fireGlow);
    this.buoys = [[-6.2, 19.6], [7.4, 20.6], [-20.4, 1.6], [20.6, 1.8]].map(([x, z]) => put(model.buoy(), x, z, 0.95, 0, -0.5));
    const reeds = this.many(model.reed(), lit({ side: THREE.DoubleSide, roughness: 0.85 }, 'reed'), 70), o = new THREE.Object3D(); reeds.castShadow = true; let n = 0;
    for (let i = 0; i < 400 && n < 70; i++) { const g = i / 5 | 0, a = hash(g, 3) * 6.283 + hash(i, 4) * 0.12, d = (15.5 + hash(i, 6) * 0.9) * wobble(a), x = Math.cos(a) * d, z = -Math.sin(a) * d; if (toPath(x, z, 3) < 2.6) continue; o.position.set(x, this.height(x, z) - 0.03, z); o.rotation.y = i; o.scale.setScalar(0.8 + hash(i, 8) * 0.6); o.updateMatrix(); reeds.setMatrixAt(n, o.matrix); reeds.setColorAt(n++, new THREE.Color(0xffffff)); } reeds.count = n;
    this.gulls = this.many(model.gull(), lit({ side: THREE.DoubleSide, roughness: 0.8 }, 'bird'), 6); this.gulls.castShadow = true; this.moths = this.many(model.moth(), lit({ side: THREE.DoubleSide, roughness: 0.8 }, 'moth'), 16); for (let i = 0; i < 6; i++) this.gulls.setColorAt(i, new THREE.Color(0xffffff)); for (let i = 0; i < 16; i++) this.moths.setColorAt(i, new THREE.Color([0xffb84a, 0x8fd0ff, 0xff9fc8, 0xffffff][i % 4]));
    const c = document.createElement('canvas'); c.width = c.height = 256; this.pool = c.getContext('2d'); this.poolTex = new THREE.CanvasTexture(c); this.poolTex.flipY = false; this.poolTex.colorSpace = THREE.SRGBColorSpace; U.uPool.value = this.poolTex; this.lit = '';
  }
  light(list) {                                        // night light on the ground: every lamp is painted into one small texture, so more lamps cost nothing
    const all = [[0, 1.2, 8, '#8f5a28'], [...this.fire, 5.5, '#ff8a35'], [15.2, 15.6, 4.5, '#e09a48'], ...this.lamps.flatMap((m) => (m.path < this.open ? m.lights.map(([x, z]) => [x, z, 3.7, '#c8812f']) : [])), ...this.buoys.map((b) => [b.position.x, b.position.z, 2.6, '#c07a34']), ...list], key = all.join(); if (key === this.lit) return; this.lit = key;
    const g = this.pool, K = 256 / SIZE; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.setTransform(K, 0, 0, K, 128, 128); g.globalCompositeOperation = 'lighter';
    for (const [x, z, r, color] of all) { const v = g.createRadialGradient(x, z, 0, x, z, r); v.addColorStop(0, color); v.addColorStop(0.35, `${color}8c`); v.addColorStop(0.7, `${color}2a`); v.addColorStop(1, `${color}00`); g.fillStyle = v; g.fillRect(x - r, z - r, r * 2, r * 2); } this.poolTex.needsUpdate = true;
  }
  air() {
    const sky = this.sea.material.uniforms.sky;           // only the title screen looks up
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(118, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U, sky }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 sky;uniform float uTime,uDark,uGold;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 top=mix(vec3(.16,.45,.72),vec3(.012,.035,.13),uDark);vec3 c=mix(sky,top,smoothstep(.0,.5,y));c+=vec3(1.,.42,.2)*exp(-y*9.)*uGold*.55;
      vec2 s=vec2(atan(v.x,-v.z),v.y)*46.;vec2 id=floor(s);float r=hh(id);vec2 o=fract(s)-.5-.3*(vec2(hh(id+7.),hh(id+3.))-.5);float st=step(.8,r)*smoothstep(.13,.0,length(o))*(.55+.45*sin(uTime*(1.+r*3.)+r*40.));c+=vec3(.9,.95,1.)*st*uDark*smoothstep(.06,.25,y)*1.5;
      vec3 M=normalize(vec3(-.2,.215,-.95));float m=dot(v,M);float disk=smoothstep(.99915,.9993,m);float cr=n(v.xy*150.)*.3;c+=uDark*(vec3(1.6,1.5,1.25)*(1.-cr)*disk+vec3(.35,.45,.7)*pow(max(m,0.),160.)*.8);
      vec2 q=v.xz/(y+.16)*1.5+uTime*.012;float cl=n(q)*.55+n(q*2.1+4.)*.3+n(q*4.3)*.15;cl=smoothstep(.5,.78,cl)*smoothstep(.02,.12,y)*smoothstep(.62,.2,y);c=mix(c,mix(vec3(1.),mix(vec3(.2,.27,.45),vec3(1.,.55,.4),uGold*.6),uDark),cl*.6);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.dome.renderOrder = -1; this.dome.frustumCulled = false; this.scene.add(this.dome);
    const n = 46, g = new THREE.BufferGeometry(), v = []; for (let i = 0; i < n; i++) v.push(Math.cos(i * 2.4) * (4 + (i * 1.37) % 11), 0.7 + (i % 5) * 0.4, Math.sin(i * 2.4) * (4 + (i * 1.37) % 11)); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.base = v.slice();
    this.flies = new THREE.Points(g, new THREE.PointsMaterial({ map: softTexture, color: new THREE.Color(2.4, 2.2, 0.8), size: 0.42, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.scene.add(this.flies);
    this.mist = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture, color: 0x8fc4dc, transparent: true, opacity: 0, depthWrite: false })); s.scale.set(13 + (i % 4) * 3, 5 + (i % 3), 1); s.a = i / 16 * 6.283; s.d = 21.5 + (i % 3) * 3; this.scene.add(s); return s; });
  }
  update(t, dark, gold = 0, title = false) {
    U.uTime.value = t; const u = this.sea.material.uniforms, mix = (c, a, b) => c.set(a).lerp(tmp.set(b), dark); mix(u.sky.value, 0xbfe6ea, 0x1d3f66); mix(u.deep.value, 0x0f7f99, 0x0b2c52); mix(u.shallow.value, 0x66dccb, 0x1f7792); u.sky.value.lerp(tmp.set(0xff9d6b), gold * 0.62); u.deep.value.lerp(tmp.set(0x3a4f86), gold * 0.4); u.shallow.value.lerp(tmp.set(0xffb48a), gold * 0.38);
    this.dome.visible = title; U.uFlick.value = 0.94 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 17.1); this.lamps.forEach((m) => { m.visible = m.path < this.open; }); this.buoys.forEach((b, i) => { b.position.y = -0.55 + 0.09 * Math.sin(t * 1.5 + i * 2); b.rotation.set(0.13 * Math.sin(t * 1.1 + i), 0, 0.13 * Math.cos(t * 0.9 + i)); });
    this.fireGlow.material.opacity = (0.35 + dark * 0.55) * (0.85 + 0.15 * Math.sin(t * 13)); this.gulls.visible = dark < 0.7; this.moths.visible = dark < 0.5;
    if (this.gulls.visible) for (let i = 0; i < 6; i++) { const a = t * (0.16 + i * 0.012) * (i % 2 ? 1 : -1) + i * 1.9, R = 9 + i * 2.3, dir = i % 2 ? 1 : -1; bird.position.set(Math.cos(a) * R + 2, 6.5 + i * 0.5 + Math.sin(t * 0.4 + i) + dark * 14, Math.sin(a) * R + 4); bird.rotation.set(0, -a + (dir > 0 ? 0 : Math.PI), dir * -0.28); bird.scale.setScalar(0.95); bird.updateMatrix(); this.gulls.setMatrixAt(i, bird.matrix); this.gulls.instanceMatrix.needsUpdate = true; }
    if (this.moths.visible) for (let i = 0; i < 16; i++) { const a = i * 2.4, R = 5 + (i * 2.7) % 9, x = Math.cos(a) * R + Math.sin(t * 0.6 + i * 2) * 1.6, z = Math.sin(a) * R + Math.cos(t * 0.5 + i) * 1.6; bird.position.set(x, 0.9 + 0.35 * Math.sin(t * 1.9 + i), z); bird.rotation.set(-0.35, Math.atan2(Math.cos(t * 0.6 + i * 2), -Math.sin(t * 0.5 + i)), 0); bird.scale.setScalar(1.25 * (1 - dark)); bird.updateMatrix(); this.moths.setMatrixAt(i, bird.matrix); this.moths.instanceMatrix.needsUpdate = true; }
    this.boat.position.y = -0.68 + 0.1 * Math.sin(t * 1.3); this.boat.rotation.z = 0.05 * Math.sin(t); this.boat.rotation.x = 0.04 * Math.sin(t * 0.8); this.palms.forEach((p, i) => { p.rotation.z = 0.025 * Math.sin(t * 1.2 + i); }); this.dockGlow.material.opacity = 0.15 + dark * 0.7;
    const P = this.flies.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, this.base[i * 3] + Math.sin(t * 0.5 + i) * 1.1, this.base[i * 3 + 1] + Math.sin(t * 0.9 + i * 2) * 0.4, this.base[i * 3 + 2] + Math.cos(t * 0.4 + i * 1.7) * 1.1); P.needsUpdate = true; this.flies.material.opacity = dark; this.flies.visible = dark > 0.02;
    for (const s of this.mist) { const a = s.a + t * 0.012; s.position.set(Math.cos(a) * s.d, 0.6, Math.sin(a) * s.d); s.material.opacity = 0.05 + dark * 0.17; }
  }
}
const tmp = new THREE.Color(), bird = new THREE.Object3D();
