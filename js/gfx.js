// Shared look: materials that catch rim light and the lighthouse beam, the environment light, and the bloom pass.
import * as THREE from 'three';
export const U = { uTime: { value: 0 }, uDark: { value: 0 }, uBeam: { value: new THREE.Vector2(1, 0) }, uRim: { value: new THREE.Color(0.5, 0.45, 0.35) }, uFlash: { value: 0 }, uGold: { value: 0 }, uPool: { value: null }, uFlick: { value: 1 } };
export const BEAM = `
float beamAt(vec3 w){ float d=length(w.xz); float a=abs(dot(w.xz/max(d,.01),uBeam)); return (smoothstep(.955,.995,a)*smoothstep(2.2,5.,d)*(1.-smoothstep(16.,40.,d))*1.15+uFlash*.9)*uDark; }`;
const made = []; let rich = true;                  // rich: fine surface detail; without it the same shapes and light cost a phone far less
export const setRich = (on) => { rich = on; for (const m of made) m.needsUpdate = true; };
const WIND = 'float sway=position.y*position.y; vec4 root=instanceMatrix*vec4(0.,0.,0.,1.); transformed.x+=sway*(.55*sin(uTime*1.7+root.x*.35+root.z*.2)+.25*sin(uTime*3.9+root.z*1.3)); transformed.z+=sway*.25*sin(uTime*2.3+root.x);';
// Soldiers march in step and horses trot: the feet of every instance move here, not on the processor.
const STEP = { march: 'float low=smoothstep(.42,.12,position.y); transformed.z+=sign(position.x)*.2*sin(uTime*9.)*low; transformed.y+=max(0.,sign(position.x)*cos(uTime*9.))*.1*low+.05*abs(sin(uTime*9.));', trot: 'float low=smoothstep(.8,.15,position.y),ph=uTime*15.+float(gl_InstanceID)*1.9; transformed.z+=sign(position.x)*sign(position.z)*.34*sin(ph)*low; transformed.y+=max(0.,cos(ph)*sign(position.x)*sign(position.z))*.16*low+.12*abs(sin(ph));' };
// Masonry: courses of blocks with darker joints, drawn on every upright face.
const BRICK = 'vec3 gn=abs(normalize(cross(dFdx(vP),dFdy(vP))));if(gn.y<.6){float row=vP.y/.3,id=floor(row);vec2 b=vec2((gn.x>gn.z?vP.z:vP.x)/.56+.5*mod(id,2.)+h2(vec2(id,3.))*.3,row);vec2 cell=floor(b),f=fract(b),w=fwidth(b)*1.2;float joint=smoothstep(.05+w.x,.02,min(f.x,1.-f.x))+smoothstep(.1+w.y,.03,min(f.y,1.-f.y));float far=clamp(1.6-max(w.x,w.y)*3.,0.,1.);diffuseColor.rgb*=mix(1.,(.84+.3*h2(cell))*(1.-.36*min(1.,joint)),far);}diffuseColor.rgb*=.93+.13*n2(vP.xy*3.+vP.z*2.);';
const FLAP = { bird: 'float ph=instanceMatrix[3].x*.6; transformed.y+=pow(abs(position.x),1.25)*(.15+.42*sin(uTime*6.+ph)*smoothstep(-.35,.3,sin(uTime*.7+float(gl_InstanceID)*2.)));', moth: 'float w=abs(cos(uTime*13.+float(gl_InstanceID)*1.7)); transformed.y+=abs(position.x)*(1.-w)*1.3; transformed.x*=.25+.75*w;' };
const DETAIL = `
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
// Fine grain in the object's own space: it darkens the colour a little and raises the surface, so stone, wood and brick stop looking like plastic.
const GRAIN = 'float grain=n2(vP.xy*4.5+vP.z*3.7)*.6+n2(vP.zy*vec2(11.,4.)+vP.x*8.)*.4; diffuseColor.rgb*=.86+.27*grain;';
const BUMP = 'vec3 bx=dFdx(-vViewPosition),by=dFdy(-vViewPosition),r1=cross(by,normal),r2=cross(normal,bx);float bd=dot(bx,r1)*faceDirection;normal=normalize(abs(bd)*normal-sign(bd)*(dFdx(grain)*r1+dFdy(grain)*r2)*.045);';
const RELIEF = 'vec3 lw=vec3(.3,.59,.11);float q0=dot(texture2D(map,vMapUv).rgb,lw),qx=dot(texture2D(map,vMapUv+vec2(.0009,0.)).rgb,lw),qy=dot(texture2D(map,vMapUv+vec2(0.,.0009)).rgb,lw);normal=normalize(normal+(viewMatrix*vec4(q0-qx,0.,qy-q0,0.)).xyz*2.6);';      // paving stones and sand catch the light from the side
export const lit = (options = {}, kind = '') => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, ...options }), land = kind === 'ground' || kind === 'grass' || kind === 'field';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec3 vW,vP; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow=glow; vP=position;${kind === 'grass' ? WIND : FLAP[kind] || STEP[kind] || ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vGlow; varying vec3 vW,vP; uniform float uTime,uDark,uFlash; uniform vec2 uBeam; uniform vec3 uRim; uniform sampler2D uPool; uniform float uFlick;${BEAM}${DETAIL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${kind === '' && rich ? GRAIN : ''}${kind === 'stone' ? BRICK : ''}${kind === 'field' ? 'diffuseColor.rgb*=.86+.16*n2(vW.xz*6.)+.1*n2(vW.xz*17.);' : ''}${kind === 'grass' ? 'diffuseColor.rgb*=mix(.55,1.06,smoothstep(0.,.32,vW.y))*(1.+.3*smoothstep(.55,.85,n2(vW.xz*.17+vec2(-uTime*.6,-uTime*.22))));' : ''}${kind === 'ground' ? 'diffuseColor.rgb*=.82+.2*n2(vW.xz*7.)+.12*n2(vW.xz*19.); float wash=.5+.5*sin(uTime*.62+n2(vW.xz*.22)*7.); float wet=smoothstep(-.14-.2*(1.-wash),-.34-.2*(1.-wash),vW.y+.05*n2(vW.xz*1.6)); diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.6,.62),wet); float sand=smoothstep(-.02,-.12,vW.y); diffuseColor.rgb*=1.+sand*(1.-wet)*.07*sin(vW.x*3.1+vW.z*5.3+4.*n2(vW.xz*.5));' : ''}${land ? 'diffuseColor.rgb*=mix(1.,.66,smoothstep(.5,.72,n2(vW.xz*.11+vec2(uTime*.05,uTime*.02)))*(1.-uDark));' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${kind === 'ground' ? '\nroughnessFactor=mix(roughnessFactor,.22,wet*.85);' : ''}`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>${kind === 'grass' ? '\nnormal=normalize(vNormal);' : !rich ? '' : kind === 'ground' || kind === 'field' ? RELIEF : kind === '' ? BUMP : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);
        totalEmissiveRadiance+=uRim*fr*(diffuseColor.rgb*.8+.12)*${land ? '0.' : kind === 'mist' ? '2.6' : '1.'};
        totalEmissiveRadiance+=diffuseColor.rgb*vGlow*mix(.75,2.6,uDark);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.42)*beamAt(vW)*${land ? '.85' : '.8'};
        totalEmissiveRadiance+=diffuseColor.rgb*texture2D(uPool,vW.xz/64.+.5).rgb*exp(-max(vW.y-.6,0.)*.5)*uDark*uFlick*${land ? '1.15' : '.7'};`);
  };
  m.customProgramCacheKey = () => 'tide' + kind + rich; made.push(m); return m;
};
export const environment = (renderer) => {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 16), c = [], p = g.attributes.position, top = new THREE.Color(0x8fc9ea), mid = new THREE.Color(0xfff0d2), low = new THREE.Color(0x3f6d62), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; k.copy(mid).lerp(y > 0 ? top : low, Math.min(1, Math.abs(y) * 1.8)); c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(3.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8, 6) })); lamp.position.set(-9, 13, 6); s.add(lamp);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03).texture; pm.dispose(); return t;
};
const canvasTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(0.6, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const softTexture = canvasTex;
export const halo = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export const blob = () => { const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: canvasTex, color: 0x05202a, transparent: true, opacity: 0.55, depthWrite: false })); m.renderOrder = 1; return m; };

// ---------- bloom ----------
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const pass = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
export class Post {
  constructor(renderer) {
    this.r = renderer; this.on = true; const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o); this.c = new THREE.WebGLRenderTarget(4, 4, o); this.d = new THREE.WebGLRenderTarget(4, 4, o);
    this.bright = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture2D(t,v+o*px).rgb,vec3(12.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.95,1.9,l);}gl_FragColor=vec4(c*.25,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blur = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316;c+=(texture2D(t,v+px*3.231).rgb+texture2D(t,v-px*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mix = pass(`uniform sampler2D t,a,b;uniform float uDark,uGold;void main(){vec3 c=texture2D(t,v).rgb+texture2D(a,v).rgb*.55+texture2D(b,v).rgb*.7;
      vec2 q=v-.5;c*=1.-dot(q,q)*mix(.35,.85,uDark);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*min(c,1.)),.28*step(l,1.));float lo=1.-smoothstep(0.,.45,l);c*=mix(vec3(1.),mix(vec3(1.05,1.,.93),vec3(.72,.95,1.32),lo),uDark*.75);c*=mix(vec3(1.),mix(vec3(1.09,.99,.86),vec3(1.02,.88,1.12),lo),uGold*.75);gl_FragColor=vec4(max(c,0.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, { t: { value: null }, a: { value: null }, b: { value: null }, uDark: U.uDark, uGold: U.uGold }, { toneMapped: true });
    this.quad = new THREE.Mesh(tri, this.mix); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
  }
  samples(n) { if (this.main.samples !== n) { this.main.samples = n; this.main.dispose(); } }
  size(w, h) { this.main.setSize(w, h); const s = (t, k) => t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); s(this.a, 4); s(this.b, 4); s(this.c, 12); s(this.d, 12); }
  go(mat, src, dst, x, y) { mat.uniforms.t.value = src.texture; mat.uniforms.px.value.set(x / src.width, y / src.height); this.quad.material = mat; this.r.setRenderTarget(dst); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    if (!this.on) { this.r.setRenderTarget(null); this.r.render(scene, camera); return; }
    this.r.setRenderTarget(this.main); this.r.render(scene, camera);
    this.go(this.bright, this.main, this.a, 1, 1);
    this.go(this.blur, this.a, this.b, 1, 0); this.go(this.blur, this.b, this.a, 0, 1);
    this.go(this.blur, this.a, this.c, 2, 0); this.go(this.blur, this.c, this.d, 0, 1); this.go(this.blur, this.d, this.c, 1.6, 0); this.go(this.blur, this.c, this.d, 0, 1.6);
    Object.assign(this.mix.uniforms.t, { value: this.main.texture }); this.mix.uniforms.a.value = this.a.texture; this.mix.uniforms.b.value = this.d.texture;
    this.quad.material = this.mix; this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}
