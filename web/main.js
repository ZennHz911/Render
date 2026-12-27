import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });

const M = {
  sand: texM(P.dirt(7), 24, 24, '#f0cf8e'),
  plaza: texM(P.stone(4), 10, 10, '#f3dfb6'),
  stone: texM(P.stone(4), 1, 1, '#e5cc99'),
  stoneDark: texM(P.stone(14), 1, 1, '#a98f66'),
  marble: texM(P.marble(10), 1, 1, '#f7f0e0'),
  marbleTop: toon({ color: '#f1e6cf' }),
  plaster: texM(P.plaster(8), 1, 1, '#f3d9b1'),
  roof: texM(P.roof(9), 2, 2, '#d48248'),
  wood: texM(P.beam(2), 1, 2, '#8b5a2b'),
  door: toon({ color: '#5b3922' }),
  trunk: toon({ color: '#7a5434' }),
  palmLeaf: toon({ color: '#4f8c3a' }),
  dune: toon({ color: '#ecc47b' }),
  duneFar: toon({ color: '#dfb267' }),
  pyramid: toon({ color: '#e4b96c' }),
  wellWater: toon({ color: '#2b82a8' }),
  ocean: toon({ color: '#2c7eb0' }),
  land: toon({ color: '#c8a962' }),
  grassLand: toon({ color: '#699b4f' }),
  gold: toon({ color: '#ffd166' }),
  orange: toon({ color: '#e6502c' }),
  teal: toon({ color: '#2a7b88' }),
  shadowFlat: new THREE.MeshBasicMaterial({ color: '#261a24', transparent: true, opacity: 0.62, depthWrite: false }),
  sunBeam: new THREE.MeshBasicMaterial({ color: '#ffe588', transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
  rayGlow: new THREE.MeshBasicMaterial({ color: '#ffd859', transparent: true, opacity: 0.92, depthWrite: false }),
};

// ---------- ink / normal-depth contract ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- ground & desert world ----------
const GROUND = 0;
const world = new THREE.Group(); scene.add(world);
const desertFloor = add(new THREE.PlaneGeometry(1800, 1800), M.sand, 0, GROUND - 0.04, 0, world, { cast: false });
desertFloor.rotation.x = -Math.PI / 2;

// Distant rolling dunes & pyramids
const rt = P.rng(77);
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2 + rt() * 0.25, d = 140 + rt() * 140;
  const h = add(new THREE.SphereGeometry(38 + rt() * 42, 20, 10), i % 2 ? M.dune : M.duneFar, Math.cos(a) * d, -14, Math.sin(a) * d, world, { cast: false });
  h.scale.set(1.5, 0.36 + rt() * 0.16, 1.0);
}
const addPyramid = (x, z, s) => { const p = add(new THREE.ConeGeometry(s, s * 0.92, 4), M.pyramid, x, s * 0.44, z, world, { cast: false }); p.rotation.y = Math.PI / 4; };
addPyramid(-52, -78, 24);
addPyramid(-20, -96, 16);
addPyramid(95, -90, 22);

// Palm tree helper
const palm = (x, z, h = 6.2) => {
  const g = new THREE.Group(); g.position.set(x, GROUND, z); world.add(g);
  const tr = add(new THREE.CylinderGeometry(0.18, 0.28, h, 8), M.trunk, 0, h / 2, 0, g);
  tr.rotation.z = 0.08 * (rt() - 0.5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lf = add(new THREE.ConeGeometry(0.42, 3.2, 5), M.palmLeaf, Math.cos(a) * 1.1, h - 0.1, Math.sin(a) * 1.1, g);
    lf.rotation.z = Math.PI / 2.2; lf.rotation.y = -a;
  }
};

// ---------- ZONE A: ALEXANDRIA COURTYARD (x = 0, z = 0) ----------
const alexG = new THREE.Group(); world.add(alexG);
add(tbox(18, 0.25, 16, 2), M.plaza, 0, GROUND - 0.1, 0, alexG, { cast: false });

// Library facade & colonnade behind Eratosthenes (z = -6.5)
const lib = new THREE.Group(); lib.position.set(0, GROUND, -6.8); alexG.add(lib);
add(tbox(14, 1.0, 4.4, 2), M.marbleTop, 0, 0.5, 0, lib);
add(tbox(11.6, 5.2, 2.2, 2), M.plaster, 0, 3.6, -1.2, lib);
add(box(1.8, 3.1, 0.2), M.door, 0, 2.55, -0.05, lib, { cast: false });
for (let i = 0; i < 6; i++) {
  const cx = -5.2 + i * 2.08;
  add(new THREE.CylinderGeometry(0.38, 0.44, 5.2, 12), M.marble, cx, 3.6, 1.1, lib);
}
add(tbox(13.6, 0.9, 4.0, 2), M.marbleTop, 0, 6.65, 0, lib);
const pedS = new THREE.Shape(); pedS.moveTo(-6.8, 0); pedS.lineTo(6.8, 0); pedS.lineTo(0, 2.2); pedS.closePath();
const ped = add(new THREE.ExtrudeGeometry(pedS, { depth: 3.8, bevelEnabled: false }), M.roof, 0, 7.1, -1.9, lib);
ped.castShadow = true;

// Decorative palms around Alexandria
palm(-9.2, -3.5, 6.8); palm(9.2, -4.0, 6.2); palm(-11.0, 3.5, 5.8); palm(11.5, 2.8, 6.4);

// Animated Gnomon (measuring stick) in Alexandria courtyard
const gnomonG = new THREE.Group(); gnomonG.position.set(0.6, GROUND, 1.2); alexG.add(gnomonG);
const stickBase = add(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 12), M.stoneDark, 0, 0.06, 0, gnomonG);
const stickMesh = add(new THREE.CylinderGeometry(0.055, 0.07, 2.1, 10), M.wood, 0, 1.05, 0, gnomonG);
// Crisp shadow bar on the stone plaza + glowing 7-degree protractor wedge
const shadowBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.95), M.shadowFlat);
shadowBar.position.set(0, 0.04, 0.48); shadowBar.userData.ndSkip = true; gnomonG.add(shadowBar);
const angleArc = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24, 1, 0, Math.PI * 0.22), M.orange);
angleArc.rotation.y = Math.PI / 2; angleArc.position.set(0.02, 1.32, 0.0); angleArc.userData.ndSkip = true; gnomonG.add(angleArc);

