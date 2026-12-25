// Particles, arrows, shockwaves and the numbers that jump off a hit.
import * as THREE from 'three';
import { softTexture } from './gfx.js';
class Cloud {                                   // one draw call for every spark (or every puff) on screen
  constructor(scene, max, blending) {
    this.max = max; this.n = 0; this.p = []; this.g = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['tint', 4], ['size', 1]]) { const a = new THREE.BufferAttribute(new Float32Array(max * w), w); a.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, a); }
    this.m = new THREE.ShaderMaterial({ uniforms: { t: { value: softTexture }, k: { value: 1 } }, transparent: true, depthWrite: false, blending, vertexShader: 'attribute vec4 tint;attribute float size;varying vec4 c;uniform float k;void main(){c=tint;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*k/-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `uniform sampler2D t;varying vec4 c;void main(){float a=texture2D(t,gl_PointCoord).a;gl_FragColor=vec4(c.rgb${blending === THREE.AdditiveBlending ? '*a*c.a,1.' : ',a*c.a'});}` });
    const o = new THREE.Points(this.g, this.m); o.frustumCulled = false; o.renderOrder = 4; scene.add(o);
  }
  add(q) { if (this.p.length < this.max) this.p.push({ t: 0, life: 0.5, vx: 0, vy: 0, vz: 0, g: 0, drag: 1.5, grow: 0, a: 1, ...q }); }
  step(dt) {
    const { position: P, tint: C, size: S } = this.g.attributes; this.p = this.p.filter((q) => (q.t += dt) < q.life);
    this.p.forEach((q, i) => { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vz *= d; q.vy = q.vy * d - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.05 && q.g) { q.y = 0.05; q.vy *= -0.4; } const u = q.t / q.life; P.setXYZ(i, q.x, q.y, q.z); C.setXYZW(i, ...q.c, q.a * (1 - u * u)); S.setX(i, q.s * (1 + q.grow * u) * (q.grow ? 1 : 1 - u * 0.6)); });
    this.g.setDrawRange(0, this.p.length); P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
  }
}
const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; }, R = (a, b) => a + Math.random() * (b - a);
export class Fx {
  constructor(scene, camera, layer) { this.scene = scene; this.camera = camera; this.layer = layer; this.sparks = new Cloud(scene, 900, THREE.AdditiveBlending); this.puffs = new Cloud(scene, 260, THREE.NormalBlending); this.rings = []; this.nums = 0; this.v = new THREE.Vector3(); }
  burst(x, y, z, hex, n, speed = 4, size = 0.35, bright = 2.2, dx = 0, dz = 0) { const c = rgb(hex, bright); for (let i = 0; i < n; i++) { const a = R(0, 6.28), v = speed * R(0.3, 1); this.sparks.add({ x, y, z, vx: Math.cos(a) * v + dx, vz: Math.sin(a) * v + dz, vy: R(1, speed), g: 9, c, s: size * R(0.5, 1.2), life: R(0.3, 0.75) }); } }
  smoke(x, z, hex, n, spread = 1, size = 1.5, a = 0.6) { const c = rgb(hex); for (let i = 0; i < n; i++) { const q = R(0, 6.28), v = R(0.5, 3) * spread; this.puffs.add({ x: x + Math.cos(q) * 0.3, y: R(0.2, 0.7), z: z + Math.sin(q) * 0.3, vx: Math.cos(q) * v, vz: Math.sin(q) * v, vy: R(0.3, 1.2), drag: 3, c, s: size * R(0.6, 1.2), grow: 1.1, a, life: R(0.5, 1) }); } }
  trail(x, y, z, hex, s) { this.sparks.add({ x: x + R(-0.05, 0.05), y: y + R(-0.05, 0.05), z: z + R(-0.05, 0.05), vy: R(-0.2, 0.5), c: rgb(hex, 1.6), s, life: 0.34 }); }
  ring(x, z, r, hex, life = 0.5, y = 0.2) { const m = new THREE.Mesh(Fx.ringGeo, new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(hex) }, a: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float a;void main(){float r=length(v);float k=smoothstep(.55,.97,r)*smoothstep(1.,.97,r);gl_FragColor=vec4(c*(k*1.5+.12*step(r,1.))*a,1.);}' })); m.position.set(x, y, z); this.scene.add(m); this.rings.push({ m, r, t: 0, life }); }
  number(x, y, z, text, cls = '') { if (this.nums > 26 && !cls) return; this.v.set(x + R(-0.3, 0.3), y, z).project(this.camera); if (Math.abs(this.v.x) > 1 || Math.abs(this.v.y) > 1) return; const e = document.createElement('b'); e.textContent = text; e.className = cls; e.style.left = `${(this.v.x + 1) * 50}%`; e.style.top = `${(1 - this.v.y) * 50}%`; e.addEventListener('animationend', () => { e.remove(); this.nums--; }); this.nums++; this.layer.append(e); }
  step(dt, height) { this.sparks.m.uniforms.k.value = this.puffs.m.uniforms.k.value = height * 1.15 / Math.tan(this.camera.fov * Math.PI / 360) / 2 * 2; this.sparks.step(dt); this.puffs.step(dt); for (let i = this.rings.length; i--;) { const r = this.rings[i]; r.t += dt / r.life; r.m.scale.setScalar(Math.max(0.01, r.r * (1 - (1 - r.t) ** 3))); r.m.material.uniforms.a.value = Math.max(0, 1 - r.t) ** 1.3; if (r.t >= 1) { this.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(i, 1); } } }
}
Fx.ringGeo = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
