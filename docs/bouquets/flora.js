/* Flora: draws real 3D flowers, leaves, paper and ribbon on the processor, into ordinary canvases.
   No WebGL, so it looks the same in browsers that switch WebGL off. */
const Flora = (() => {
  const TAU = Math.PI * 2, GOLD = 2.39996323
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
  const mix = (a, b, t) => a + (b - a) * t
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x))
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0 }
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

  const COLORS = {
    ember: ['Ember', '#8f1230', '#ff5a4a', '#ffbd96'], blush: ['Blush', '#b92c68', '#ff7fab', '#ffcfdd'], honey: ['Honey', '#b8480a', '#ffab2b', '#ffeba6'],
    violet: ['Violet', '#42159a', '#9a5cff', '#e6cbff'], sky: ['Sky', '#1b3fae', '#5aa2ff', '#d6f1ff'], snow: ['Snow', '#9a86cc', '#ddd2f5', '#f7f2ff'],
    wine: ['Wine', '#3d0624', '#a8143f', '#ff7a86'], sea: ['Sea', '#0b5f75', '#37c8c0', '#d6fff2']
  }
  const KINDS = { rose: 'Rose', peony: 'Peony', lily: 'Lily', daisy: 'Daisy', tulip: 'Tulip', poppy: 'Poppy', dahlia: 'Dahlia' }

  /* ---------- petal pictures ---------- */
  const TW = 64, TH = 128
  const texture = f => { const d = new Uint8Array(TW * TH * 3); let i = 0; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const c = f(y / (TH - 1), x / (TW - 1) * 2 - 1); d[i++] = clamp(c[0], 0, 255); d[i++] = clamp(c[1], 0, 255); d[i++] = clamp(c[2], 0, 255) } return d }
  const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) }
  const ramp = (a, b, c, t) => t < .45 ? a.map((x, i) => mix(x, b[i], smooth(t / .45))) : b.map((x, i) => mix(x, c[i], smooth((t - .45) / .6)))
  const petalTex = (color, kind) => once(color + kind, () => {
    const [, a, b, c] = COLORS[color] || COLORS.ember, A = hex(a), B = hex(b), C = hex(c), r = rng(hash(color + kind)), spots = Array.from({ length: 26 }, () => [.12 + r() * .42, (r() - .5) * 1.1, .012 + r() * .014])
    return texture((u, v) => {
      const e = Math.abs(v), k = clamp(u * .92 + e * e * .16), p = ramp(A, B, C, k)
      const vein = Math.pow(Math.abs(Math.sin((v / (.5 + u * .6)) * 15 + Math.sin(u * 9) * .25)), 6) * .1 * (1 - u * .5), mid = Math.exp(-v * v * 90) * .12 * (1 - u)
      let m = 1 - vein - mid + (Math.sin(u * 61 + v * 37) * Math.sin(v * 53 - u * 29)) * .018
      if (kind === 'lily') for (const s of spots) if (Math.hypot(u - s[0], (v - s[1]) * .4) < s[2]) m *= .45
      if (kind === 'poppy') { const q = smooth((.3 - u) / .14); return p.map((x, i) => mix(x * m, [34, 14, 40][i], q)) }
      if (kind === 'tulip') { const q = smooth((.16 - u) / .16) * .7; return p.map((x, i) => mix(x * m, [255, 226, 130][i], q)) }
      return p.map(x => x * m)
    })
  })
  const green = (a, b) => once('g' + a + b, () => { const A = hex(a), B = hex(b); return texture((u, v) => { const n = Math.pow(Math.abs(Math.sin((u * 7 - Math.abs(v) * 1.5) * 3.2)), 10) * .16 + Math.exp(-v * v * 160) * -.3; return A.map((x, i) => mix(x, B[i], u * .7 + Math.abs(v) * .2) * (1 - n)) }) })
  const plain = (a, b) => once('p' + a + b, () => { const A = hex(a), B = hex(b); return texture(u => A.map((x, i) => mix(x, B[i], u))) })
  const paperTex = (a, b) => once('w' + a + b, () => { const A = hex(a), B = hex(b), r = rng(7), n = Float32Array.from({ length: TW * TH }, r); return texture((u, v) => { const g = (n[(u * 127 | 0) * TW + ((v + 1) * 31 | 0)] - .5) * .05, e = smooth((u - .955) / .03) * .35; return A.map((x, i) => mix(mix(x, B[i], u), 255, e) * (1 + g)) }) })

  /* ---------- the drawing board: a depth buffer and textured triangles ---------- */
  let S = 0, Z, D, I, OUT
  const boards = new Map()
  const N = 9000, X = new Float32Array(N), Y = new Float32Array(N), W = new Float32Array(N), U = new Float32Array(N), V = new Float32Array(N), L = new Float32Array(N), G = new Float32Array(N), PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N)
  let M, scale, ox, oy, far, CUT = null
  const begin = (size, view) => {
    S = size
    if (!boards.has(S)) { const c = canvas(S), g = c.getContext('2d'), i = g.createImageData(S, S); boards.set(S, { c, g, i, z: new Float32Array(S * S), d: new Uint32Array(i.data.buffer) }) }
    const b = boards.get(S); Z = b.z; D = b.d; I = b.i; OUT = b; Z.fill(-99); D.fill(0)
    const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), cq = Math.cos(view.yaw), sq = Math.sin(view.yaw), cs = Math.cos(view.spin || 0), ss = Math.sin(view.spin || 0)
    // spin about the stem, tip toward the viewer, then turn
    const m = (x, y, z) => { const x1 = x * cs + z * ss, z1 = -x * ss + z * cs, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; return [x1 * cq + z2 * sq, y2, -x1 * sq + z2 * cq] }
    M = [m(1, 0, 0), m(0, 1, 0), m(0, 0, 1)]; scale = S * view.scale; ox = S * (view.ox ?? .5); oy = S * (view.oy ?? .5); far = view.far || 5
  }
  const P = [0, 0, 0]
  const LX = -.45, LY = .66, LZ = .6, BX = .42, BY = .5, BZ = -.75
  // draws a bent sheet: f(u, v, P) fills P; o: {ao(u,v), tex, sheen, glow, light}
  const sheet = (nu, nv, f, o) => {
    const w = nv + 1
    for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) {
      const u = i / nu, v = j / nv * 2 - 1; f(u, v, P)
      const x = P[0] * M[0][0] + P[1] * M[1][0] + P[2] * M[2][0], y = P[0] * M[0][1] + P[1] * M[1][1] + P[2] * M[2][1], z = P[0] * M[0][2] + P[1] * M[1][2] + P[2] * M[2][2], q = far / (far - z)
      PX[k] = x; PY[k] = y; PZ[k] = z; X[k] = ox + x * q * scale; Y[k] = oy - y * q * scale; W[k] = z; U[k] = u * (TH - 1); V[k] = (v + 1) * .5 * (TW - 1)
    }
    for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) {
      const a = i ? k - w : k, b = i < nu ? k + w : k, c = j ? k - 1 : k, d = j < nv ? k + 1 : k
      const ax = PX[b] - PX[a], ay = PY[b] - PY[a], az = PZ[b] - PZ[a], bx = PX[d] - PX[c], by = PY[d] - PY[c], bz = PZ[d] - PZ[c]
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1; if (nz < 0) l = -l; nx /= l; ny /= l; nz /= l
      const nl = nx * LX + ny * LY + nz * LZ, nb = -(nx * BX + ny * BY + nz * BZ), h = nx * -.25 + ny * .37 + nz * .895
      const ao = o.ao ? o.ao(i / nu, j / nv * 2 - 1) : 1
      L[k] = (.42 + .6 * Math.max(0, nl) + .3 * Math.max(0, nb) + .1 * Math.max(0, -nl)) * ao * (o.light || 1); if (L[k] > .92) L[k] = .92 + (L[k] - .92) * .4
      const rim = 1 - Math.abs(nz); G[k] = (rim * rim * rim * .34 + Math.pow(Math.max(0, h), 18) * (o.sheen ?? .1)) * 255 * ao + (o.glow || 0)
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = i * w + j; tri(k, k + 1, k + w, o.tex); tri(k + 1, k + w + 1, k + w, o.tex) }
  }
  const tri = (a, b, c, tex) => {
    const x0 = X[a], y0 = Y[a], x1 = X[b], y1 = Y[b], x2 = X[c], y2 = Y[c], det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (det < 1e-6 && det > -1e-6) return
    const q = 1 / det, top = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - .5)), bot = Math.min(S - 1, Math.floor(Math.max(y0, y1, y2) - .5)); if (top > bot) return
    const gx = (p, r) => (p * (y2 - y0) - r * (y1 - y0)) * q, gy = (p, r) => (r * (x1 - x0) - p * (x2 - x0)) * q
    const zx = gx(W[b] - W[a], W[c] - W[a]), zy = gy(W[b] - W[a], W[c] - W[a]), ux = gx(U[b] - U[a], U[c] - U[a]), uy = gy(U[b] - U[a], U[c] - U[a]), vx = gx(V[b] - V[a], V[c] - V[a]), vy = gy(V[b] - V[a], V[c] - V[a]), lx = gx(L[b] - L[a], L[c] - L[a]), ly = gy(L[b] - L[a], L[c] - L[a]), sx = gx(G[b] - G[a], G[c] - G[a]), sy = gy(G[b] - G[a], G[c] - G[a])
    for (let y = top; y <= bot; y++) {
      const yy = y + .5; let lo = 1e9, hi = -1e9, t, x
      if ((y0 <= yy) !== (y1 <= yy)) { t = (yy - y0) / (y1 - y0); x = x0 + (x1 - x0) * t; if (x < lo) lo = x; if (x > hi) hi = x }
      if ((y1 <= yy) !== (y2 <= yy)) { t = (yy - y1) / (y2 - y1); x = x1 + (x2 - x1) * t; if (x < lo) lo = x; if (x > hi) hi = x }
      if ((y2 <= yy) !== (y0 <= yy)) { t = (yy - y2) / (y0 - y2); x = x2 + (x0 - x2) * t; if (x < lo) lo = x; if (x > hi) hi = x }
      const s = Math.max(0, Math.ceil(lo - .5)), e = Math.min(S - 1, Math.ceil(hi - .5) - 1); if (s > e) continue
      const dx = s + .5 - x0, dy = yy - y0
      let z = W[a] + zx * dx + zy * dy, u = U[a] + ux * dx + uy * dy, v = V[a] + vx * dx + vy * dy, l = L[a] + lx * dx + ly * dy, g = G[a] + sx * dx + sy * dy
      for (let p = y * S + s, end = y * S + e; p <= end; p++) {
        if (z > Z[p] && (!CUT || Math.abs(v - 31.5) <= CUT[u * 4 + .5 | 0])) {
          Z[p] = z
          let iu = u + .5 | 0, iv = v + .5 | 0; iu = iu < 0 ? 0 : iu > TH - 1 ? TH - 1 : iu; iv = iv < 0 ? 0 : iv > TW - 1 ? TW - 1 : iv
          const n = (iu * TW + iv) * 3; const q = l < 1 ? l * (.8 + .2 * l) : l; let r = tex[n] * l + g, gg = tex[n + 1] * q + g * .9, bb = tex[n + 2] * (q + l) * .5 + g * .92
          r = r > 255 ? 255 : r; gg = gg > 255 ? 255 : gg; bb = bb > 255 ? 255 : bb
          D[p] = 0xff000000 | bb << 16 | gg << 8 | r
        }
        z += zx; u += ux; v += vx; l += lx; g += sx
      }
    }
  }
  // soft shadows between petals, from the depth buffer, then onto the target canvas
  const finish = (target, depth = .3) => {
    const a = Math.max(1, S * .012 | 0), b = Math.max(2, S * .03 | 0), c = Math.max(3, S * .055 | 0), o = [-b - b * S, -c * S, b - a * S, -a, a * S], k = [.3, .2, .16, .16, .1], m = c + 1, far1 = depth * 5
    for (let y = m; y < S - m; y++) for (let x = m, p = y * S + m; x < S - m; x++, p++) {
      const z = Z[p]; if (z < -90) continue
      const e = (Z[p - 1] < -90) + (Z[p + 1] < -90) + (Z[p - S] < -90) + (Z[p + S] < -90) // soften the outer edge
      let s = 0; for (let i = 0; i < 5; i++) { const d = Z[p + o[i]] - z; if (d > .015 && d < far1) s += k[i] * (d < depth ? d / depth : 1 - (d - depth) / (far1 - depth)) }
      if (s > .01) { const f = 1 - s * .66, q = D[p]; D[p] = 0xff000000 | ((q >> 16 & 255) * (f + (1 - f) * .25)) << 16 | ((q >> 8 & 255) * f) << 8 | (q & 255) * (f + (1 - f) * .3) }
      else if (Math.abs(Z[p - 1] - z) > .035 || Math.abs(Z[p - S] - z) > .035 || Math.abs(Z[p + 1] - z) > .035) { const H = 0x7f7f7f7f, a = (D[p - 1] >>> 1 & H) + (D[p + 1] >>> 1 & H), b = (D[p - S] >>> 1 & H) + (D[p + S] >>> 1 & H); D[p] = (D[p] >>> 1 & H) + ((a >>> 1 & H) + (b >>> 1 & H) >>> 1 & H) | 0xff000000 } // and the petal edges inside
      if (e) D[p] = D[p] & 0xffffff | [255, 170, 105, 60, 30][e] << 24
    }
    const cv = target && target.width === S ? target : canvas(S); cv.getContext('2d').putImageData(I, 0, 0); return cv
  }

  /* ---------- flowers ---------- */
  // outline of a petal: how wide it is at u. pk: where it is widest, p: how blunt, q: how pointed, b: width at the base
  const wide = (u, t) => t.stamen ? (u > .84 ? 1 * Math.sqrt(Math.max(0, 1 - ((u - .92) / .085) ** 2)) + .12 : .22) : (t.b + (1 - t.b) * Math.sin(Math.min(1, u / t.pk) * Math.PI / 2)) 
  // the rounded tip is cut per dot, so petal edges stay smooth however few triangles they have
  const cutOf = t => t.stamen ? null : once('c' + t.p + t.q + (t.wavy || 0), () => Float32Array.from({ length: 512 }, (_, i) => { const u = Math.min(1, i / 508); return 33 * Math.pow(Math.max(0, 1 - Math.pow(u, t.p)), t.q) }))
  const flower = (kind, color, seed) => {
    const r = rng(seed), j = a => (r() - .5) * a, T = petalTex(color, kind), out = [], add = o => out.push(Object.assign({ az: 0, ring: 0, c0: .06, c1: 1, len: 1, wid: .4, curl0: -.25, curl1: 0, lip: 0, rad0: .3, rad1: .8, r0: .03, z0: 0, ruf: 0, ph: r() * 9, b: .3, pk: .6, p: 6, q: .5, nu: 9, nv: 6, tex: T, light: 1, sheen: .1 }, o))
    const sprinkle = (n, R, h, tex, o = {}) => { for (let i = 0; i < n; i++) { const k = Math.sqrt((i + .5) / n); add({ az: i * GOLD, ring: k, r0: k * R, z0: h * (1 - k * k), c0: k * .9, c1: k * 1.05, len: .085 + j(.02), wid: .034, rad0: .05, rad1: .05, b: .8, p: 4, nu: 2, nv: 2, tex, still: 1, light: .75 + (1 - k) * .35, ...o }) } }
    const stamens = (n, len, tilt, tex, o = {}) => { for (let i = 0; i < n; i++) add({ az: i / n * TAU + j(.3), ring: .4, c0: .04, c1: tilt + j(.3), len: len * (1 + j(.2)), wid: .035, stamen: 1, curl0: 0, curl1: .35, rad0: 1, rad1: 1, nu: 12, nv: 2, tex, ...o }) }
    if (kind === 'rose') for (let i = 0, n = 27; i < n; i++) { const k = i / (n - 1); add({ az: i * GOLD + j(.25), ring: k, c0: .03 + k * .1, c1: .08 + Math.pow(k, 1.25) * 1.12 + j(.08), len: .62 + k * .46, wid: .3 + k * .3, curl0: -.35, curl1: -.95 + k * .75, lip: .35 + k * 1.25, rad0: .13 + k * .24, rad1: .2 + k * .62, r0: .015 + k * .07, z0: -k * .1, ruf: .012 + k * .02, b: .42, pk: .62, p: 8, q: .5, nu: 10, light: .8 + k * .25 }) }
    if (kind === 'peony') for (let i = 0, n = 44; i < n; i++) { const k = i / (n - 1), big = k > .7; add({ az: i * GOLD + j(.5), ring: k, c0: .04 + k * .12, c1: .12 + Math.pow(k, .9) * 1.3 + j(.22), len: (big ? .92 : .55 + k * .35) + j(.1), wid: big ? .5 : .24 + k * .14, curl0: -.4, curl1: -1.2 + k * .5, lip: .15 + j(.3), rad0: .16 + k * .2, rad1: .24 + k * .6, r0: .02 + k * .09, z0: -k * .12, ruf: big ? .035 : .045, b: .34, pk: .72, p: 9, q: .5, nu: 8, nv: big ? 8 : 6, light: .95 + k * .1 }) }
    if (kind === 'lily') { for (let i = 0; i < 6; i++) { const o = i % 2; add({ az: i / 6 * TAU + j(.08), ring: .6 + o * .4, c0: .05, c1: .5 + o * .08, len: 1.32, wid: o ? .23 : .31, curl0: -.1, curl1: 1.5, lip: .5, rad0: .2, rad1: .42, r0: .05, z0: -o * .03, ruf: .03, b: .28, pk: .52, p: 3.2, q: .85, nu: 14, nv: 6 }) } stamens(6, .85, .42, plain('#d6ec9a', '#a63c10')); add({ c0: 0, c1: .08, len: .95, wid: .045, stamen: 1, nu: 12, nv: 2, tex: plain('#cfe88e', '#7fae4e'), rad0: 1, rad1: 1, curl1: .1 }) }
    if (kind === 'daisy') { for (let g = 0; g < 2; g++) for (let i = 0, n = 19; i < n; i++) add({ az: (i + g * .5) / n * TAU + j(.09), ring: .5 + g * .5, c0: .1, c1: (g ? 1.5 : 1.3) + j(.1), len: .88 + j(.1), wid: .125, curl0: -.2, curl1: .12 + j(.3), rad0: .15, rad1: .2, r0: .2, z0: g ? -.03 : 0, b: .5, pk: .6, p: 7, q: .5, nu: 7, nv: 4, light: g ? .85 : 1.05 }); sprinkle(120, .27, .14, plain('#8a3c06', '#ffd24a')) }
    if (kind === 'tulip') for (let i = 0; i < 6; i++) { const o = i % 2; add({ az: i / 6 * TAU + j(.08), ring: .5 + o * .5, c0: .22, c1: .56 + o * .1, len: 1.3, wid: .53, curl0: -.75, curl1: -.85, lip: o * .25 + .1, rad0: .4, rad1: .52, r0: .07, z0: -o * .02, ruf: .015, b: .45, pk: .5, p: 3.4, q: .6, nu: 12, nv: 8 }) }
    if (kind === 'poppy') { for (let i = 0; i < 7; i++) { const o = i > 2, m = o ? 4 : 3, a = o ? i - 3 : i; add({ az: a / m * TAU + (o ? .5 : 0) + j(.15), ring: o ? 1 : .6, c0: .12, c1: (o ? 1.2 : .98) + j(.1), len: .98 + j(.08), wid: .64, curl0: -.5, curl1: -.45, lip: .35, rad0: .35, rad1: 1.15, r0: .04, z0: o ? -.05 : 0, ruf: .05, b: .3, pk: .75, p: 9, q: .5, nu: 11, nv: 12 }) } stamens(30, .42, .95, plain('#2c1230', '#ffcf6a'), { nu: 9, wid: .026 }); sprinkle(46, .13, .13, plain('#23102a', '#8b6a9a')) }
    if (kind === 'dahlia') for (let i = 0, n = 72; i < n; i++) { const k = i / (n - 1); add({ az: i * GOLD, ring: k, c0: .05 + k * .2, c1: .1 + Math.pow(k, .72) * 1.55, len: .32 + k * .68, wid: .1 + k * .1, curl0: -.4, curl1: -.55 + k * .5, rad0: .07 + k * .05, rad1: .09 + k * .1, r0: .02 + k * .1, z0: .1 - k * .16, b: .4, pk: .6, p: 3.6, q: .7, nu: 6, nv: 4, light: .75 + k * .3 }) }
    for (let i = 0; i < 5; i++) add({ az: i / 5 * TAU + .3, ring: 1, c0: .16, c1: 2.1, len: .52, wid: .16, curl0: -.3, curl1: .5, rad0: .25, rad1: .3, r0: .06, z0: -.08, b: .7, pk: .3, p: 2, q: 1, nu: 6, nv: 4, tex: green('#2c5a34', '#8fbf62') })
    const reach = kind === 'lily' ? 1.42 : 1.22
    return { kind, color, petals: out, reach }
  }
  const TR = new Float32Array(40), TZ = new Float32Array(40), TA = new Float32Array(40)
  const drawFlower = (f, view, target) => {
    begin(view.size, { ...view, scale: .5 / f.reach / 1.12 })
    const open = view.open, fine = view.size > 400 ? 1.6 : 1
    for (const p of f.petals) {
      const k = p.still ? smooth(open) : smooth(clamp(open * 1.45 - (1 - p.ring) * .45)), tilt = mix(p.c0, p.c1, k), curl = mix(p.curl0, p.curl1, k), lip = p.lip * k, rad = mix(p.rad0, p.rad1, k), len = p.len * mix(.8, 1, k), wid = p.wid * mix(.86, 1, k)
      const nu = Math.round(p.nu * (p.still ? 1 : fine)), nv = Math.round(p.nv * (p.still ? 1 : fine)); let R = p.r0, H = p.z0
      for (let i = 0; i <= nu; i++) { const u = i / nu, th = tilt + curl * u + lip * Math.max(0, u - .7) ** 2 * 11; TR[i] = R; TZ[i] = H; TA[i] = th; R += Math.sin(th) * len / nu; H += Math.cos(th) * len / nu }
      const ca = Math.cos(p.az), sa = Math.sin(p.az), inner = 1 - p.ring
      CUT = p.cut === undefined ? p.cut = cutOf(p) : p.cut
      sheet(nu, nv, (u, v, P) => {
        const i = Math.round(u * nu), x = wid * Math.max(.004, wide(u, p)) * v, b = clamp(x / rad, -2.6, 2.6), lat = rad * Math.sin(b), inn = rad * (1 - Math.cos(b)) + p.ruf * Math.sin(v * 5.5 + p.ph) * u * u + p.ruf * .6 * Math.sin(v * 11 + p.ph * 2) * u * u * u
        const r = TR[i] - Math.cos(TA[i]) * inn, h = TZ[i] + Math.sin(TA[i]) * inn
        P[0] = r * ca - lat * sa; P[2] = r * sa + lat * ca; P[1] = h
      }, { tex: p.tex, light: p.light, sheen: p.sheen, ao: p.still || p.stamen ? null : u => mix(.66, 1, smooth(u / (.55 + inner * .3))) })
    }
    CUT = null
    return finish(target, .16)
  }
  const leaf = (seed, size = 220, dark = 0) => { const r = rng(seed), bend = .5 + r() * .7, tw = (r() - .5) * .9; begin(size, { pitch: .15, yaw: (r() - .5) * .9, scale: .46, oy: .97 }); sheet(16, 8, (u, v, P) => { const w = .34 * Math.sin(Math.pow(u, .75) * Math.PI) * (1 - u * .2) + .008, a = bend * u, t = tw * u; P[0] = v * w * Math.cos(t) + Math.sin(u * 2) * .06; P[1] = Math.sin(a) / bend * 1.95; P[2] = (1 - Math.cos(a)) / bend * 1.6 + Math.abs(v) * w * .55 + v * w * Math.sin(t) }, { tex: dark ? green('#123029', '#3f7a58') : green('#1d4a38', '#7fb06a'), sheen: .16 }); return finish(null, .2) }
  const petal = (color, seed, size = 160) => { const r = rng(seed); begin(size, { pitch: .7, yaw: r() * 2 - 1, spin: r() * 6, scale: .42 }); CUT = cutOf({ p: 6, q: .5 }); sheet(10, 8, (u, v, P) => { const w = .5 * wide(u, { b: .3, pk: .65, p: 6, q: .5 }); P[0] = v * w; P[1] = u * 1.4 - .7; P[2] = v * v * w * .7 + Math.sin(u * 2.6) * .3 }, { tex: petalTex(color, 'rose') }); CUT = null; return finish(null, .2) }

  /* ---------- stems: a round, lit stalk with the leaves that belong to each flower ---------- */
  const stalkTex = k => once('st' + k, () => { const top = hex(k === 'rose' ? '#8a5a45' : '#86ad5c'), A = hex('#4f8a4c'), B = hex('#1f5240'); return texture((u, v) => { const n = Math.sin(v * 21 + Math.sin(u * 40) * .4) * .06 + Math.sin(u * 190 + v * 9) * .025, q = smooth(u / .3); return A.map((x, i) => mix(mix(top[i], x, q), B[i], smooth((u - .35) / .65)) * (1 + n)) }) })
  const leafTex = (a, b, c) => once('lf' + a, () => { const A = hex(a), B = hex(b), C = hex(c); return texture((u, v) => { const e = Math.abs(v), side = Math.pow(.5 + .5 * Math.sin((u * 13 - e * 3.4) * TAU * .5), 14) * (1 - e * .7), rib = Math.exp(-v * v * 420), blot = Math.sin(u * 31 + v * 17) * Math.sin(v * 23 - u * 19) * .05; return A.map((x, i) => mix(mix(x, B[i], u * .55 + e * .35 + blot), C[i], Math.min(1, rib * .75 + side * .38))) }) })
  const toothed = (teeth, pk = .42, tip = 1.25) => once('tooth' + teeth + pk + tip, () => Float32Array.from({ length: 512 }, (_, i) => { const u = Math.min(1, i / 508), w = Math.pow(Math.sin(Math.pow(u, Math.log(.5) / Math.log(pk)) * Math.PI), .8) * Math.pow(1 - u * .35, tip - 1); return 31.5 * w * (teeth ? .86 + .14 * ((u * teeth) % 1) : 1) + .25 }))
  const tube = (c, r, tex, o = {}) => sheet(o.nu || 40, 12, (u, v, P) => { const q = c(u), a = v * Math.PI, R = r(u); P[0] = q[0] + Math.cos(a) * R; P[1] = q[1]; P[2] = q[2] + Math.sin(a) * R }, { tex, sheen: .3, ...o })
  const blade = (at, side, o) => { // a leaf that leaves the stalk, arches and droops
    const n = 22, pts = []; let x = at[0], y = at[1], z = at[2]; for (let i = 0; i <= n; i++) { const u = i / n, th = o.t0 + (o.t1 - o.t0) * u; pts.push([x, y, z, th]); x += side * Math.sin(th) * o.len / n; y += Math.cos(th) * o.len / n; z += (o.out ?? .3) * o.len / n * (1 - u * 1.2) }
    CUT = toothed(o.teeth || 0, o.pk, o.tip); sheet(n, 12, (u, v, P) => { const q = pts[Math.round(u * n)], w = o.wid * v, tx = side * Math.sin(q[3]), ty = Math.cos(q[3]), wave = Math.sin(u * 9 + v * 2) * .02 * o.len; P[0] = q[0] - ty * w * .86; P[1] = q[1] + tx * w * .86; P[2] = q[2] + Math.abs(w) * .55 + w * side * .35 + wave }, { tex: o.tex, sheen: .2, light: o.light || 1 }); CUT = null
  }
  const STEM = 3.1
  const stem = (kind, size = 900, bare = 0) => {
    begin(size, { pitch: 0, yaw: 0, scale: 1 / (STEM + .25), oy: .03, far: 40 })
    const c = u => [.09 * Math.sin(u * Math.PI) + .02 * Math.sin(u * 9), -u * STEM, 0], thick = { tulip: .062, lily: .05, poppy: .036, daisy: .042, rose: .05, peony: .054, dahlia: .05 }[kind] || .05
    tube(c, u => thick * (1.12 - .3 * smooth(u * 3) + .22 * u) * (1 + .1 * Math.exp(-(((u - .42) * 30) ** 2)) + .1 * Math.exp(-(((u - .7) * 30) ** 2))), stalkTex(kind))
    if (!bare) {
      const G1 = leafTex('#1f4f38', '#5f9150', '#b9d48c'), G2 = leafTex('#24564a', '#6fa287', '#c8e2bd'), G3 = leafTex('#285a34', '#7aa84e', '#d2e59a'), at = u => c(u)
      if (kind === 'rose') {
        for (const [u, s] of [[.27, -.4], [.5, .3], [.62, -.2], [.8, .5]]) { const q = c(u), d = Math.sign(s); sheet(5, 8, (t, v, P) => { const a = v * Math.PI, r = .034 * (1 - t) ** 1.4; P[0] = q[0] + d * (thick * .7 + t * .1); P[1] = q[1] + Math.sin(a) * r * 1.5 - t * .03; P[2] = q[2] + .02 + Math.cos(a) * r }, { tex: plain('#5f8a4c', '#b0523f'), sheen: .25 }) }
        for (const [u, s, k] of [[.4, 1, 1], [.66, -1, 1.12]]) { const q = at(u), L = .42 * k; tube(t => [q[0] + s * t * L * .82, q[1] + t * L * .5 - t * t * .06, q[2] + t * .1], () => .016, stalkTex('x'), { nu: 10 }); const e = f => [q[0] + s * f * L * .82, q[1] + f * L * .5 - f * f * .06, q[2] + f * .1]; blade(e(.55), s, { len: .46 * k, wid: .15 * k, t0: .1, t1: .5, teeth: 15, tex: G1, out: .25 }); blade(e(.6), s, { len: .46 * k, wid: .15 * k, t0: 2.1, t1: 2.7, teeth: 15, tex: G1, out: .35, light: .9 }); blade(e(1), s, { len: .62 * k, wid: .2 * k, t0: 1, t1: 1.75, teeth: 19, tex: G1, out: .3 }) }
      } else if (kind === 'tulip') { blade(at(.95), 1, { len: 1.95, wid: .19, t0: .12, t1: .75, pk: .4, tex: G2, out: .16 }); blade(at(.97), -1, { len: 1.6, wid: .2, t0: .2, t1: 1.1, pk: .4, tex: G2, out: .26 }) }
      else if (kind === 'lily') for (let i = 0; i < 9; i++) blade(at(.24 + i * .075), i % 2 ? 1 : -1, { len: .5 + i * .035, wid: .06 + i * .003, t0: .7, t1: 1.7, pk: .36, tex: G3, out: i % 3 ? .4 : -.2, light: i % 3 ? 1 : .8 })
      else { const wd = { peony: .19, dahlia: .2, poppy: .13, daisy: .11 }[kind] || .16, te = { poppy: 9, daisy: 8, dahlia: 13, peony: 0 }[kind] || 0; blade(at(.36), 1, { len: .66, wid: wd, t0: .7, t1: 1.6, teeth: te, tex: G1, out: .35 }); blade(at(.52), -1, { len: .82, wid: wd * 1.15, t0: .75, t1: 1.75, teeth: te, tex: G1, out: .35 }); blade(at(.74), 1, { len: .86, wid: wd * 1.2, t0: .7, t1: 1.6, teeth: te, tex: G1, out: .2, light: .92 }) }
    }
    return finish(null, .12)
  }

  /* ---------- wrapping: bouquet units, stems meet at y = -1.9 ---------- */
  // name, paper at the tie, paper at the rim, tissue inside
  const PAPERS = { dusk: ['Dusk', '#c0719c', '#ffbdb4', '#f6dbd8'], cream: ['Cream', '#b8977f', '#f6e2cb', '#f4eadc'], night: ['Night', '#262b60', '#6f7cc9', '#d5dcff'], rose: ['Rose', '#a8405f', '#f5a7b6', '#f8dcde'], moss: ['Moss', '#39654f', '#a9c998', '#e6ebd0'] }
  const paperView = size => ({ size, pitch: 0, yaw: 0, scale: 1 / 5.4, oy: .455, far: 9 })
  const tri1 = x => { x = ((x % 1) + 1) % 1; const y = 1 - 4 * Math.abs(x - .5); return y * (1.25 - .25 * y * y) } // a crisp fold
  const outer = p => once('po' + p[1], () => { const A = hex(p[1]), B = hex(p[2]), r = rng(7), n = Float32Array.from({ length: TW * TH }, r); return texture((u, v) => { const g = 1 + (n[(u * 127 | 0) * TW + ((v + 1) * 31 | 0)] - .5) * .035, e = Math.max(smooth((u - .982) / .012), smooth((v - .965) / .02)) * .55, l = Math.exp(-(((u - .925) / .007) ** 2)) * .5; return A.map((x, i) => mix(mix(x, B[i], smooth(u * 1.15)), 255, Math.min(.7, e + l)) * g) }) })
  const tissue = p => once('pt' + p[3], () => { const B = hex(p[3]), A = hex(p[2]); return texture((u, v) => { const g = 1 + Math.sin(v * 46 + Math.sin(u * 11) * 2) * .025 + Math.sin(v * 91 + u * 13) * .015; return A.map((x, i) => mix(x, B[i], .35 + .65 * smooth(u * 1.5)) * g) }) })
  const paper = (color, open, side, size, target) => {
    const p = PAPERS[color] || PAPERS.dusk, w = smooth(open), O = outer(p), T = tissue(p); begin(size, paperView(size))
    const wrap = (a0, a1, tall, dr, tex, o = {}) => sheet(30, 84, (u, v, P) => {
      const q = (v + 1) / 2, a = mix(a0, a1, q), H = tall(a, q) + (o.ruffle ? (Math.sin(a * 17) * .045 + Math.sin(a * 31 + 1) * .03) * smooth(u * 3 - 2) : 0), s = u * H / 2.95, fine = tri1(a * 4.2), wide = tri1(a * 1.45 + .2)
      const ro = .125 + dr * smooth(u * 5) + 1.4 * Math.pow(s, .84) + fine * .022 * Math.max(0, 1 - s) * smooth(s * 6 + .4) + wide * .085 * s, yo = -1.9 + H * u
      const n = Math.min(1, u / .84), tuft = Math.max(0, (u - .84) / .16), rc = .125 + dr * .7 * smooth(u * 5) + Math.pow(Math.max(0, Math.sin(Math.pow(n, .8) * Math.PI)), .85) * 1.1 * (1 + .035 * fine + .05 * wide) + Math.pow(tuft, .8) * .34 * (1 + .35 * fine), yc = -1.9 + 3.55 * u + tuft * .1 * wide, aa = a + (1 - w) * smooth((u - .5) / .4) * 1.1
      const R = mix(rc, ro, w); P[0] = Math.cos(aa) * R; P[1] = mix(yc, yo, w); P[2] = Math.sin(aa) * R * .7
    }, { tex, sheen: .12, light: o.light || 1, ao: u => mix(.7, 1, smooth(u * 2.4)) })
    const skirt = (a0, a1, L, dr, tex, light) => sheet(14, 84, (u, v, P) => { const a = mix(a0, a1, (v + 1) / 2), f = tri1(a * 2.23), g = tri1(a * 4.2 + .3), R = .125 + dr * u + .46 * Math.pow(u, 1.15) + (f * .075 * u + g * .018) * smooth(u * 4 + .3); P[0] = Math.cos(a) * R; P[1] = -1.9 - L * u + Math.abs(Math.cos(a)) * .05 * u + f * .02 * u; P[2] = Math.sin(a) * R * .7 }, { tex, sheen: .1, light, ao: u => mix(.55, 1, smooth(u * 2)) })
    const right = (a, q) => mix(2.42, .98, smooth(q * 1.02)), left = right, PI = Math.PI
    if (side) {
      wrap(PI + .2, -.2, a => { const x = (a + .2) / (PI + .4); return 1.12 + 1.25 * Math.pow(Math.abs(x - .5) * 2, 1.7) + .1 }, -.07, T, { ruffle: 1, light: .88 })
      wrap(PI + .22, .98, left, 0, O, { light: 1.02 }); wrap(-.22, PI - .98, right, .055, O)
      skirt(PI + .1, -.1, .84, -.03, T, .95); skirt(PI + .1, -.1, .74, .02, O, 1)
    } else {
      wrap(PI - .22, TAU + .22, (a, q) => 2.45 + .42 * Math.sin(q * PI), .02, O, { light: .8 }); wrap(PI - .25, TAU + .25, (a, q) => 2.5 + .56 * Math.sin(q * PI), -.07, T, { ruffle: 1, light: .72 })
      skirt(PI, TAU, .8, 0, T, .62)
      const r = rng(3); for (let i = 0; i < 9; i++) { const a = r() * TAU, R = .05 + r() * .17, L = .84 + r() * .12; tube(u => [Math.cos(a) * mix(.05, R, u), -1.85 - L * u, Math.sin(a) * mix(.03, R * .6, u)], () => .027, stalkTex('x'), { nu: 6, light: .9 }) }
    }
    return finish(target, .16)
  }
  const bow = (color, size, target) => {
    const c = COLORS[color] || COLORS.ember, tex = once('b' + color, () => { const A = hex(c[1]), B = hex(c[2]), C = hex(c[3]); return texture((u, v) => { const g = Math.sin(v * 70) * .012 + Math.sin(u * 300) * .008, s = Math.exp(-(((v - .25) / .3) ** 2)) * .2, e = smooth((Math.abs(v) - .88) / .05) * .18; return A.map((x, i) => mix(mix(x, B[i], .82), C[i], s + e) * (1 + g)) }) }), o = { tex, sheen: .42, light: 1 }
    begin(size, { ...paperView(size), scale: 1 / 2.4, oy: -.33 })
    sheet(4, 30, (u, v, P) => { const a = v * Math.PI, r = 1 + .05 * Math.sin(u * 13); P[0] = Math.cos(a) * .185 * r; P[1] = -2 + u * .2; P[2] = Math.sin(a) * .16 * r }, o)
    const loop = (s, len, lift, width, z0) => sheet(38, 16, (u, v, P) => { const q = Math.sin(u * Math.PI), y = Math.sin(u * TAU) * .2 * len + q * lift, wd = width * (.34 + .66 * Math.pow(q, .7)), pl = Math.sin(v * 8 + u * 2) * .02 * (1 - q * .8); P[0] = s * (.03 + .66 * len * Math.pow(q, .82)) + s * Math.abs(v) * -.02 * q; P[1] = -1.9 + y + v * wd * .72; P[2] = z0 + q * .12 + v * wd * (u < .5 ? -.75 : .75) + pl }, o)
    for (const s of [-1, 1]) {
      sheet(34, 12, (u, v, P) => { const wd = .06 + .06 * smooth(u * 2.5); P[0] = s * (.04 + .1 * u + .3 * u * u + .06 * Math.sin(u * 6.5)) + v * wd; P[1] = -1.93 - .84 * u + smooth((u - .88) / .12) * -Math.abs(v) * .09 - s * v * .05; P[2] = .25 + .08 * Math.sin(u * 7 + s) + v * .07 * Math.cos(u * 6.5 + s) + Math.sin(v * 7) * .012 * (1 - u) }, { ...o, light: .94 })
      loop(s, .72, -.12, .1, .16); loop(s, 1, .16, .15, .25)
    }
    sheet(14, 22, (u, v, P) => { const b = v * Math.PI, y = u * 2 - 1, r = Math.pow(1 - y ** 4 * .75, .5); P[0] = Math.cos(b) * .098 * r * (1 + .1 * y * y); P[1] = -1.9 + y * .105; P[2] = .3 + Math.sin(b) * .1 * r + Math.sin(P[0] * 60 + y * 2) * .007 }, o)
    return finish(target, .08)
  }

  /* ---------- soft focus: shrink in steps and grow again, which every browser can do ---------- */
  const steps = []
  const soften = (src, small, target, size = 160) => {
    const ratio = src.height / src.width, sizes = []; for (let s = size; s >= small; s = s / 2) sizes.push(Math.round(s))
    let last = src; const put = (i, w, from) => { const c = steps[i] ||= canvas(8), h = Math.max(1, Math.round(w * ratio)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h); return c }
    let i = 0; for (const s of sizes) last = put(i++, s, last); for (const s of sizes.slice(1, -1).reverse()) last = put(i++, s, last)
    const h = Math.round(size * ratio), c = target || canvas(size, h); if (c.width !== size || c.height !== h) { c.width = size; c.height = h }
    const g = c.getContext('2d'); g.clearRect(0, 0, size, h); g.drawImage(last, 0, 0, size, h); return c
  }
  // real blur by any amount: shrink to `small` dots across, then grow once
  const pool = []
  const blur = (src, small, target) => {
    const ratio = src.height / src.width; let s = src.width, last = src, i = 0; const box = (n, k) => { const c = pool[k] ||= canvas(8), h = Math.max(1, Math.round(n * ratio)); if (c.width !== n || c.height !== h) { c.width = n; c.height = h } const g = c.getContext('2d'); g.clearRect(0, 0, n, h); g.imageSmoothingQuality = 'high'; g.drawImage(last, 0, 0, n, h); return c }
    small = Math.max(5, Math.round(small)); while (s / 2 > small) { s = Math.round(s / 2); last = box(s, i++) } last = box(small, i++)
    const n = small * 2, h = Math.max(1, Math.round(n * ratio)), c = target || canvas(8); if (c.width !== n || c.height !== h) { c.width = n; c.height = h } const g = c.getContext('2d'); g.clearRect(0, 0, n, h); g.imageSmoothingQuality = 'high'; g.drawImage(last, 0, 0, n, h); return c
  }
  return { STEM, stem, blur, TAU, GOLD, clamp, mix, smooth, hash, rng, hex, canvas, COLORS, KINDS, PAPERS, flower, drawFlower, leaf, petal, paper, bow, soften }
})()
