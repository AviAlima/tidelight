// Low-poly models. Each is a list of coloured parts baked into a single vertex-coloured geometry.
import * as THREE from 'three';
export const bake = (parts) => {
  const pos = [], nor = [], col = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), new THREE.Vector3(...s)); g.applyMatrix4(m); g.computeVertexNormals(); c.set(color);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  return g;
};
export const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
export const mesh = (parts, mat = solid) => { const o = new THREE.Mesh(bake(parts), mat); o.castShadow = o.receiveShadow = true; return o; };
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
const CREAM = 0xf5e8d0, CORAL = 0xe2614b, BRASS = 0xd99a35, SLATE = 0x3d5564, WOOD = 0x8a5a3c;

export const keeper = () => [
  [cone(0.52, 1.05, 9), 0xffc52e, [0, 0.72, 0]], [ball(0.31, 1), 0xffc52e, [0, 1.36, -0.03]], [ball(0.23, 1), 0xf0b48c, [0, 1.34, 0.13]],
  [cyl(0.46, 0.46, 0.06, 12), 0xf0ad12, [0, 1.52, 0], [-0.15, 0, 0]], [box(0.05, 0.05, 0.05), 0x2b2430, [-0.09, 1.37, 0.35]], [box(0.05, 0.05, 0.05), 0x2b2430, [0.09, 1.37, 0.35]],
  [ball(0.16, 1), 0xf7f3ea, [0, 1.2, 0.24], [0, 0, 0], [1.1, 0.9, 0.7]], [box(0.2, 0.22, 0.34), 0x2f5d50, [-0.17, 0.11, 0.05]], [box(0.2, 0.22, 0.34), 0x2f5d50, [0.17, 0.11, 0.05]],
  [cyl(0.09, 0.12, 0.6, 7), 0xf0ad12, [0.45, 0.98, 0.22], [1.1, 0, -0.4]], [cyl(0.13, 0.13, 0.05, 8), SLATE, [0.58, 1.02, 0.55]], [cyl(0.13, 0.15, 0.05, 8), SLATE, [0.58, 0.72, 0.55]],
];
export const FOE_PARTS = {
  wisp: [[ball(0.5, 1), 0x9fd8dc, [0, 0.72, 0], [0, 0, 0], [1, 1.1, 1]], [cone(0.42, 0.6, 7), 0x7fc0cc, [0, 0.35, -0.22], [2.6, 0, 0]], [ball(0.1, 0), 0x12303c, [-0.18, 0.82, 0.42]], [ball(0.1, 0), 0x12303c, [0.18, 0.82, 0.42]], [ball(0.09, 0), 0x12303c, [0, 0.6, 0.46], [0, 0, 0], [1.4, 0.8, 0.6]]],
  skitter: [[ball(0.42, 1), 0xc061a8, [0, 0.42, 0], [0, 0, 0], [1.25, 0.7, 1]], [cone(0.22, 0.6, 6), 0xf0a6d8, [0, 0.8, -0.05], [-0.4, 0, 0]], ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => [box(0.45, 0.07, 0.09), 0x8d3f7c, [s * 0.6, 0.26, (i - 1) * 0.28], [0, 0, s * -0.55]])), [ball(0.09, 0), 0xfff6c8, [-0.16, 0.6, 0.38]], [ball(0.09, 0), 0xfff6c8, [0.16, 0.6, 0.38]]],
  hulk: [[ball(0.95, 1), 0x4c7f86, [0, 1.1, 0], [0, 0, 0], [1.05, 1, 0.95]], [ball(0.42, 1), 0x3f6c74, [-0.98, 0.75, 0.25], [0, 0, 0], [0.9, 1.4, 0.9]], [ball(0.42, 1), 0x3f6c74, [0.98, 0.75, 0.25], [0, 0, 0], [0.9, 1.4, 0.9]], ...[[-0.4, 1.9, -0.1], [0.35, 1.95, -0.2], [0, 1.8, -0.6], [0.7, 1.6, -0.35], [-0.75, 1.55, -0.35]].map((p) => [cyl(0.12, 0.27, 0.32, 6), 0xe9d9bd, p]), [box(0.24, 0.1, 0.1), 0xffd36b, [-0.3, 1.3, 0.86], [0, 0, -0.3]], [box(0.24, 0.1, 0.1), 0xffd36b, [0.3, 1.3, 0.86], [0, 0, 0.3]]],
  undertow: [[ball(1.9, 2), 0x2b3f6b, [0, 1.9, 0], [0, 0, 0], [1, 1.05, 0.95]], [new THREE.TorusGeometry(1.6, 0.3, 6, 16), 0x4a6db0, [0, 0.6, 0], [1.57, 0, 0]], [new THREE.TorusGeometry(1.1, 0.22, 6, 14), 0x6c93d6, [0, 3.3, -0.1], [1.4, 0, 0]], [cone(0.7, 1.6, 7), 0x6c93d6, [0, 4.1, -0.3], [-0.35, 0, 0]], [ball(0.62, 1), 0xf3f0d2, [0, 2.3, 1.45]], [ball(0.3, 1), 0x10162a, [0, 2.3, 1.98]], ...[-1, 1].map((s) => [ball(0.6, 1), 0x4a6db0, [s * 1.95, 1.3, 0.7]])],
};
export const lighthouse = () => [
  [cyl(2.3, 2.7, 0.7, 12), 0x8b8478, [0, 0.35, 0]], [cyl(1.25, 1.75, 1.7, 14), CREAM, [0, 1.5, 0]], [cyl(1.08, 1.25, 1.3, 14), CORAL, [0, 3, 0]], [cyl(0.93, 1.08, 1.2, 14), CREAM, [0, 4.25, 0]], [cyl(1.4, 1.1, 0.25, 14), SLATE, [0, 4.98, 0]],
  [cyl(0.85, 0.85, 0.12, 10), SLATE, [0, 6.15, 0]], [cone(1.1, 0.9, 10), CORAL, [0, 6.6, 0]], [ball(0.16, 1), BRASS, [0, 7.1, 0]], ...[0, 1, 2, 3, 4].map((i) => [box(0.09, 1.1, 0.09), SLATE, [Math.cos(i * 1.257) * 0.78, 5.6, Math.sin(i * 1.257) * 0.78]]),
  [box(0.8, 1.2, 0.2), WOOD, [0, 1.25, 1.6], [-0.15, 0, 0]], [box(0.35, 0.45, 0.1), 0xffd36b, [0, 3.1, 1.17]],
];
const L = (lv, ...extra) => extra.slice(0, lv).flat();
export const BUILD_PARTS = {
  lens: (lv) => [[cyl(0.6, 0.75, 0.3, 8), 0x8b8478, [0, 0.15, 0]], [cyl(0.2, 0.32, 1.2 + lv * 0.25, 8), WOOD, [0, 0.8, 0]], [new THREE.TorusGeometry(0.42 + lv * 0.05, 0.1, 6, 14), BRASS, [0, 1.75 + lv * 0.25, 0]], [ball(0.32 + lv * 0.04, 1), 0xbff3ee, [0, 1.75 + lv * 0.25, 0], [0, 0, 0], [1, 1, 0.5]], ...L(lv - 1, [[box(0.12, 0.9, 0.12), BRASS, [0.35, 0.75, 0], [0, 0, 0.3]], [box(0.12, 0.9, 0.12), BRASS, [-0.35, 0.75, 0], [0, 0, -0.3]]], [[cone(0.2, 0.5, 6), CORAL, [0, 3.15, 0]]])],
  bell: (lv) => [[box(1.4, 0.25, 1.1), 0x8b8478, [0, 0.12, 0]], [box(0.16, 1.9, 0.16), WOOD, [-0.55, 1.1, 0]], [box(0.16, 1.9, 0.16), WOOD, [0.55, 1.1, 0]], [box(1.6, 0.18, 0.3), WOOD, [0, 2.1, 0]], [cyl(0.2, 0.36 + lv * 0.06, 0.6 + lv * 0.08, 10), BRASS, [0, 1.55, 0]], [ball(0.12, 1), 0x7c5217, [0, 1.15, 0]], ...L(lv - 1, [[cone(1.15, 0.5, 4), CORAL, [0, 2.45, 0], [0, 0.785, 0], [1, 1, 0.7]]], [[ball(0.17, 1), BRASS, [0, 2.8, 0]]])],
  horn: (lv) => [[cyl(0.6, 0.7, 0.6, 8), SLATE, [0, 0.3, 0]], [cyl(0.12, 0.12, 0.8, 7), WOOD, [0, 0.9, 0]], ...[0, 2.09, 4.19].slice(0, lv).map((a) => [cyl(0.5, 0.1, 1.2, 10), CORAL, [Math.sin(a) * 0.5, 1.45, Math.cos(a) * 0.5], [1.35, a, 0, 'YXZ']]), [ball(0.24, 1), BRASS, [0, 1.4, 0]]],
  kiln: (lv) => [[ball(0.85, 1), 0xb9694a, [0, 0.45, 0], [0, 0, 0], [1, 0.95, 1]], [cyl(0.2, 0.28, 0.8, 8), 0x8b4a35, [0, 1.35, -0.2]], [cyl(0.32, 0.32, 0.2, 10), 0xffa63d, [0, 0.42, 0.75], [1.57, 0, 0]], ...L(lv - 1, [[ball(0.25, 0), 0xffb02e, [0.75, 0.25, 0.5]], [ball(0.2, 0), 0xffb02e, [0.95, 0.18, 0.15]]], [[ball(0.34, 0), 0xffb02e, [-0.8, 0.3, 0.4]]])],
};
export const palm = () => [[cyl(0.1, 0.17, 2.2, 6), WOOD, [0, 1.1, 0], [0, 0, 0.12]], ...[0, 1, 2, 3, 4, 5].map((i) => [cone(0.2, 1.4, 4), i % 2 ? 0x3c8c6a : 0x4ba377, [-0.13 + Math.cos(i * 1.047) * 0.6, 2.2, Math.sin(i * 1.047) * 0.6], [Math.sin(i * 1.047) * 1.85, 0, -Math.cos(i * 1.047) * 1.85], [1, 1, 0.5]])];
export const rock = () => [[new THREE.DodecahedronGeometry(0.6), 0x7e8d8f, [0, 0.2, 0], [0.4, 0.3, 0], [1.2, 0.8, 1]], [new THREE.DodecahedronGeometry(0.35), 0x93a1a0, [0.6, 0.1, 0.3]]];
export const boat = () => [[box(1, 0.4, 2.2), 0x2f7d8c, [0, 0.2, 0]], [cone(0.7, 0.9, 4), 0x2f7d8c, [0, 0.2, 1.45], [1.57, 0.785, 0], [1, 1, 0.4]], [box(0.8, 0.08, 1.9), 0xc99a68, [0, 0.42, 0]], [cyl(0.05, 0.05, 1.7, 5), WOOD, [0, 1.2, 0]], [box(0.05, 0.9, 0.9), CREAM, [0, 1.4, 0.4]]];
