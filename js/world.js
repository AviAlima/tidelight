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
    if (d > 15) { const p = toPath(x, z, this.open); y = Math.max(y, -0.1 - 2.2 * step(1.55, 3.1, p)); } return y;
  }
  setOpen(n) {
    if (this.open === n) return; this.open = n; const P = this.geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, this.height(P.getX(i), P.getZ(i))); P.needsUpdate = true; this.geo.computeVertexNormals();
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = (j * 256 + i) * 4; this.heights[k] = clamp((this.height((i + 0.5) / 256 * SIZE - SIZE / 2, (j + 0.5) / 256 * SIZE - SIZE / 2) + 2.2) / 2.4, 0, 1) * 255; this.heights[k + 3] = 255; } this.htex.needsUpdate = true;
    this.paint(); this.grass.count = this.sow(this.grass, 1); this.flowers.count = this.sow(this.flowers, 2); this.bushes.count = this.sow(this.bushes, 3);
  }
  paint() {
    const g = this.canvas.getContext('2d'), K = 2048 / SIZE; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ecc98e'; g.fillRect(0, 0, 2048, 2048); g.setTransform(K, 0, 0, K, 1024, 1024);
    const spots = (n, colors, a, b, R, alpha) => { for (let i = 0; i < n; i++) { const q = r() * 6.283, d = Math.sqrt(r()) * R; g.globalAlpha = alpha * (0.5 + r() * 0.5); g.fillStyle = colors[r() * colors.length | 0]; g.beginPath(); g.ellipse(Math.cos(q) * d, Math.sin(q) * d, a + r() * b, (a + r() * b) * 0.7, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
    spots(2600, ['#f8dfae', '#d9ae72', '#fff0cc', '#c99c62'], 0.04, 0.1, 26, 0.5);
    const edge = (R, jag) => { g.beginPath(); for (let i = 0; i <= 420; i++) { const a = i / 420 * 6.283185, d = R * wobble(a) + jag * (Math.sin(a * 47) * 0.5 + Math.sin(a * 83 + 1) * 0.35 + Math.sin(a * 131) * 0.25); g.lineTo(Math.cos(a) * d, -Math.sin(a) * d); } g.closePath(); };
    g.save(); g.shadowColor = '#7d6a3a'; g.shadowBlur = 16; g.fillStyle = '#4f9a62'; edge(15.5, 0.17); g.fill(); g.restore(); g.save(); edge(15.5, 0.17); g.clip(); g.filter = 'none';
    spots(170, ['#6fbd6c', '#3f8a5c', '#8ccb6c', '#58a868'], 0.8, 1.7, 16, 0.32); spots(2600, ['#8ed070', '#3d8654', '#b4de7c', '#69b868'], 0.05, 0.13, 16.5, 0.55); g.restore();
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
      fragmentShader: `varying vec3 w;uniform float uTime,uDark,uFlash;uniform vec2 uBeam;uniform sampler2D h;uniform vec3 sky,deep,shallow;${BEAM}
        float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
        vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float r=hh(i+g);vec2 o=g+.5+.38*sin(uTime*.7+6.28*vec2(r,fract(r*7.3)))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
        void main(){vec2 uv=w.xz/${SIZE}.+.5;float bed=(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))?texture2D(h,uv).r*2.4-2.2:-2.2;float depth=max(0.,-.5-bed);
        float a=n(w.xz*.9+uTime*.35),b=n(w.xz*1.7-uTime*.4),c=n(w.xz*4.+uTime*.6);vec3 N=normalize(vec3((a-.5)*.7+(c-.5)*.35,1.,(b-.5)*.7+(c-.5)*.3));vec3 V=normalize(cameraPosition-w);
        float k=1.-exp(-depth*1.7);vec3 col=mix(shallow,deep,k);vec2 e=cell(w.xz*.62+vec2(a,b)*.3);float web=smoothstep(.13,.02,e.y-e.x);col+=shallow*web*mix(.34,.13,k);
        float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);col=mix(col,sky,fr*.75+.05);vec3 L=normalize(vec3(-.5,.72,.42)),H=normalize(L+V);float sp=pow(clamp(dot(N,H),0.,1.),170.);col+=mix(vec3(1.,.93,.75)*2.6,vec3(.55,.75,1.)*1.5,uDark)*sp;
        float edge=depth+(b-.5)*.16;float f1=smoothstep(.13,.05,edge);float wave=fract(uTime*.13+a*.12);float f2=smoothstep(.075,.0,abs(edge-(1.-wave)*.75))*smoothstep(0.,.25,wave)*(1.-wave*.35)*smoothstep(.32,.6,c+.15);float foam=clamp(f1+f2*.85,0.,1.);col=mix(col,mix(vec3(.98,1.,.98),vec3(.42,.6,.74),uDark),foam);
        col+=vec3(1.,.74,.36)*beamAt(w)*(.07+sp*2.+web*.1+pow(c,4.)*.45);float fog=smoothstep(34.,72.,length(w.xz));col=mix(col,sky,fog);gl_FragColor=vec4(col,max(foam,mix(.62,.97,k)));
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
    let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D(), c = new THREE.Color();
    const beach = (geo, n, a0, a1, tint, size) => { const m = this.many(geo, model.solid, n); m.castShadow = true; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = (a0 + r() * (a1 - a0)) * wobble(a), x = Math.cos(a) * d, z = -Math.sin(a) * d; o.position.set(x, this.height(x, z), z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(size * (0.6 + r())); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(tint[r() * tint.length | 0])); } };
    beach(model.pebble(), 150, 15.7, 19, [0xffffff, 0xd8e4e4, 0xffe2c4], 0.95); beach(model.starfish(), 16, 16.3, 17.8, [0xffffff, 0xffd0a0], 1.15);
  }
  air() {
    const n = 46, g = new THREE.BufferGeometry(), v = []; for (let i = 0; i < n; i++) v.push(Math.cos(i * 2.4) * (4 + (i * 1.37) % 11), 0.7 + (i % 5) * 0.4, Math.sin(i * 2.4) * (4 + (i * 1.37) % 11)); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.base = v.slice();
    this.flies = new THREE.Points(g, new THREE.PointsMaterial({ map: softTexture, color: new THREE.Color(2.4, 2.2, 0.8), size: 0.42, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.scene.add(this.flies);
    this.mist = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture, color: 0x8fc4dc, transparent: true, opacity: 0, depthWrite: false })); s.scale.set(13 + (i % 4) * 3, 5 + (i % 3), 1); s.a = i / 16 * 6.283; s.d = 21.5 + (i % 3) * 3; this.scene.add(s); return s; });
  }
  update(t, dark) {
    U.uTime.value = t; const u = this.sea.material.uniforms, mix = (c, a, b) => c.set(a).lerp(tmp.set(b), dark); mix(u.sky.value, 0xbfe6ea, 0x1d3f66); mix(u.deep.value, 0x0f7f99, 0x0b2c52); mix(u.shallow.value, 0x66dccb, 0x1f7792);
    this.boat.position.y = -0.68 + 0.1 * Math.sin(t * 1.3); this.boat.rotation.z = 0.05 * Math.sin(t); this.boat.rotation.x = 0.04 * Math.sin(t * 0.8); this.palms.forEach((p, i) => { p.rotation.z = 0.025 * Math.sin(t * 1.2 + i); }); this.dockGlow.material.opacity = 0.15 + dark * 0.7;
    const P = this.flies.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, this.base[i * 3] + Math.sin(t * 0.5 + i) * 1.1, this.base[i * 3 + 1] + Math.sin(t * 0.9 + i * 2) * 0.4, this.base[i * 3 + 2] + Math.cos(t * 0.4 + i * 1.7) * 1.1); P.needsUpdate = true; this.flies.material.opacity = dark; this.flies.visible = dark > 0.02;
    for (const s of this.mist) { const a = s.a + t * 0.012; s.position.set(Math.cos(a) * s.d, 0.6, Math.sin(a) * s.d); s.material.opacity = 0.05 + dark * 0.17; }
  }
}
const tmp = new THREE.Color();
