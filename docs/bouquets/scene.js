/* Scene: one canvas that shows either the wrapped bouquet or the garden, with depth blur and glow. */
const Scene = (() => {
  const F = Flora, { clamp, mix, smooth, hash, rng, canvas, TAU } = F
  const cv = document.getElementById('scene'), g = cv.getContext('2d', { alpha: false })
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? .15 : 1
  let w = 1, h = 1, dpr = 1, Q = 1, t = 0, mode = 'bouquet', area = { x: 0, y: 0, w: 1, h: 1 }, goal = area, snap = true
  let list = [], focus = -1, fk = 0, spinX = 0, spinY = 0, turn = false, vX = 0, mx = 0, my = 0, yaw = 0, onTap = () => {}, onMove = () => {}
  let look = { paper: 'dusk', ribbon: 'ember' }, wrap = 1, wrapGoal = 1, burst = 0, bowK = 1, unwrapAt = -99
  const cam = { x: 0, y: 1.3, z: 0, vx: 0 }, camGoal = { x: 0, z: 0 }
  const lerp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))

  const size = () => {
    const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2), cap = Math.sqrt(2.4e6 / (W * H * d * d)); dpr = d * Math.min(1, cap) * Q
    w = cv.width = Math.max(2, Math.round(W * dpr)); h = cv.height = Math.max(2, Math.round(H * dpr)); snap = true
  }
  /* ---------- things painted once ---------- */
  const glowDot = (c, soft) => { const s = canvas(64), x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); if (soft) { r.addColorStop(0, c + 'ff'); r.addColorStop(.15, c + 'aa'); r.addColorStop(.45, c + '2e'); r.addColorStop(1, c + '00') } else { r.addColorStop(0, c + '66'); r.addColorStop(.78, c + '7a'); r.addColorStop(.9, c + 'a8'); r.addColorStop(1, c + '00') } x.fillStyle = r; x.fillRect(0, 0, 64, 64); return s }
  const disc = {}, dot = {}, D = c => disc[c] ||= glowDot(c), G = c => dot[c] ||= glowDot(c, 1)
  const leaves = [0, 1, 2, 3].map(i => F.leaf(i + 1, 240, i % 2))
  const sprig = (() => { const c = canvas(180), x = c.getContext('2d'), r = rng(5); x.lineCap = 'round'; for (let i = 0; i < 17; i++) { const a = (r() - .5) * 1.5, l = 70 + r() * 95, ex = 90 + Math.sin(a) * l * .9, ey = 176 - Math.cos(a) * l; x.strokeStyle = '#6d9a72'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(90, 178); x.quadraticCurveTo(90 + Math.sin(a) * l * .25, 176 - l * .5, ex, ey); x.stroke(); for (let k = 0; k < 4; k++) { const px = ex + (r() - .5) * 17, py = ey + (r() - .5) * 17, s = 3 + r() * 3.4, q = x.createRadialGradient(px - s * .3, py - s * .4, 0, px, py, s); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#fbeaf5'); q.addColorStop(1, '#c7a9d0'); x.fillStyle = q; x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill() } } return c })()
  const drift = ['blush', 'ember', 'snow'].map((c, i) => F.soften(F.petal(c, i + 3), 24, null, 96))
  /* grass: three long strips of a thousand blades each, that join up end to end */
  const GW = 1280, GH = 330, GM = 96
  const strip = n => {
    const c = canvas(GW + GM * 2, GH), x = c.getContext('2d'), r = rng(n * 17 + 5), hexes = [['#143a3b', '#1d4d47', '#2b6150'], ['#16403d', '#265b4a', '#47795a'], ['#1a4640', '#326b4e', '#7da068']]
    const base = x.createLinearGradient(0, GH * .62, 0, GH); base.addColorStop(0, '#17403f00'); base.addColorStop(.7, '#153a3bd0'); base.addColorStop(1, '#133437')
    const ph = [r() * 9, r() * 9, r() * 9], clump = b => { const u = b / GW * TAU; return .74 + .15 * Math.sin(u * 2 + ph[0]) + .1 * Math.sin(u * 5 + ph[1]) + .08 * Math.sin(u * 11 + ph[2]) }
    for (let L = 0; L < 3; L++) {
      const pal = hexes[L], tints = Array.from({ length: 5 }, (_, i) => { const q = x.createLinearGradient(0, GH, 0, GH * (.12 + L * .13)); q.addColorStop(0, pal[0]); q.addColorStop(.5, pal[1]); q.addColorStop(.86, pal[2]); q.addColorStop(1, ['#e7a284', '#c9b67a', pal[2], '#a9c07c', '#d98f86'][i]); return q })
      for (let i = 0; i < 430; i++) {
        const bx = r() * GW, l = GH * (.86 - L * .14) * (.34 + .66 * Math.sqrt(r())) * clump(bx), lean = (r() - .42) * l * .62, droop = r() * r() * l * .22, wd = 1.5 + r() * 2.3 + L * .3, tint = tints[r() * 5 | 0], lit = r() < .3
        for (const o of [0, GW, -GW]) { const X = bx + o + GM; if (X < -160 || X > GW + GM * 2 + 160) continue
          const tx = X + lean, ty = GH - l + droop, mx = X + lean * .22, my = GH - l * .62
          x.fillStyle = tint; x.beginPath(); x.moveTo(X - wd, GH); x.quadraticCurveTo(mx - wd * .9, my, tx, ty); x.quadraticCurveTo(mx + wd * .9, my + 4, X + wd, GH); x.fill()
          if (lit) { x.strokeStyle = 'rgba(255,205,170,.32)'; x.lineWidth = .9; x.beginPath(); x.moveTo((X + mx) / 2 + wd * .4, (GH + my) / 2); x.quadraticCurveTo(mx + wd * .5, my, tx, ty); x.stroke() } }
      }
      x.fillStyle = base; x.globalAlpha = .3; x.fillRect(0, 0, c.width, GH); x.globalAlpha = 1
      if (L === 1) for (let i = 0; i < 8; i++) { const bx = r() * GW, l = GH * (.5 + r() * .42), lean = (r() - .5) * 60, flower = n !== 1 && i % 3 === 0, col = ['#ffd9e4', '#fff1c9', '#d9c4ff'][r() * 3 | 0]; for (const o of [0, GW, -GW]) { const X = bx + o + GM, tx = X + lean, ty = GH - l; x.strokeStyle = '#7f9a68'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X, GH); x.quadraticCurveTo(X + lean * .2, GH - l * .6, tx, ty); x.stroke(); if (flower) { for (let k = 0; k < 6; k++) { x.fillStyle = col; x.beginPath(); x.ellipse(tx + Math.cos(k * 1.047) * 4.6, ty + Math.sin(k * 1.047) * 3.4, 4, 2.6, k * 1.047, 0, TAU); x.fill() } x.fillStyle = '#e8a63c'; x.beginPath(); x.arc(tx, ty, 2.4, 0, TAU); x.fill() } else for (let k = 0; k < 9; k++) { x.fillStyle = k % 2 ? '#d9b183' : '#b98f6c'; x.beginPath(); x.ellipse(tx - lean * k * .016 + (k % 2 ? 2 : -2), ty + k * 4.6, 1.7, 3.9, lean * .008 + (k % 2 ? .4 : -.4), 0, TAU); x.fill() } } }
    }
    x.fillStyle = base; x.fillRect(0, 0, c.width, GH); return c
  }
  let strips; const stripBlur = new Map()
  const PAD = 1.3, grassAt = (n, step) => { strips ||= [0, 1, 2].map(i => { const s = strip(i), c = canvas(s.width, Math.round(GH * PAD)), x = c.getContext('2d'); x.fillStyle = '#133437'; x.fillRect(0, GH - 1, c.width, GH); x.drawImage(s, 0, 0); return c }); // more ground below, so blur never thins out the foot of a row
    if (!step) return strips[n]; const k = n + ':' + step; if (!stripBlur.has(k)) stripBlur.set(k, F.blur(strips[n], (GW + GM * 2) / (GH * amount(step) * 1.5))); return stripBlur.get(k) }
  // how much blur, in steps small enough not to be seen; the number is a share of the picture's height
  const stepOf = share => share < .006 ? 0 : Math.min(22, 1 + Math.round(Math.log2(share / .006) * 3)), amount = step => .006 * Math.pow(2, (step - 1) / 3)
  let backB, backKey = '', backG
  const paintBack = () => {
    const p = F.PAPERS[look.paper] || F.PAPERS.dusk, key = look.paper; if (key === backKey) return; backKey = key
    const c = canvas(320, 200), x = c.getContext('2d'); x.fillStyle = '#17112c'; x.fillRect(0, 0, 320, 200)
    for (const [cx, cy, r, col, a] of [[230, 70, 190, p[1], 'c0'], [70, 170, 170, '#8b3a5e', '80'], [300, 190, 150, '#c9624f', '88'], [40, 20, 130, '#2d2a6b', 'b0']]) { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, col + a); q.addColorStop(1, col + '00'); x.fillStyle = q; x.fillRect(0, 0, 320, 200) }
    backB = c
  }
  const paintSky = () => {
    const c = canvas(640, 360), x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 360); for (const [a, k] of [[0, '#100d29'], [.3, '#2b1d54'], [.58, '#653472'], [.82, '#b9606f'], [1, '#e89a78']]) q.addColorStop(a, k); x.fillStyle = q; x.fillRect(0, 0, 640, 360)
    const s = x.createRadialGradient(410, 380, 0, 410, 380, 330); s.addColorStop(0, '#ffdba8b0'); s.addColorStop(.35, '#ffa98048'); s.addColorStop(1, '#ff9f7d00'); x.fillStyle = s; x.fillRect(0, 0, 640, 360)
    const r = rng(9); for (let i = 0; i < 90; i++) { x.globalAlpha = r() * .7; x.fillStyle = '#fff'; const z = .5 + r() * .8; x.fillRect(r() * 640, r() * r() * 190, z, z) } x.globalAlpha = 1
    const cl = canvas(640, 360), y = cl.getContext('2d'); for (let i = 0; i < 26; i++) { const cx = r() * 640, cy = 120 + r() * 190, a = 60 + r() * 120; const m = y.createRadialGradient(cx, cy, 0, cx, cy, a); m.addColorStop(0, r() < .5 ? '#ffb59a2e' : '#8f5aa838'); m.addColorStop(1, '#0000'); y.save(); y.translate(cx, cy); y.scale(1, .13); y.translate(-cx, -cy); y.fillStyle = m; y.fillRect(cx - a, cy - a, a * 2, a * 2); y.restore() } x.drawImage(cl, 0, 0)
    backG = c
  }; paintSky()
  const hills = [['#8a4a7c', 52, 3], ['#573366', 34, 8]].map(([c, a, s]) => { const k = canvas(1024, 120), x = k.getContext('2d'); x.fillStyle = c; x.beginPath(); x.moveTo(0, 120); for (let i = 0; i <= 1024; i += 8) { const u = i / 1024 * TAU; x.lineTo(i, 62 - a * (.5 * Math.sin(u * 2 + s) + .32 * Math.sin(u * 5 + s * 2) + .1 * Math.sin(u * 13))) } x.lineTo(1024, 120); x.fill(); return F.soften(k, 256, null, 1024) })

  /* ---------- making the 3D pictures, a couple per frame ---------- */
  const SIZES = [130, 190, 260, 340, 440, 560, 760, 1100]
  let jobs = []
  const wantFlower = (o, v, px, first = 0, sharp = 1) => {
    const live = SIZES.find(s => s >= Math.min(560, px * .92)) || 560, k = o.k, e = !k ? 1e3 : (Math.abs(k.yaw - v.yaw) + Math.abs(k.pitch - v.pitch) + Math.abs(k.spin - v.spin)) * 50 + Math.abs(k.open - v.open) * 70 + (k.size < live ? 2 : 0)
    const draw = size => () => { v.size = size; o.cv = F.drawFlower(o.f, v, o.cv); o.k = v; o.v = (o.v || 0) + 1 }
    if (e > 1) { o.rest = 0; jobs.push({ e: e + first, f: draw(live) }) }
    else if (sharp && ++o.rest > 9) { const s = SIZES.find(s => s >= px * 1.6) || 1100; if (k.size < s || (e > .15 && o.rest === 12)) jobs.push({ e: 1.1, f: draw(Math.max(s, k.size)) }) }
  }
  const work = () => { jobs.sort((a, b) => b.e - a.e); const s = performance.now(); let n = 0; for (const j of jobs) { j.f(); const u = performance.now() - s; if (++n >= 4 || u > 5 || (n >= 2 && u === 0)) break } jobs = [] }
  // big pictures are shrunk once to about the size they are shown at, not again in every frame
  const fits = new WeakMap(), fit = (c, d, v = 0) => { if (c.width < d * 1.18) return c; const n = Math.min(c.width, Math.ceil(Math.pow(1.09, Math.ceil(Math.log(d) / Math.log(1.09))))), f = fits.get(c); if (f && f.n === n && f.v === v) return f.c; const o = f?.c || canvas(n); if (o.width !== n) o.width = o.height = n; const x = o.getContext('2d'); x.clearRect(0, 0, n, n); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, n, n); fits.set(c, { n, v, c: o }); return o }
  const blurred = (o, share, d) => { const s = stepOf(share); if (!s) return fit(o.cv, d, o.v); o.bl ||= new Map(); if (o.blv !== o.v) { o.bl.clear(); o.blv = o.v } if (!o.bl.has(s)) { if (o.bl.size > 3) o.bl.clear(); o.bl.set(s, F.blur(o.cv, 1 / (amount(s) * 1.5))) } return o.bl.get(s) }
  const put = (o, x, y, d, px = 0, rot = 0) => { if (!o.cv) return; const c = blurred(o, px / d, d); if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(c, -d / 2, -d / 2, d, d); g.restore() } else g.drawImage(c, x - d / 2, y - d / 2, d, d) }
  // stems: one picture for each kind of flower, hung from the flower
  const stalks = new Map(), stalk = (kind, how = '') => { const k = kind + how; if (!stalks.has(k)) { const c = F.stem(kind, how ? 1400 : 700, how === 'bare'); if (how === 'big') { const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, c.height); q.addColorStop(.5, '#0000'); q.addColorStop(.93, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = q; x.fillRect(0, 0, c.width, c.height) } stalks.set(k, { cv: c, v: 1 }) } return stalks.get(k) }
  const hang = (o, x0, y0, x1, y1, unit, px = 0) => { const L = Math.hypot(x1 - x0, y1 - y0), H = L * (F.STEM + .25) / F.STEM, W = unit * (F.STEM + .25), c = blurred(o, px / W, Math.max(W, H)); g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); g.drawImage(c, -W / 2, -H * .03, W, H); g.restore() }
  /* paper: a run of pictures from closed to open */
  const FR = 18; let sheets = [], sheetKey = '', bow = null, bowKey = ''
  const wantPaper = all => {
    if (sheetKey !== look.paper) { sheetKey = look.paper; const old = sheets; sheets = []; for (const s of [0, 1]) if (old[(FR - 1) * 2 + s]) sheets[(FR - 1) * 2 + s] = Object.assign(old[(FR - 1) * 2 + s], { stale: 1 }) }
    const at = Math.round(wrap * (FR - 1))
    for (let i = 0; i < FR; i++) for (const s of [0, 1]) { const c = sheets[i * 2 + s]; if ((!c || c.stale) && (all || i === FR - 1)) jobs.push({ e: i === at || (i === FR - 1 && !all) ? 900 : 1.5 + .01 * i, f: () => { sheets[i * 2 + s] = F.paper(look.paper, i / (FR - 1), s, i === FR - 1 || !i ? 1100 : 560) } }) }
    if (bowKey !== look.ribbon) jobs.push({ e: 950, f: () => { bow = F.bow(look.ribbon, 900); bowKey = look.ribbon } })
  }
  const paper = (side, x, y, U) => { const k = wrap * (FR - 1), a = Math.floor(k), near = i => { for (let d = 0; d < FR; d++) { const c = sheets[(i + d) * 2 + side] || sheets[(i - d) * 2 + side]; if (c) return c } }, d = U * 5.4, p = c => c && g.drawImage(fit(c, d), x - d * .5, y - d * .455, d, d), al = g.globalAlpha; p(near(a)); if (k - a > .02) { g.globalAlpha = al * (k - a); p(near(Math.min(FR - 1, a + 1))); g.globalAlpha = al } }

  /* ---------- glow over the whole picture ---------- */
  const b1 = canvas(8), b2 = canvas(8), b3 = canvas(8)
  const bloom = k => {
    const bw = Math.max(8, w >> 3), bh = Math.max(8, h >> 3); if (b1.width !== bw || b1.height !== bh) { b1.width = bw; b1.height = bh; b2.width = bw >> 1; b2.height = bh >> 1; b3.width = bw >> 2; b3.height = bh >> 2 }
    const x = b1.getContext('2d'), y = b2.getContext('2d'), z = b3.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(cv, 0, 0, bw, bh); x.globalCompositeOperation = 'multiply'; x.drawImage(b1, 0, 0); x.drawImage(b1, 0, 0)
    y.globalCompositeOperation = z.globalCompositeOperation = 'copy'; y.drawImage(b1, 0, 0, b2.width, b2.height); z.drawImage(b2, 0, 0, b3.width, b3.height); y.globalCompositeOperation = 'lighter'; y.globalAlpha = .8; y.drawImage(b3, 0, 0, b2.width, b2.height); y.globalAlpha = 1
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.imageSmoothingQuality = 'high'; g.drawImage(b2, 0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  }
  const light = (c, x, y, r, a) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(G(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  const tint = o => (F.COLORS[o.s.color] || F.COLORS.ember)[2]
  const drawLeaf = (i, x, y, l, rot, sx = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, 1); g.drawImage(leaves[i & 3], -l / 2, -l * .97, l, l); g.restore() }

  const BOKEH = Array.from({ length: 34 }, (_, i) => { const r = rng(i * 7 + 3); return { x: r(), y: r(), z: .3 + r(), s: .008 + r() * r() * .05, c: ['#ffb08c', '#c98bff', '#ff8fb0', '#8ea2ff', '#ffd9a0'][r() * 5 | 0], p: r() * 9 } })
  const FLIES = Array.from({ length: 34 }, (_, i) => { const r = rng(i + 90); return { x: (r() - .5) * 9, y: .2 + r() * 1.7, z: 1.6 + r() * 6, p: r() * 9, q: .5 + r() } })
  const FALL = Array.from({ length: 7 }, (_, i) => { const r = rng(i + 300); return { x: r(), p: r(), s: .05 + r() * .08, v: .018 + r() * .02, q: r() * 9 } })
  let sparks = []

  /* ---------- bouquet ---------- */
  const seat = (i, n) => { if (n === 1) return { x: 0, y: .1, z: .3, s: .74 }; const rf = 1.36 / (1 + .84 * Math.sqrt(n)), R = 1.42 - rf, p = Math.sqrt((i + .5) / n), a = i * F.GOLD + 1.2, q = n === 2 ? .8 : n < 5 ? 1.12 : 1; return { x: p * q * R * Math.cos(a) * 1.02, y: .18 + p * q * R * Math.sin(a) * .92, z: Math.sqrt(Math.max(0, 1 - p * p * .85)) * .7, s: rf * 1.06 } }
  const bouquet = dt => {
    paintBack(); g.drawImage(backB, -w * .05 - mx * w * .02, -h * .05, w * 1.1, h * 1.1)
    const sm = Math.min(w, h); g.globalCompositeOperation = 'lighter'
    for (const b of BOKEH) { const r = b.s * Math.max(w, h) * (.8 + b.z * .5) * (1 + fk * .35), x = ((b.x + Math.sin(t * .05 + b.p) * .03 - mx * .03 * b.z) % 1) * w, y = (b.y + Math.cos(t * .06 + b.p) * .03 - my * .02 * b.z) * h; g.globalAlpha = (.085 + .06 * Math.sin(t * .35 + b.p)) * (1 + fk * .6); g.drawImage(D(b.c), x - r, y - r, r * 2, r * 2) }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    const n = list.length, W = smooth(wrap), U = Math.min(area.w / 3.5, area.h / 4.85), k = smooth(fk), sway = Math.sin(t * .6) * .012 * calm, cx = area.x + area.w / 2 - mx * U * .05, cy = area.y + area.h / 2 - U * .47 + Math.sin(t * .8) * U * .015 * calm
    yaw = lerp(yaw, mx * .38 * (1 - k), 4, dt)
    const all = wrapGoal < 1 || wrap < 1; wantPaper(all)
    const bind = [cx, cy + 1.9 * U]
    light(F.PAPERS[look.paper][2], cx, cy, U * 3.1, .22); if (burst > .01) light('#ffe2b8', cx, cy - U * .4, U * (2.4 + (1 - burst) * 2), burst * .8)
    g.save(); g.translate(bind[0], bind[1]); g.rotate(sway); g.translate(-bind[0], -bind[1]); g.globalAlpha = 1
    paper(0, cx, cy, U)
    const up = smooth(W * 1.5 - .5), foc = list[focus]
    for (const o of list) {
      const i = o.i, q = seat(i, n), sp = snap && !o.cv ? 1e3 : 5; o.x = lerp(o.x ?? q.x * .6, q.x, sp, dt); o.y = lerp(o.y ?? q.y - .5, q.y, sp, dt); o.z = lerp(o.z ?? q.z, q.z, sp, dt); o.sc = lerp(o.sc ?? .15, q.s, sp, dt)
      const since = t - unwrapAt - 1.25 - i * .17, want = wrapGoal < 1 ? .1 : clamp(since / 1.1 + .1, .1, 1); o.op = lerp(o.op ?? .1, want, wrapGoal < 1 ? 5 : 2.6, dt)
      const c = Math.cos(yaw), s = Math.sin(yaw), x = (o.x * c + o.z * s) * mix(.45, 1, up), z = -o.x * s + o.z * c, y = o.y * mix(.5, 1, up) - .75 * (1 - up), pf = 9 / (9 - z)
      o.px = cx + x * U * pf; o.py = cy - y * U * pf + Math.sin(t * 1.1 + i * 1.7) * U * .012 * calm; o.pd = z; o.ps = o.sc * mix(.55, 1, smooth(o.op * 1.2)) * U * pf
      const dy = clamp(o.y * .75 + .3, -.4, .95), v = { yaw: yaw + o.x * .62, pitch: Math.acos(dy), spin: o.h % 6, open: o.op }
      if (o.s.kind === 'tulip') v.pitch *= .72
      o.view = v
    }
    const ord = [...list].sort((a, b) => a.pd - b.pd)
    // green behind the flowers
    const lu = smooth((W - .55) / .45); if (lu > .02) { const R = n < 2 ? .62 : 1.02, m = 11; for (let i = 0; i < m; i++) { const a = -2.45 + 4.9 * i / (m - 1) + yaw * .3, sw = Math.sin(t * .9 + i) * .03 * calm; const x = cx + Math.sin(a) * R * .72 * U * lu, y = cy - (.12 + Math.cos(a) * R * .55) * U + (1 - lu) * U; if (Math.abs(a) < 2 || i % 2) i % 3 === 1 ? (g.save(), g.translate(x, y), g.rotate(a * .8 + sw), g.drawImage(sprig, -.5 * U, -1.04 * U, U, U), g.restore()) : drawLeaf(i, x, y, U * .92, a * .92 + sw, mix(.75, 1, i % 2)) } }
    for (const o of ord) hang(stalk(o.s.kind, 'bare'), o.px, o.py, bind[0] + o.x * .06 * U, bind[1], U * .62)
    const flowers = () => { for (const o of ord) { if (o === foc && fk > .01) continue; const d = o.ps * 2 * o.f.reach * 1.12; wantFlower(o, o.view, d, 0, k < .01); const al = g.globalAlpha; g.globalAlpha = al * .5; const sh = d * 1.02; if (o.v) g.drawImage(shade(), o.px - sh / 2, o.py - sh * .42, sh, sh); g.globalAlpha = al; put(o, o.px, o.py, d, 0, Math.sin(t * .9 + o.i * 2.1) * .022 * calm) } }
    if (W < .94) flowers(); g.globalAlpha = 1; paper(1, cx, cy, U)
    if (W > .8) { g.globalAlpha = clamp((W - .8) / .14); flowers() }
    g.globalAlpha = 1
    if (bow) { const d = U * 2.4 * (1 + bowK * .16 * Math.sin(bowK * 9)); g.drawImage(fit(bow, U * 2.4), bind[0] - d * .5, bind[1] - d * .462, d, d) }
    g.restore(); g.globalAlpha = 1
    sparks = sparks.filter(s => (s.l -= dt * s.r) > 0); g.globalCompositeOperation = 'lighter'; for (const s of sparks) { s.x += s.u * dt; s.y += s.w * dt; s.w += dt * .35; s.u *= 1 - dt * .8; const r = U * s.s * (.4 + s.l); g.globalAlpha = Math.min(1, s.l * 1.6) * (.6 + .4 * Math.sin(t * 9 + s.r * 40)); g.drawImage(G(s.c), cx + s.x * U - r, cy + s.y * U - r, r * 2, r * 2) } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    if (k > .001) { haze(k); g.globalAlpha = k * .3; g.fillStyle = '#120c26'; g.fillRect(0, 0, w, h); g.globalAlpha = 1 }
    if (foc && fk > .01) {
      const A = area.w / 2 + area.x, B = area.y + area.h * .5, big = Math.min(area.w * .47, area.h * .47, 330 * dpr) / foc.f.reach / 1.05, x = mix(foc.px, A, k), y = mix(foc.py, B, k), s = mix(foc.ps, big, k), d = s * 2 * foc.f.reach * 1.12, v = foc.view, tp = foc.s.kind === 'tulip' ? .72 : 1.02
      foc.op = lerp(foc.op, 1, 3, dt); g.globalAlpha = k; hang(stalk(foc.s.kind, 'big'), x, y, x + big * .22, y + big * F.STEM, big); g.globalAlpha = 1
      light(tint(foc), x, y, d * .85, .3 * k)
      wantFlower(foc, { yaw: mix(v.yaw, spinX, k), pitch: mix(v.pitch, clamp(tp + spinY, -.3, 1.75), k), spin: v.spin, open: foc.op }, d, 500); put(foc, x, y, d, 0, Math.sin(t * .7) * .012 * k * calm)
    }
    for (const p of FALL) { const u = ((p.p + t * p.v * calm) % 1 + 1) % 1, r = p.s * Math.max(w, h) * (1 + fk * .4); g.save(); g.globalAlpha = .34 * Math.sin(u * Math.PI); g.translate((p.x + Math.sin(t * .2 + p.q) * .05 - mx * .06) * w, (u * 1.3 - .15) * h); g.rotate(t * .25 * calm + p.q); g.drawImage(drift[p.q * 3 % 3 | 0], -r / 2, -r / 2, r, r); g.restore() }
  }
  // the whole picture so far, out of focus
  const hz = [canvas(8), canvas(8), canvas(8), canvas(8)]
  const haze = a => { let last = cv; const at = (i, n) => { const c = hz[i], W = Math.max(4, w / n | 0), H = Math.max(4, h / n | 0); if (c.width !== W || c.height !== H) { c.width = W; c.height = H } const x = c.getContext('2d'); x.globalCompositeOperation = 'copy'; x.imageSmoothingQuality = 'high'; x.drawImage(last, 0, 0, W, H); last = c }; const n = 26 * dpr; at(0, Math.max(2, n / 4)); at(1, Math.max(3, n / 2)); at(2, n); at(3, n / 2); g.globalAlpha = a; g.imageSmoothingQuality = 'high'; g.drawImage(last, 0, 0, w, h); g.globalAlpha = 1; g.imageSmoothingQuality = 'low' }
  let shadeC; const shade = () => shadeC ||= (() => { const c = canvas(96), x = c.getContext('2d'), q = x.createRadialGradient(48, 48, 6, 48, 48, 46); q.addColorStop(0, '#1a0a26'); q.addColorStop(.55, '#1a0a26aa'); q.addColorStop(1, '#1a0a2600'); x.fillStyle = q; x.fillRect(0, 0, 96, 96); return c })()

  /* ---------- garden ---------- */
  const beds = n => { const r = rng(2024), out = []; for (let i = 0; i < n; i++) { let best, bd = -1; const wide = 1.15 + Math.sqrt(i) * .62; for (let k = 0; k < 60; k++) { const c = { x: (r() - .5) * 2 * wide, z: 2.5 + r() * 3.1 }, d = Math.min(9, ...out.map(o => Math.hypot((o.x / o.z - c.x / c.z) * 3.6, (o.z - c.z) * .6))) - Math.abs(c.x) * .06; if (d > bd) { bd = d; best = c } } out.push(best) } return out }
  let bedN = -1, bed = [], star = { t: 4 }
  const garden = dt => {
    const n = list.length; if (n !== bedN) { bed = beds(n); bedN = n }
    const H = area.h, foc = list[focus], k = smooth(fk), hor0 = area.y + H * .4, FF = Math.min(H * .92, area.w * 1.35)
    if (focus < 0) { cam.vx *= Math.exp(-3 * dt); camGoal.x = clamp(camGoal.x + cam.vx * dt, -3 - n * .12, 3 + n * .12); camGoal.y = 1.3 } else if (foc && foc.x !== undefined) { const f = FF / 1.42; camGoal.x = foc.x; camGoal.fz = foc.z - 1.42; camGoal.y = foc.top + (area.y + H * .5 - hor0) / f }
    const e = focus < 0 ? 3.2 : 2.6; cam.x = lerp(cam.x, camGoal.x + mx * .12, e, dt); cam.y = lerp(cam.y, camGoal.y ?? 1.3, e, dt); cam.z = lerp(cam.z, focus < 0 ? camGoal.z : camGoal.fz ?? 0, e, dt)
    const cx = area.x + area.w / 2, hor = hor0 - my * h * .008 + (cam.y - 1.3) * h * .02, fd = mix(3.4, 1.42, k), pr = (x, y, z) => { const d = z - cam.z, f = FF / Math.max(.05, d); return [cx + (x - cam.x) * f, hor + (cam.y - y) * f, f, d] }, lens = mix(.034, .062, k) * Math.min(H, w * 1.2), blurPx = d => Math.max(0, Math.abs(1 / d - 1 / fd) - mix(.05, .02, k)) * lens
    g.drawImage(backG, -w * .06 - cam.x * w * .006, hor - h * 1.02, w * 1.12, h * 1.04)
    star.t -= dt; if (star.t < 0) star = { t: 7 + Math.random() * 9, a: 1, x: .25 + Math.random() * .6, y: .05 + Math.random() * .12 }; if (star.a > 0) { star.a -= dt * .75; const u = 1 - star.a, x = (star.x - u * .22) * w, y = (star.y + u * .13) * h, q = g.createLinearGradient(x, y, x + w * .1, y - h * .06); q.addColorStop(0, `rgba(255,240,220,${Math.sin(Math.max(0, star.a) * Math.PI)})`); q.addColorStop(1, 'rgba(255,190,160,0)'); g.strokeStyle = q; g.lineWidth = 2 * dpr; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .1, y - h * .06); g.stroke() }
    hills.forEach((c, i) => { const W = Math.max(w, h * 1.4) * 1.7, x = w / 2 - W / 2 - cam.x * w * (.012 + i * .012), hh = h * (.15 - i * .03); g.globalAlpha = i ? .95 : .7; g.drawImage(c, x, hor - hh + h * .012, W, hh) }); g.globalAlpha = 1
    const q = g.createLinearGradient(0, hor, 0, h); for (const [a, c] of [[0, '#54405f'], [.08, '#35454f'], [.3, '#1b4041'], [1, '#133437']]) q.addColorStop(a, c); g.fillStyle = q; g.fillRect(0, hor - 1, w, h - hor + 2)
    const items = []
    for (let r = 0, z = .5; z < 26; z *= z < 9 ? 1.085 : 1.15, r++) { const d = z - cam.z; if (d > .62 && d < 24) items.push({ d, z, r }) }
    list.forEach((o, i) => {
      const c = bed[i], age = clamp((Date.now() - o.s.at) / 1728e5), gr = mix(.5, 1, smooth(age)); o.x = c.x; o.z = c.z; o.gr = lerp(o.gr ?? (snap ? gr : 0), gr, snap ? 1e3 : .9, dt); o.op = lerp(o.op ?? (snap ? mix(.32, 1, age) : 0), mix(.32, 1, smooth(age)), snap ? 1e3 : .9, dt)
      const tall = (.62 + (o.h >>> 8 & 255) / 255 * .62) * o.gr, sw = Math.sin(t * .9 + o.x * 2 + i) * .035 * calm; o.top = tall; o.lean = ((o.h >>> 16 & 255) / 255 - .5) * .25 + sw; items.push({ d: c.z - cam.z, o, tall })
    })
    items.sort((a, b) => b.d - a.d)
    for (const it of items) {
      const bl = blurPx(it.d), near = clamp((it.d - .62) / .4)
      if (it.o) {
        if (it.d < .4) continue; const o = it.o, s = .34 * mix(.35, 1, smooth(o.gr)), [bx, by, f] = pr(o.x, 0, o.z), tx = bx + o.lean * f * it.tall, ty = by - it.tall * f, d = s * f * 2 * o.f.reach * 1.12, isF = o === foc, off = tx < -d || tx > w + d
        o.px = tx; o.py = ty; o.ps = s * f; if (off) continue; const al = isF ? 1 : near, px = isF ? bl * (1 - k) : bl
        g.globalAlpha = al; hang(stalk(o.s.kind, isF && k > .3 ? 'fine' : ''), tx, ty, bx, by + f * .05, s * f, px)
        light(tint(o), tx, ty, d * .8, (isF ? .2 + .14 * k : .16) * al); g.globalAlpha = al
        const face = clamp((o.x - cam.x) * -.22, -.6, .6), pt = (o.s.kind === 'tulip' ? .5 : .98) * mix(.55, 1, o.op), kk = isF ? k : 0
        wantFlower(o, { yaw: mix(face + ((o.h >>> 4 & 15) / 15 - .5) * .7, spinX, kk), pitch: clamp(mix(pt, (o.s.kind === 'tulip' ? .72 : 1.02) + spinY, kk), -.3, 1.75), spin: o.h % 6, open: o.op }, d, isF ? 400 : 0, px < 1.5); put(o, tx, ty, d, px, o.lean * .5)
        g.globalAlpha = 1
      } else {
        const [, y, f] = pr(0, 0, it.z), n = it.r % 3, hh = f * (.5 + .1 * Math.sin(it.r * 2.4)), k1 = hh / GH, tw = GW * k1, c = grassAt(n, Math.max(stepOf(bl / hh), stepOf(.62 / hh))), q = c.width / (GW + GM * 2), base = y + hh * .16; if (base - hh > h) continue
        const x0 = cx - cam.x * f + (hash('r' + it.r) & 1023) / 1023 * tw, a = Math.floor(-x0 / tw) - 1, b = Math.ceil((w - x0) / tw), wind = (Math.sin(t * .8 + it.z * 1.1) * .045 + Math.sin(t * 1.9 + it.z * 2.3) * .014) * calm
        g.globalAlpha = near; for (let i = a; i <= b; i++) { const X = x0 + i * tw; g.setTransform(1, 0, wind, 1, X, base); g.drawImage(c, GM * q, 0, GW * q, c.height / PAD, 0, -hh, tw + .7, hh) } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1
        // evening air: every step back is a little paler
        if (it.d > 3) { const top = hor - f * .25, m = g.createLinearGradient(0, top, 0, base), al = Math.min(.075, (it.d - 3) * .013); m.addColorStop(0, 'rgba(178,98,122,0)'); m.addColorStop(clamp((hor - top) / (base - top), .05, .95), `rgba(170,96,124,${al})`); m.addColorStop(1, `rgba(120,86,118,${al * .55})`); g.fillStyle = m; g.fillRect(0, top, w, base - top) }
      }
    }
    for (const p of FLIES) { const [x, y, f, d] = pr(p.x + Math.sin(t * .22 * p.q + p.p) * .7, p.y + Math.sin(t * .5 * p.q + p.p * 2) * .22, p.z); if (d < .6 || x < 0 || x > w) continue; const b = blurPx(d), r = f * .045 + b * 1.6; light('#ffd98f', x, y, r, (.35 + .65 * Math.max(0, Math.sin(t * .9 * p.q + p.p))) * mix(1, .4, clamp(b / 16 / dpr))) }
  }
  const i2 = o => (o.h & 63) / 10

  /* ---------- the loop ---------- */
  let last = 0, slow = 0, count = 0, stopped = false
  const frame = now => {
    if (!stopped) requestAnimationFrame(frame)
    if (document.hidden) { last = now; return }
    const real = last ? (now - last) / 1000 : .016, dt = Math.min(.05, real); last = now; step(dt)
    // keep it smooth: fewer dots if the computer falls behind
    if (real < .3) { slow += real; if (++count === 50) { const av = slow / 50; if (av > .027 && Q > .5) { Q = Math.max(.5, Q * .84); size() } slow = count = 0 } }
  }
  const step = dt => {
    t += dt; goal = onMove(); for (const k in goal) area[k] = snap ? goal[k] * dpr : lerp(area[k], goal[k] * dpr, 4.2, dt)
    fk = lerp(fk, focus < 0 ? 0 : 1, focus < 0 ? 5 : 3.4, dt); if (fk < .004 && focus < 0) fk = 0; if (turn) { spinX = lerp(spinX, 0, 2.2, dt); if (Math.abs(spinX) < .004) { spinX = 0; turn = false } }
    wrap += clamp(wrapGoal - wrap, -dt / 1.1, dt / 2.1); burst = Math.max(0, burst - dt * .55); bowK = Math.max(0, bowK - dt * 1.4)
    g.imageSmoothingQuality = 'low'; mode === 'garden' ? garden(dt) : bouquet(dt); bloom(mode === 'garden' ? .2 : .3 - .12 * fk); work(); if (list.every(o => o.cv) || t > 3) snap = false
  }
  /* ---------- touch and mouse ---------- */
  let drag = null; const hit = (x, y) => { let b = -1, bd = 1e9; list.forEach((o, i) => { if (o.px === undefined) return; const d = Math.hypot(o.px - x, o.py - y) / Math.max(o.ps * 1.12, 26 * dpr); if (d < 1 && d - (o.pd || 0) * .2 < bd) { bd = d - (o.pd || 0) * .2; b = i } }); return b }
  const pts = new Map(); let pinch = 0
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); drag = { x: e.clientX, y: e.clientY, mx: e.clientX, my: e.clientY, far: 0 }; cam.vx = 0; pinch = 0 })
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || drag) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1 }
    if (!drag) { cv.classList.toggle('tap', focus < 0 && wrap > .9 && hit(e.clientX * dpr, e.clientY * dpr) >= 0); return }
    if (pts.has(e.pointerId)) pts.set(e.pointerId, e)
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch && focus < 0) camGoal.z = clamp(camGoal.z + (d - pinch) * .008, -1.2, 2); pinch = d; drag.far = 99; return }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); drag.x = e.clientX; drag.y = e.clientY
    if (focus >= 0) { turn = false; spinX = clamp(spinX + dx * .009, -2.6, 2.6); spinY = clamp(spinY + dy * .007, -1.2, .7) } else if (mode === 'garden') { camGoal.x -= dx * .0062; cam.vx = mix(cam.vx, -dx * .0062 / .016, .3) }
  })
  const up = e => { const d = drag; pts.delete(e.pointerId); if (!pts.size) drag = null; if (d && d.far < 9 && e.type === 'pointerup') onTap(focus >= 0 ? -1 : hit(e.clientX * dpr, e.clientY * dpr)) }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'garden' && focus < 0) { camGoal.z = clamp(camGoal.z - e.deltaY * .002, -1.2, 2); camGoal.x += e.deltaX * .003 } }, { passive: false })
  addEventListener('resize', size); size()
  const grain = canvas(180), gx = grain.getContext('2d'), im = gx.createImageData(180, 180), gr = rng(11); for (let i = 0; i < im.data.length; i++) im.data[i] = i % 4 === 3 ? 255 : 128 + (gr() + gr() + gr() - 1.5) * 150; gx.putImageData(im, 0, 0); document.getElementById('grain').style.backgroundImage = `url(${grain.toDataURL()})`

  const kept = { bouquet: new Map(), garden: new Map() }
  return {
    start: () => requestAnimationFrame(frame), stop: () => { stopped = true }, step,
    set: (songs, how = {}) => {
      const m = kept[mode], next = new Map(); if (how.snap) snap = true
      list = songs.map((s, i) => { const o = m.get(s.id) || { h: hash(s.id) }; o.s = s; o.i = i; const k = s.kind + s.color; if (o.fk !== k) { if (o.fk) o.op = Math.min(o.op ?? 1, .45); o.fk = k; o.f = F.flower(s.kind, s.color, o.h); o.k = null } next.set(s.id, o); return o }); kept[mode] = next; if (focus >= list.length) focus = -1
    },
    mode: m => { if (m === mode) return; mode = m; list = []; focus = -1; fk = 0; snap = true; bedN = -1; cam.x = camGoal.x = 0; cam.z = -.8; camGoal.z = 0 },
    look: l => { if (l.ribbon !== look.ribbon) bowK = 1; look = { ...l } },
    focus: i => { if (i !== focus) { spinX = i < 0 ? 0 : -.9; spinY = 0; turn = i >= 0 } if (i >= 0 && focus >= 0 && mode === 'bouquet') fk = .25; focus = i },
    focused: () => focus,
    wrap: () => { wrapGoal = 0; focus = -1 }, wrapNow: () => { wrapGoal = wrap = 0; for (const o of list) o.op = .1 },
    unwrap: () => { wrapGoal = 1; unwrapAt = t; burst = 1; bowK = 1; const r = Math.random; sparks = Array.from({ length: 70 * calm | 0 }, () => { const a = r() * TAU, v = .4 + r() * 1.5; return { x: 0, y: -.3, u: Math.cos(a) * v, w: Math.sin(a) * v - .8, l: 1, r: .25 + r() * .4, s: .04 + r() * .09, c: ['#ffd9a0', '#ff9fb4', '#d7b0ff'][r() * 3 | 0] } }) },
    openNow: () => { wrap = wrapGoal = 1; unwrapAt = -99 },
    tap: f => { onTap = f }, area: f => { onMove = f }, look3: () => look
  }
})()