// ---------- ZONE B: SYENE WELL (x = 45, z = 0) ----------
const syeneG = new THREE.Group(); syeneG.position.set(45, GROUND, 0); world.add(syeneG);
add(tbox(14, 0.22, 14, 2), M.plaza, 0, -0.09, 0, syeneG, { cast: false });
// Circular stone well rim
const wellWall = add(new THREE.CylinderGeometry(1.55, 1.65, 1.15, 24, 1, true), M.stone, 0, 0.57, 0, syeneG);
wellWall.material = M.stone.clone(); wellWall.material.side = THREE.DoubleSide;
const wellRim = add(new THREE.TorusGeometry(1.55, 0.2, 10, 28), M.stoneDark, 0, 1.15, 0, syeneG);
wellRim.rotation.x = Math.PI / 2;
// Water mirror disk deep inside the well
const wellWater = add(new THREE.CircleGeometry(1.42, 24), M.wellWater, 0, 0.24, 0, syeneG, { cast: false });
wellWater.rotation.x = -Math.PI / 2;
// Bright golden vertical sunbeam shaft descending straight into the well bottom
const wellBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 12.0, 20, 1, true), M.sunBeam);
wellBeam.position.set(0, 6.24, 0); wellBeam.userData.ndSkip = true; syeneG.add(wellBeam);
// Mud-brick Egyptian houses framing Syene
const adobe = (x, z, w, h, d) => {
  const g = add(tbox(w, h, d, 2), M.plaster, x, h / 2, z, syeneG);
  add(box(0.9, 1.7, 0.14), M.door, x, 0.85, z + d / 2 + 0.04, syeneG, { cast: false });
  return g;
};
adobe(-5.2, -4.5, 4.0, 3.6, 3.4); adobe(5.4, -4.8, 4.4, 4.2, 3.6);
palm(-6.2, 2.2, 6.0); palm(6.0, 1.8, 6.5);

