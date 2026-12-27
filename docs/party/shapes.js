/** Point clouds for the shape visuals. Solids are worked out with maths; flat shapes, words and logos are drawn small, then puffed up into 3D. */
export const COUNT = 16384, SIDE = 128;
const TAU = Math.PI * 2, { sin, cos, sqrt, abs, min, max, floor, random } = Math;

/* Each solid returns [x, y, z] for one random point. */
const tri = (a, b, c) => { let u = random(), v = random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } return a.map((q, i) => q + (b[i] - q) * u + (c[i] - q) * v); };
const line = (a, b) => { const t = random(); return a.map((q, i) => q + (b[i] - q) * t); };
const pick = (a) => a[floor(random() * a.length)];
/** A solid made of triangles, with extra points along the edges so its outline stays crisp. */
const solid = (verts, faces, edgeShare = 0.4) => {
  const edges = new Map(); for (const f of faces) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; edges.set([min(a, b), max(a, b)].join(), [verts[a], verts[b]]); });
  const E = [...edges.values()], T = faces.flatMap((f) => f.slice(2).map((_, i) => [verts[f[0]], verts[f[i + 1]], verts[f[i + 2]]]));
  return () => (random() < edgeShare ? line(...pick(E)) : tri(...pick(T)));
};
const c = 0.72;
const cube = solid([[-c, -c, -c], [c, -c, -c], [c, c, -c], [-c, c, -c], [-c, -c, c], [c, -c, c], [c, c, c], [-c, c, c]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]]);
const pyramid = solid([[0, 1, 0], [-0.95, -0.7, -0.95], [0.95, -0.7, -0.95], [0.95, -0.7, 0.95], [-0.95, -0.7, 0.95]], [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 2, 3, 4]]);
const ringOf = (n, r, y, o = 0) => Array.from({ length: n }, (_, i) => [cos(((i + o) / n) * TAU) * r, y, sin(((i + o) / n) * TAU) * r]);
const gem = (() => { const n = 8, v = [...ringOf(n, 0.58, 0.62, 0.5), ...ringOf(n, 1, 0.26), [0, -1, 0]], f = [Array.from({ length: n }, (_, i) => i)]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([n + i, n + j, i], [i, j, n + j], [n + i, n + j, 2 * n]); } return solid(v, f, 0.5); })();
const ball = (r) => { const y = random() * 2 - 1, a = random() * TAU, q = sqrt(1 - y * y); return [cos(a) * q * r, y * r, sin(a) * q * r]; };
const torus = (R, r) => { const a = random() * TAU, b = random() * TAU; return [cos(a) * (R + r * cos(b)), r * sin(b), sin(a) * (R + r * cos(b))]; };
const tilt = ([x, y, z], a) => [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
const SOLIDS = {
  cube: ['Cube', cube], pyramid: ['Pyramid', pyramid], gem: ['Diamond', gem],
  ring: ['Ring', () => tilt(torus(0.85, 0.3), 1.1)],
  saturn: ['Saturn', () => { if (random() < 0.55) return ball(0.58); const r = pick([0.86, 0.98, 1.1, 1.22]) + random() * 0.08, a = random() * TAU; return tilt([cos(a) * r, 0, sin(a) * r], 0.35); }],
  dna: ['DNA', () => { const t = random() * 2 - 1, a = t * 5.2; if (random() < 0.34) { const s = floor(random() * 22) / 11 - 0.955, q = random() * 2 - 1; return [cos(s * 5.2) * 0.42 * q, s * 1.15, sin(s * 5.2) * 0.42 * q]; } const o = random() < 0.5 ? 0 : Math.PI, j = ball(0.06); return [cos(a + o) * 0.42 + j[0], t * 1.15 + j[1], sin(a + o) * 0.42 + j[2]]; }],
  infinity: ['Infinity', () => { const t = random() * TAU, d = 1 + sin(t) ** 2, j = ball(0.15); return [(1.25 * cos(t)) / d + j[0], (1.25 * sin(t) * cos(t)) / d + j[1], sin(t) * 0.18 + j[2]]; }],
  vortex: ['Vortex', () => { const t = random() ** 0.7, a = t * 15 + pick([0, TAU / 3, (2 * TAU) / 3]), r = 0.08 + t * t * 0.95, j = ball(0.035); return [cos(a) * r + j[0], t * 1.9 - 0.95 + j[1], sin(a) * r + j[2]]; }],
};

/* Flat shapes, drawn in a box from -1 to 1 with y pointing up. `x` paints, `cut` rubs out. */
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const dot = (g, x, y, r, ry = r, a = 0) => { g.beginPath(); g.ellipse(x, y, r, ry, a, 0, TAU); g.fill(); };
const cut = (g, f) => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; };
const starPts = (n, r, o = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = o + (i * Math.PI) / n, q = i % 2 ? r : 1; return [cos(a) * q, sin(a) * q]; });
const curve = (g, start, ...segs) => { g.beginPath(); g.moveTo(...start); for (const s of segs) g.bezierCurveTo(...s); g.closePath(); g.fill(); };
const both = (g, f) => { f(); g.save(); g.scale(-1, 1); f(); g.restore(); };
const bar = (g, x0, y0, x1, y1, w, cap = 'round') => { g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const FLAT = {
  star: ['Star', (g) => poly(g, starPts(5, 0.45))],
  heart: ['Heart', (g) => both(g, () => curve(g, [0, 0.5], [0.12, 0.95, 1, 1.02, 1, 0.35], [1, -0.2, 0.35, -0.55, 0, -0.95]))],
  square: ['Square', (g) => { g.beginPath(); g.roundRect(-0.85, -0.85, 1.7, 1.7, 0.16); g.fill(); cut(g, () => { g.beginPath(); g.roundRect(-0.48, -0.48, 0.96, 0.96, 0.08); g.fill(); }); }],
  triangle: ['Triangle', (g) => { const t = (r, y) => [0, 1, 2].map((i) => { const a = Math.PI / 2 + (i * TAU) / 3; return [cos(a) * r, sin(a) * r + y]; }); poly(g, t(1.1, -0.18)); cut(g, () => poly(g, t(0.52, -0.18))); }],
  hexagon: ['Hexagon', (g) => { const t = (r) => ringOf(6, r, 0, 0.5).map(([x, , z]) => [x, z]); poly(g, t(1)); cut(g, () => poly(g, t(0.66))); poly(g, t(0.4)); }],
  sparkle: ['Sparkle', (g) => { const s = (x, y, r) => { g.save(); g.translate(x, y); g.scale(r, r); g.beginPath(); g.moveTo(0, 1); for (const [a, b] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) g.quadraticCurveTo(0, 0, a, b); g.fill(); g.restore(); }; s(-0.12, -0.08, 0.9); s(0.66, 0.66, 0.34); s(0.7, -0.62, 0.22); }],
  moon: ['Moon', (g) => { dot(g, 0, 0, 0.95); cut(g, () => dot(g, 0.42, 0.18, 0.78)); poly(g, starPts(5, 0.45).map(([x, y]) => [x * 0.22 + 0.45, y * 0.22 + 0.25])); }],
  bolt: ['Lightning', (g) => poly(g, [[0.2, 1], [-0.6, -0.12], [-0.06, -0.12], [-0.28, -1], [0.6, 0.24], [0.04, 0.24], [0.42, 1]])],
  flame: ['Flame', (g) => { curve(g, [0.05, 1], [0.1, 0.55, 0.75, 0.3, 0.7, -0.3], [0.68, -0.8, 0.3, -1, 0, -1], [-0.4, -1, -0.72, -0.75, -0.7, -0.3], [-0.68, 0, -0.5, 0.15, -0.4, 0.4], [-0.3, 0.2, -0.25, 0.1, -0.15, 0.05], [-0.2, 0.4, -0.15, 0.75, 0.05, 1]); cut(g, () => curve(g, [0.05, -0.05], [0.1, -0.3, 0.36, -0.4, 0.32, -0.62], [0.28, -0.85, 0.1, -0.88, 0, -0.88], [-0.2, -0.88, -0.34, -0.72, -0.3, -0.52], [-0.26, -0.35, -0.02, -0.3, 0.05, -0.05])); }],
  note: ['Music note', (g) => { dot(g, -0.52, -0.68, 0.32, 0.24, 0.35); dot(g, 0.5, -0.5, 0.32, 0.24, 0.35); poly(g, [[-0.34, -0.62], [-0.2, -0.62], [-0.2, 0.62], [0.67, 0.8], [0.67, -0.42], [0.81, -0.42], [0.81, 1], [-0.34, 0.76]]); poly(g, [[-0.3, 0.42], [0.72, 0.62], [0.72, 0.9], [-0.3, 0.7]]); }],
  phones: ['Headphones', (g) => { g.lineWidth = 0.17; g.beginPath(); g.arc(0, 0, 0.78, -0.15, Math.PI + 0.15); g.stroke(); both(g, () => { g.beginPath(); g.roundRect(0.5, -0.82, 0.42, 0.82, 0.18); g.fill(); }); }],
  crown: ['Crown', (g) => { poly(g, [[-0.85, -0.4], [-1, 0.5], [-0.45, 0.05], [0, 0.8], [0.45, 0.05], [1, 0.5], [0.85, -0.4]]); g.beginPath(); g.roundRect(-0.85, -0.72, 1.7, 0.22, 0.06); g.fill(); dot(g, 0, 0.86, 0.12); both(g, () => dot(g, 0.98, 0.56, 0.1)); }],
  butterfly: ['Butterfly', (g) => { both(g, () => { curve(g, [0.05, 0.1], [0.3, 0.95, 1.15, 1.1, 1.08, 0.5], [1.02, 0.05, 0.5, -0.05, 0.05, 0]); curve(g, [0.05, -0.02], [0.55, 0, 0.95, -0.25, 0.75, -0.7], [0.55, -1.05, 0.15, -0.6, 0.05, -0.12]); bar(g, 0.03, 0.4, 0.26, 0.86, 0.045); }); cut(g, () => both(g, () => { dot(g, 0.72, 0.52, 0.16); dot(g, 0.5, -0.5, 0.12); })); dot(g, 0, 0, 0.075, 0.5); }],
  wings: ['Wings', (g) => both(g, () => { for (let i = 0; i < 6; i++) { const a = 1.0 - i * 0.3, l = 1.15 - i * 0.12; g.save(); g.translate(0.14, 0.12 - i * 0.07); g.rotate(a * 0.75); g.beginPath(); g.ellipse(l * 0.5, 0, l * 0.5, 0.095, 0, 0, TAU); g.fill(); g.restore(); } })],
  blossom2: ['Sakura', (g) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate((i * TAU) / 5); curve(g, [0, 0.14], [0.52, 0.35, 0.42, 0.85, 0.14, 0.98], [0.08, 0.92, 0.04, 0.87, 0, 0.84], [-0.04, 0.87, -0.08, 0.92, -0.14, 0.98], [-0.42, 0.85, -0.52, 0.35, 0, 0.14]); g.restore(); } cut(g, () => { for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * TAU) / 5; dot(g, cos(a) * 0.34, sin(a) * 0.34, 0.045); } }); dot(g, 0, 0, 0.1); }],
  snow: ['Snowflake', (g) => { for (let i = 0; i < 6; i++) { g.save(); g.rotate((i * TAU) / 6); bar(g, 0, 0, 0, 0.95, 0.09); both(g, () => { bar(g, 0, 0.4, 0.24, 0.62, 0.075); bar(g, 0, 0.66, 0.18, 0.84, 0.065); }); g.restore(); } }],
  cat: ['Cat', (g) => { dot(g, 0, -0.12, 0.86, 0.72); both(g, () => poly(g, [[0.2, 0.45], [0.72, 1], [0.84, 0.05]])); cut(g, () => { both(g, () => { dot(g, 0.34, -0.05, 0.11, 0.16); bar(g, 0.5, -0.36, 0.78, -0.3, 0.035); bar(g, 0.5, -0.46, 0.78, -0.5, 0.035); g.lineWidth = 0.045; g.beginPath(); g.arc(0.1, -0.42, 0.1, Math.PI, TAU); g.stroke(); }); poly(g, [[-0.08, -0.26], [0.08, -0.26], [0, -0.37]]); }); }],
  bunny: ['Bunny', (g) => { dot(g, 0, -0.42, 0.66, 0.54); both(g, () => { dot(g, 0.27, 0.45, 0.17, 0.52, -0.14); }); cut(g, () => { both(g, () => { dot(g, 0.25, -0.34, 0.085, 0.12); dot(g, 0.29, 0.5, 0.065, 0.32, -0.14); }); dot(g, 0, -0.52, 0.07, 0.05); }); }],
  ghost: ['Ghost', (g) => { g.beginPath(); g.arc(0, 0.2, 0.75, 0, Math.PI); g.lineTo(-0.75, -0.85); for (let i = 0; i < 3; i++) g.quadraticCurveTo(-0.625 + i * 0.5, -0.45, -0.5 + i * 0.5, -0.72), g.quadraticCurveTo(-0.375 + i * 0.5, -1.05, -0.25 + i * 0.5, -0.85); g.fill(); cut(g, () => { both(g, () => dot(g, 0.27, 0.25, 0.12, 0.18)); dot(g, 0, -0.12, 0.09, 0.12); }); }],
  skull: ['Skull', (g) => { dot(g, 0, 0.2, 0.82, 0.76); g.beginPath(); g.roundRect(-0.45, -0.92, 0.9, 0.7, 0.14); g.fill(); cut(g, () => { both(g, () => { dot(g, 0.34, 0.08, 0.21, 0.23); bar(g, 0.14, -0.95, 0.14, -0.62, 0.05); }); poly(g, [[0, -0.14], [-0.1, -0.36], [0.1, -0.36]]); }); }],
  smile: ['Smiley', (g) => { dot(g, 0, 0, 0.95); cut(g, () => { both(g, () => dot(g, 0.3, 0.26, 0.1, 0.17)); g.lineWidth = 0.13; g.lineCap = 'round'; g.beginPath(); g.arc(0, -0.05, 0.56, Math.PI + 0.35, TAU - 0.35); g.stroke(); }); }],
  yin: ['Yin yang', (g) => { g.lineWidth = 0.06; g.beginPath(); g.arc(0, 0, 0.95, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 0.95, -Math.PI / 2, Math.PI / 2); g.arc(0, 0.475, 0.475, Math.PI / 2, -Math.PI / 2, false); g.arc(0, -0.475, 0.475, Math.PI / 2, -Math.PI / 2, true); g.fill(); cut(g, () => dot(g, 0, 0.475, 0.15)); dot(g, 0, -0.475, 0.15); }],
  mushroom: ['Mushroom', (g) => { curve(g, [-1, -0.05], [-1, 1.25, 1, 1.25, 1, -0.05], [0.6, -0.25, -0.6, -0.25, -1, -0.05]); curve(g, [-0.28, -0.24], [-0.3, -0.5, -0.45, -0.95, -0.1, -0.95], [0.2, -0.95, 0.45, -0.95, 0.38, -0.8], [0.3, -0.6, 0.28, -0.4, 0.28, -0.24]); cut(g, () => { dot(g, 0.02, 0.5, 0.2); both(g, () => dot(g, 0.58, 0.2, 0.13)); }); }],
};
export const SHAPES = Object.fromEntries([...Object.entries(SOLIDS), ...Object.entries(FLAT)].map(([k, [name]]) => [k, { name, flat: !!FLAT[k] }]));

