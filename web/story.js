// Shot plan for "Mengukur Bumi Cuma Pakai Tongkat" (Eratosthenes, ~240 SM)
// Timed precisely to voice.wav (41.10 s, 30 fps -> TOTAL = 1233 frames).
// Phrase anchors from silencedetect:
//   0.00-5.42s  "Dua ribu tahun sebelum ada satelit, seorang pustakawan mengukur keliling Bumi hanya dengan satu tongkat."
//   6.10-13.36s "Sekitar dua ratus empat puluh sebelum Masehi, Eratosthenes tinggal di Alexandria, Mesir. Ia mendengar kabar aneh dari kota Syene."
//   13.63-20.00s "Setiap tengah hari di pertengahan musim panas, sinar matahari jatuh lurus sampai ke dasar sumur tanpa meninggalkan bayangan."
//   20.55-25.07s "Penasaran, ia menancapkan satu tongkat di tanah Alexandria pada waktu yang sama."
//   25.57-28.33s "Ternyata, tongkat itu punya bayangan sekitar tujuh derajat."
//   28.79-31.02s "Artinya, permukaan Bumi pasti melengkung."
//   31.30-38.30s "Dengan menghitung jarak kedua kota, ia mendapatkan keliling Bumi yang hampir tepat, hanya meleset sekitar satu sampai dua persen."
//   38.64-41.10s "Jangan lupa Subscribe Zen Fakta Menarik."

export const FPS = 30, TOTAL = 1233, GROUND = 0;

export const SHOTS = [
  { id: 'hook',        a: 0,    b: 182,  light: 'day' },
  { id: 'alexandria',  a: 183,  b: 250,  light: 'day' },
  { id: 'news',        a: 251,  b: 408,  light: 'day' },
  { id: 'syene_well',  a: 409,  b: 615,  light: 'noon' },
  { id: 'plant_stick', a: 616,  b: 766,  light: 'day' },
  { id: 'shadow',      a: 767,  b: 863,  light: 'day' },
  { id: 'curve',       a: 864,  b: 936,  light: 'space' },
  { id: 'measure',     a: 937,  b: 1158, light: 'golden' },
  { id: 'cta',         a: 1159, b: 1232, light: 'golden' },
];

export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