// ---------- ZONE C: STYLIZED 3D CURVED EARTH DIORAMA (x = 0, y = 42, z = 0) ----------
const globeG = new THREE.Group(); globeG.position.set(0, 42, 0); scene.add(globeG);
const earthR = 4.6;
const earthSphere = add(new THREE.SphereGeometry(earthR, 36, 24), M.ocean, 0, 0, 0, globeG, { cast: false });
// Stylized continent patches
for (const [lat, lon, sx, sy, sz, mat] of [
  [0.25, 0.1, 1.9, 1.4, 0.8, M.land],
  [-0.2, 0.55, 1.3, 1.1, 0.7, M.grassLand],
  [0.5, -0.5, 1.4, 0.9, 0.6, M.grassLand],
  [-0.4, -0.8, 1.1, 1.0, 0.6, M.land],
]) {
  const m = add(new THREE.SphereGeometry(1.1, 14, 10), mat,
    Math.cos(lat) * Math.sin(lon) * earthR * 0.93,
    Math.sin(lat) * earthR * 0.93,
    Math.cos(lat) * Math.cos(lon) * earthR * 0.93, globeG, { cast: false });
  m.scale.set(sx, sy, sz);
}
// Alexandria stick marker (tilted slightly off vertical at top-left)
const alexPin = new THREE.Group();
alexPin.position.set(-0.6, earthR * 0.98, 0.8);
alexPin.rotation.z = 0.22;
add(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 8), M.wood, 0, 0.65, 0, alexPin);
add(new THREE.SphereGeometry(0.18, 10, 8), M.orange, 0, 1.35, 0, alexPin);
globeG.add(alexPin);
// Syene marker (vertical along sunbeam at top-right)
const syenePin = new THREE.Group();
syenePin.position.set(1.1, earthR * 0.96, 0.8);
syenePin.rotation.z = -0.18;
add(new THREE.CylinderGeometry(0.24, 0.24, 0.35, 12), M.stoneDark, 0, 0.12, 0, syenePin);
globeG.add(syenePin);
// Glowing parallel sunbeam rays coming from upper right
for (const [rx_, ry_, rz_] of [[-0.85, 6.2, 0.8], [1.1, 6.2, 0.8]]) {
  const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 4.4, 8), M.rayGlow);
  ray.position.set(rx_, ry_, rz_); ray.userData.ndSkip = true; globeG.add(ray);
}
// Glowing arc between Alexandria and Syene showing measured circumference segment
const arcCurve = new THREE.Mesh(new THREE.TorusGeometry(earthR + 0.14, 0.085, 10, 32, 0.44), M.orange);
arcCurve.rotation.z = Math.PI * 0.38; arcCurve.position.set(0.0, 0.0, 0.82); arcCurve.userData.ndSkip = true; globeG.add(arcCurve);

// ---------- clouds (painted billboards far away) ----------
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 620 + r() * 240; m.position.set(Math.cos(a) * d, 120 + r() * 140, Math.sin(a) * d); m.scale.setScalar(150 + r() * 120);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor() {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 28, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  gnomonG.visible = !!S.showGnomon;
  if (S.showGnomon) {
    stickMesh.position.y = 1.05 + (S.stickDrop || 0);
    shadowBar.visible = S.shadowLen > 0.02;
    shadowBar.scale.set(1, 1, Math.max(0.01, S.shadowLen || 0.01));
    shadowBar.position.z = 0.47 * (S.shadowLen || 0.01);
    angleArc.visible = !!S.showArc;
  }
  wellBeam.visible = !!S.showWellBeam;
  if (S.showWellBeam) wellBeam.material.opacity = 0.28 + 0.1 * Math.sin(f * 0.12);
  globeG.visible = !!S.showGlobe;
  if (S.showGlobe) globeG.rotation.y = S.globeRot || 0;
  world.visible = !S.showGlobe;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < GROUND + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? GROUND) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip || o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  worldState(worldAt(f), f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