/** Turn a picture (white on clear, or a logo) into points. Each keeps its place, a depth, and its own color. */
function puff(cv, colored) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, on = new Uint8Array(w * h);
  let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 100) clear++;
  // A logo with no see-through part: whatever differs from the corner color is the logo.
  const solidBg = colored && clear < w * h * 0.02, bg = [d[0], d[1], d[2]];
  for (let i = 0; i < on.length; i++) on[i] = solidBg ? +(abs(d[i * 4] - bg[0]) + abs(d[i * 4 + 1] - bg[1]) + abs(d[i * 4 + 2] - bg[2]) > 70) : +(d[i * 4 + 3] >= 100);
  const D = new Float32Array(w * h), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : D[y * w + x]); // Distance to the edge.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) D[y * w + x] = min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
  let x0 = w, x1 = 0, y0 = h, y1 = 0; const inside = [], edge = [];
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!on[i]) continue; D[i] = min(D[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41); inside.push(i); if (D[i] < 1.6) edge.push(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!inside.length) return null;
  const k = min(2 / (y1 - y0 + 1), 3.5 / (x1 - x0 + 1)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, T = 0.3 / k;
  return () => { const rim = random() < 0.36, i = pick(rim ? edge : inside), x = i % w, y = floor(i / w), t = 1 - min(1, D[i] / T), z = sqrt(max(0, 1 - t * t)) * 0.3 * (random() < 0.5 ? 1 : -1);
    return [(x + random() - 0.5 - cx) * k, -(y + random() - 0.5 - cy) * k, rim ? z * random() : z, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; };
}
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d', { willReadFrequently: true }); return cv; };
function drawFlat(f) { const n = 320, cv = canvas(n, n), g = cv.getContext('2d'); g.translate(n / 2, n / 2); g.scale(n * 0.41, -n * 0.41); g.fillStyle = g.strokeStyle = '#fff'; f(g); return cv; }
function drawText(t, font) { const cv = canvas(1200, 300), g = cv.getContext('2d'), s = 190; g.font = `700 ${s}px ${font}`; const w = g.measureText(t).width; g.font = `700 ${s * min(1, 1120 / w)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, 600, 150); return cv; }
function drawImage(img) { const k = 400 / max(img.naturalWidth || 400, img.naturalHeight || 400), cv = canvas(max(2, (img.naturalWidth || 400) * k), max(2, (img.naturalHeight || 400) * k)); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv; }

/** Make the cloud: pos holds x, y, z and which part of the sound moves the point; col is only filled for pictures. */
export function build(key, { text = '', font = 'sans-serif', img = null } = {}) {
  const f = key === 'text' ? puff(drawText(text.trim() || 'Afterglow', font)) : key === 'logo' || key === 'emoji' ? img && puff(drawImage(img), true) : SOLIDS[key]?.[1] || puff(drawFlat((FLAT[key] || FLAT.star)[1]));
  if (!f) return build('sparkle');
  // Sorted in rows, so a shape flows into the next one instead of exploding into noise.
  const P = Array.from({ length: COUNT }, f).sort((a, b) => b[1] - a[1]); for (let r = 0; r < SIDE; r++) { const row = P.slice(r * SIDE, (r + 1) * SIDE).sort((a, b) => a[0] - b[0]); for (let i = 0; i < SIDE; i++) P[r * SIDE + i] = row[i]; }
  const pos = new Float32Array(COUNT * 4), col = P[0].length > 3 && (key === 'logo' || key === 'emoji') ? new Uint8Array(COUNT * 4) : null;
  P.forEach((p, i) => { pos.set([p[0], p[1], p[2], min(1, sqrt(p[0] * p[0] + p[1] * p[1] * 0.8 + p[2] * p[2]) / 1.45)], i * 4); if (col) col.set([p[3], p[4], p[5], 255], i * 4); });
  return { pos, col, flat: !SOLIDS[key] || key === 'infinity' };
}