// ---------- lights ----------
export const LIGHTS = {
  day:    { az: 132, el: 50, sky: '#cde0f8', ground: '#b89660', hemi: 1.2, sun: '#fff3db', sunI: 2.6, fog: '#e8d7b6', fogNear: 75, fogFar: 820,
            skyTop: '#2f78cf', skyHor: '#dfeaf4', sat: 1.12, vig: 0.18, shadowExt: 22 },
  noon:   { az: 90,  el: 86, sky: '#dbeaff', ground: '#c9a66b', hemi: 1.35, sun: '#fff9e6', sunI: 3.0, fog: '#f0dfbe', fogNear: 70, fogFar: 750,
            skyTop: '#1f6ec9', skyHor: '#f4e8ce', sat: 1.14, vig: 0.15, shadowExt: 18 },
  golden: { az: 16,  el: 14, sky: '#a593c9', ground: '#8c5c3e', hemi: 1.05, sun: '#ffba6e', sunI: 2.9, fog: '#f2b886', fogNear: 65, fogFar: 720,
            skyTop: '#5e62a8', skyHor: '#ffc47c', sunDisc: '#fff1c4', sunSize: 0.004, sat: 1.15, gain: '#fff4e4', vig: 0.24, shadowExt: 22 },
  space:  { az: 25,  el: 32, sky: '#44588a', ground: '#1a2238', hemi: 1.1, sun: '#ffe9b8', sunI: 2.8, fog: '#1b2645', fogNear: 120, fogFar: 900,
            skyTop: '#101830', skyHor: '#254275', sat: 1.18, vig: 0.22, shadowExt: 16 },
};
export const lightFor = (S) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
const ERA = [-0.6, GROUND, 1.0];
const CAMS = {
  hook: [
    { f: 0,   pos: [-0.2, 1.55, 4.4],  look: [-0.6, 1.38, 1.0], fov: 36 },
    { f: 80,  pos: [1.8, 2.2, 6.8],    look: [-0.2, 1.55, 0.2], fov: 40 },
    { f: 182, pos: [4.2, 3.3, 9.6],    look: [0.0, 2.0, -2.0],  fov: 45 },
  ],
  alexandria: [
    { f: 183, pos: [-3.4, 1.9, 5.2],   look: [-0.4, 1.65, -1.2], fov: 38 },
    { f: 250, pos: [-2.6, 1.75, 4.5],  look: [-0.4, 1.55, 0.2],  fov: 36 },
  ],
  news: [
    { f: 251, pos: [0.5, 1.68, 5.8],   look: [0.1, 1.35, 1.0],  fov: 40 },
    { f: 408, pos: [1.2, 1.55, 5.1],   look: [0.1, 1.32, 1.0],  fov: 37 },
  ],
  syene_well: [
    { f: 409, pos: [45.0, 4.2, 6.2],   look: [45.0, 1.2, 0.0],  fov: 40 },
    { f: 520, pos: [45.0, 4.6, 3.2],   look: [45.0, 0.5, 0.0],  fov: 38 },
    { f: 615, pos: [45.2, 3.4, 2.4],   look: [45.0, 0.35, 0.0], fov: 35 },
  ],
  plant_stick: [
    { f: 616, pos: [2.4, 1.75, 4.8],   look: [0.1, 1.15, 1.1],  fov: 38 },
    { f: 766, pos: [1.9, 1.6, 3.9],    look: [0.4, 1.05, 1.2],  fov: 34 },
  ],
  shadow: [
    { f: 767, pos: [3.2, 2.05, 3.4],   look: [0.6, 0.85, 1.45], fov: 36 },
    { f: 863, pos: [2.6, 1.55, 2.9],   look: [0.6, 0.72, 1.5],  fov: 33, roll: -2.5 },
  ],
  curve: [
    { f: 864, pos: [0.0, 44.5, 14.2],  look: [0.0, 42.6, 0.0],  fov: 44 },
    { f: 936, pos: [1.2, 45.2, 12.6],  look: [0.1, 42.8, 0.0],  fov: 41 },
  ],
  measure: [
    { f: 937,  pos: [1.8, 45.5, 13.8], look: [0.0, 42.8, 0.0],  fov: 42 },
    { f: 1158, pos: [-2.2, 45.0, 12.2],look: [0.0, 43.0, 0.0],  fov: 39 },
  ],
  cta: [
    { f: 1159, pos: [0.0, 1.62, 4.5],  look: [-0.2, 1.38, 1.0], fov: 36 },
    { f: 1232, pos: [0.25, 1.58, 4.0], look: [-0.2, 1.38, 1.0], fov: 34 },
  ],
};

const KICKS = [{ f: 678, a: 0.05 }, { f: 770, a: 0.03 }, { f: 865, a: 0.04 }, { f: 1160, a: 0.03 }];
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  for (const k of KICKS) {
    const d = f - k.f;
    if (d >= 0 && d < 7) {
      const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7);
      c.look = [c.look[0], c.look[1] + s * 2.5, c.look[2] + s * 1.5];
      c.roll = (c.roll || 0) + s * 16;
    }
  }
  c.flash = (f >= 409 && f < 414) ? (1 - (f - 409) / 5) * 0.55
          : (f >= 616 && f < 621) ? (1 - (f - 616) / 5) * 0.55
          : (f >= 864 && f < 869) ? (1 - (f - 864) / 5) * 0.72
          : (f >= 1159 && f < 1164) ? (1 - (f - 1159) / 5) * 0.65 : 0;
  if (S.id === 'syene_well') c.shadowAt = [45, 0, 0];
  if (S.id === 'curve' || S.id === 'measure') c.shadowAt = [0, 42, 0];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, [-0.6, 1.35, 1.0]), cinf: lerp(10, 0, smooth(ramp(f, 30, 90))) };
    case 'alexandria': return { focus: dist(C.pos, [-0.6, 1.4, 0.8]), cinf: 6 };
    case 'news': return { focus: dist(C.pos, [0.1, 1.35, 1.0]), cinf: 7 };
    case 'syene_well': return { focus: dist(C.pos, [45, 0.8, 0]), cinf: 5 };
    case 'plant_stick': return { focus: dist(C.pos, [0.3, 1.2, 1.2]), cinf: 6 };
    case 'shadow': return { focus: dist(C.pos, [0.6, 0.9, 1.4]), cinf: 8 };
    case 'curve': case 'measure': return { focus: dist(C.pos, [0, 42.5, 0]), cinf: 0 };
    case 'cta': return { focus: dist(C.pos, [-0.4, 1.38, 1.0]), cinf: 9 };
  }
  return { focus: 6, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  const inGlobe = S.id === 'curve' || S.id === 'measure';
  const dropT = S.id === 'plant_stick' ? smooth(ramp(f, 650, 678)) : 1;
  return {
    showGlobe: inGlobe,
    globeRot: inGlobe ? (f - 864) * 0.0045 : 0,
    showGnomon: S.id === 'plant_stick' || S.id === 'shadow' || S.id === 'cta',
    stickDrop: S.id === 'plant_stick' ? (1 - dropT) * 1.4 : 0,
    shadowLen: S.id === 'shadow' ? lerp(0.1, 1.15, smooth(ramp(f, 770, 815))) : S.id === 'cta' ? 1.15 : 0,
    showArc: S.id === 'shadow' && f >= 800,
    showWellBeam: S.id === 'syene_well',
  };
};

// ---------- actors (2D cards) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe5c8' : '#ffffff';
  const scholar = (o, pos = ERA, extra = {}) => out.push(R(T, 'scholar', { seed: 3, blink: blinkAt(f, 3), ...o }, pos, { tint, ...extra }));

  switch (S.id) {
    case 'hook': {
      scholar({ L: 'scroll', R: 'stick', stick: true, expr: 'smile', look: f < 60 ? 0 : 0.35 });
      const w = (f % 24) / 24;
      out.push(R(T, 'egyptA', { seed: 11, step: q(w), facing: 1, blink: blinkAt(f, 11) }, [-4.2 + f * 0.025, GROUND, -1.6], { tint }));
      out.push(R(T, 'egyptB', { seed: 14, facing: -1, blink: blinkAt(f, 14) }, [3.8 - f * 0.015, GROUND, -2.0], { tint }));
      break;
    }
    case 'alexandria': {
      scholar({ L: 'scroll', R: 'chin', expr: 'neutral', look: -0.35, headTilt: q(3 * Math.sin(f * 0.08), 1) });
      break;
    }
    case 'news': {
      scholar({ L: 'scroll', R: 'hang', expr: f > 320 ? 'shock' : 'neutral', look: 0.6 });
      const arrive = smooth(ramp(f, 251, 295));
      const mx = lerp(3.4, 0.85, arrive);
      out.push(R(T, 'messenger', { seed: 22, L: 'point', R: 'hip', expr: 'grin', facing: -1, step: arrive < 0.99 ? q((f % 16) / 16) : 0, blink: blinkAt(f, 22) }, [mx, GROUND, 1.05], { tint }));
      break;
    }
    case 'plant_stick': {
      const stamp = f >= 668 && f < 682;
      scholar({ L: 'hip', R: f < 668 ? 'up' : 'point', expr: stamp ? 'stubborn' : 'smile', bob: stamp ? 0.03 : 0, look: 0.55 }, [-0.55, GROUND, 1.1]);
      break;
    }
    case 'shadow': {
      scholar({ L: 'chin', R: 'point', expr: f > 805 ? 'grin' : 'squint', look: 0.65 }, [-0.65, GROUND, 0.95]);
      break;
    }
    case 'cta': {
      scholar({ L: 'wave', R: 'stick', stick: true, expr: 'grin', wv: q(f * 0.45, 1), bob: q(Math.abs(Math.sin(f * 0.22)) * 0.015, 3) }, [-0.75, GROUND, 1.0]);
      break;
    }
  }
  return out;
};

// ---------- 2D FX / comic badges ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'plant_stick' && f >= 676 && f < 698) {
    const t = q((f - 676) / 22);
    out.push(FX('dust' + t, (p) => T.fxDust(p, t, '#f2d9b2'), [0.6, GROUND + 0.08, 1.2], 0.72));
  }
  if (S.id === 'shadow' && f >= 798) {
    const pop = lerp(0.4, 0.92, smooth(ramp(f, 798, 814)));
    out.push(FX('badge7', (p) => T.fxAngle7(p), [1.35, 1.55, 1.2], pop));
  }
  if (S.id === 'measure' && f >= 995) {
    const pop = lerp(0.4, 2.3, smooth(ramp(f, 995, 1015)));
    out.push(FX('badge40k', (p) => T.fxMeasureBadge(p), [0.0, 48.2, 1.5], pop));
  }
  if (S.id === 'cta') {
    const pop = lerp(0.3, 1.0, smooth(ramp(f, 1159, 1175)));
    out.push(FX('subCta', (p) => T.fxSubscribe(p), [0.55, 1.52, 1.35], pop));
  }
  return out;
};
