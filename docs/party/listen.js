/** Joining a listening party from any browser: a phone, a Mac, or a PC without Afterglow. */
import { Guest, Keep, readLink } from './party.js';
import { Visualizer, SCENES } from './viz.js';
import { Flat, FLAT } from './flat.js';
import { Club, beats } from './club.js';
import * as discord from './discord.js';
const $ = (id) => document.getElementById(id), FACES = ['🔥', '❤️', '🤯', '😭', '💀', '👏'], local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SERVER = (local && new URLSearchParams(location.search).get('server')) || discord.server || document.querySelector('[name=party-server]').content;
const ICON = { pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.4" height="15" rx="1.6"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.6"/></svg>', play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2c0-1.1 1.2-1.7 2.1-1.1l9.2 6.3c.8.6.8 1.7 0 2.3l-9.2 6.3c-.9.6-2.1 0-2.1-1.1z"/></svg>' };
// The song plays through a plain audio element, so it keeps going when a phone's screen turns off.
const el = new Audio(); el.preload = 'auto';
let g = null, now = null, away = false, trust = 0, tried = 0, cuts = 0, moved = false, blocked = false, low = null, peaks = null, cover = null;
const door = (head, note) => { $('room').hidden = true; $('door').hidden = false; if (head) $('head').textContent = head; $('note').textContent = note || ''; };
const words = (t, a = '') => { if ($('title').textContent !== t) $('title').textContent = t; $('artist').textContent = a; };

/* ---------- the front door ---------- */
try { $('name').value = localStorage.getItem('party-name') || ''; } catch { /* Private window. */ }
let link = readLink(location.hash) || (discord.inside ? readLink(discord.given) : null); $('link').hidden = !!link; if (!link) $('head').textContent = 'Join a listening party'; if (!SERVER) { door('Parties open soon', 'Listening parties are almost ready. Check back in a bit.'); for (const i of ['link', 'name', 'join']) $(i).hidden = true; }
if (link && SERVER && !discord.inside && /Windows NT/.test(navigator.userAgent)) { $('app').hidden = false; $('app').onclick = () => { location.href = `afterglow://party/${link.room}.${link.key}`; $('note').textContent = "Afterglow should open now. If it doesn't, press Join the party to listen here."; }; }
addEventListener('hashchange', () => location.reload());
/* In a Discord call: whoever comes first pastes the party link, and it reaches everyone else in the call by itself. */
let dead = '';
async function called() {
  if (g || link) return; const l = await discord.recall(SERVER), id = l !== dead && readLink(l); if (g || link || !id) return;
  link = id; $('link').hidden = true; $('head').textContent = "There's a party in this call"; $('note').textContent = 'Everyone hears the same song at the same moment.';
}
if (discord.inside) {
  discord.hello(); document.body.classList.add('call'); $('about').onclick = (e) => { e.preventDefault(); discord.openOut('https://vizionxyz.github.io/afterglow/'); };
  if (!link) $('note').textContent = 'Paste the link from Afterglow. Everyone in this call gets it too.'; called(); setInterval(() => { if (!document.hidden) called(); }, 4000);
}
$('door').addEventListener('submit', (e) => {
  e.preventDefault(); const id = link || readLink($('link').value); if (!id) { $('note').textContent = "That doesn't look like a party link."; $('link').focus(); return; } const name = $('name').value.trim() || 'Someone'; try { localStorage.setItem('party-name', name); } catch { /* Fine without. */ }
  el.src = hush(); el.play().catch(() => {}); enter(id, name); // Playing silence inside the tap is what lets a phone play the songs later.
});
function hush() { const n = 800, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
function enter(id, name) {
  const p = g = new Guest(SERVER, id, name); now = null; away = false; $('door').hidden = true; $('room').hidden = false; words('Connecting…'); show(); look(); document.body.classList.add('live'); turned(); if (wants) dance(true);
  let told = !discord.inside; p.addEventListener('change', () => { if (g === p) show(); if (!told && p.on) { told = true; discord.share(SERVER, `${id.room}.${id.key}`); } }); p.addEventListener('at', follow); p.addEventListener('song', follow); p.addEventListener('look', look); p.addEventListener('react', ({ detail }) => float(detail));
  p.addEventListener('over', ({ detail }) => { if (g !== p) return; shut(); dead = `${id.room}.${id.key}`; door(detail === 'none' ? "This party isn't on right now" : 'The party is over', detail === 'none' ? 'Ask your friend for a new link.' : 'Thanks for listening together.'); link = null; $('link').hidden = false; $('link').value = ''; });
}
function shut() { stageOnly(false, ''); g = null; now = null; el.pause(); hushed(false); low = null; document.body.classList.remove('on', 'live'); document.title = 'Afterglow listening party'; }
$('leave').onclick = () => { const p = g; shut(); p?.stop(); door('You left the party', 'You can join again any time.'); };

/* ---------- the same moment as everyone else ---------- */
const sync = new Keep(); let stop = 0, quiet = 0;
const pitchy = (on) => { if (el.preservesPitch !== undefined) { if (el.preservesPitch !== on) el.preservesPitch = on; } else if (el.webkitPreservesPitch !== on) el.webkitPreservesPitch = on; }, speed = (r) => { if (Math.abs(el.playbackRate - r) > 2e-4) el.playbackRate = r; };
/** The first song is put in place in silence, for three seconds at most. After that the sound is never touched, unless the host moves. */
const hushed = (on) => { quiet = on ? performance.now() : 0; dub(); };
/** When Afterglow's bot already plays the music in this very call, the page stays silent and only shows the visuals. */
const bot = () => !!(discord.inside && g?.voice && g.voice === discord.channel), dub = () => { const m = !!quiet || bot(); if (el.muted !== m) el.muted = m; };
function follow() {
  if (!g || away) return; dub(); const a = g.state; if (!a) return; const s = g.songs.get(a.n); if (!s?.url) { if (now) el.pause(); show(); return; } const pos = g.spot(); if (pos === null) return; const want = Math.max(0, pos), t = performance.now();
  if (quiet && (sync.set || t - quiet > 3000)) hushed(false);
  if (cuts !== g.cuts) { cuts = g.cuts; moved = true; if (sync.set) sync.start(); }
  if (now !== s) { const first = !now; now = s; low = null; moved = false; stop = 0; sync.start(first); hushed(first && a.on && want > 1); el.src = s.url; el.currentTime = want; trust = t + 600; dress(s); show(); }
  if (a.rate !== 1) pitchy(!!a.keep); if (!a.on) { stop ||= t; if (!el.paused && t - stop >= 350) { el.pause(); el.currentTime = want; } show(); return; } stop = 0; /* A stop shorter than a blink is the host's player catching its breath. */ if (want > (el.duration || 1e9) - 0.1) return;
  if (el.paused) { if (t - tried < 700) return; tried = t; moved = false; if (!quiet) sync.start(); el.currentTime = want + sync.jump; speed(a.rate); trust = t + 500; el.play().then(() => { blocked = false; if (quiet) quiet = performance.now(); show(); }, (e) => { if (e.name === 'NotAllowedError') { blocked = true; show(); } }); return; } speed(a.rate); if (t < trust || el.seeking || el.readyState < 3) return;
  if (moved && Math.abs(want - el.currentTime) > 0.25) { moved = false; el.currentTime = want + sync.jump; trust = t + 500; return; } moved = false;
  if (sync.take(want - el.currentTime, t)) { el.currentTime = want + sync.jump; trust = t + 500; }
}
setInterval(follow, 250); document.addEventListener('visibilitychange', () => { if (document.hidden) return; g?.ping(); follow(); awake(); });
el.addEventListener('error', () => { if (now && el.src === now.url) { words(now.title || 'Untitled', "This browser can't play this song. An update usually fixes that."); } });
for (const k of ['play', 'pause']) el.addEventListener(k, show);
function step() { if (!g) return; if (blocked) { blocked = false; tried = 0; follow(); return; } away = !away; if (away) el.pause(); else { tried = 0; follow(); } show(); }
$('step').onclick = step; if (navigator.mediaSession) for (const k of ['play', 'pause']) navigator.mediaSession.setActionHandler(k, step);

/* ---------- how loud it is, only for you ---------- */
/** iPhones ignore the volume of a plain audio element. There the sound goes through a sound engine instead, but only from the moment someone moves the slider, so everybody else keeps the plain way, which can't be interrupted. */
const fixed = (() => { const a = new Audio(); a.volume = 0.5; return a.volume !== 0.5; })(); let vol = 1, eng = null, knob = null; try { const v = parseFloat(localStorage.getItem('party-volume')); if (v >= 0 && v <= 1) vol = v; } catch { /* Fine without. */ }
function route() {
  if (!fixed || vol === 1 && !eng) return; eng ||= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); const go = () => { if (eng.state !== 'running' || knob) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* Older iPhones. */ } knob = eng.createGain(); knob.gain.value = vol * vol; eng.createMediaElementSource(el).connect(knob).connect(eng.destination); };
  if (eng.state === 'running') go(); else eng.resume().then(go).catch(() => {});
}
function loud(v) { vol = Math.max(0, Math.min(1, v)); if (!fixed) el.volume = vol * vol; else { route(); if (knob) knob.gain.setTargetAtTime(vol * vol, eng.currentTime, 0.02); } $('vol').value = Math.round(vol * 100); $('vol').style.setProperty('--v', `${vol * 100}%`); $('spk').classList.toggle('low', vol > 0 && vol < 0.5); $('spk').classList.toggle('mute', vol === 0); try { localStorage.setItem('party-volume', vol); } catch { /* Fine without. */ } }
// A phone only lets the sound engine start inside a tap, and stops it during a call.
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(k, () => { if (g && fixed && (vol < 1 || eng) && (!knob || eng.state !== 'running')) route(); }, { passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden && eng && eng.state !== 'running') eng.resume().catch(() => {}); });
const slider = (on) => { clearTimeout(slider.t); $('dock').classList.toggle('vol', on); $('spk').ariaExpanded = String(on); if (on) slider.t = setTimeout(() => slider(false), 4000); };
$('spk').onclick = () => slider(!$('dock').classList.contains('vol')); $('vol').addEventListener('input', () => { loud($('vol').value / 100); slider(true); if (theater) peek(); }); $('dock').addEventListener('wheel', (e) => { if (!g) return; loud(vol - Math.sign(e.deltaY) * 0.05); slider(true); }, { passive: true });

/* ---------- what you see ---------- */
function show() {
  if (!g) return; const a = g.state, s = a && g.songs.get(a.n), stop = away || blocked; $('host').textContent = g.host ? `${g.host}'s party` : 'Listening party'; if ($('step').dataset.i !== String(stop)) { $('step').dataset.i = stop; $('step').innerHTML = stop ? ICON.play : ICON.pause; $('step').ariaLabel = stop ? 'Listen' : 'Pause for me'; }
  crowd(); const l = [g.host, ...g.who].filter(Boolean), few = innerWidth < 560 ? 2 : 5, key = l.join('|'); if ($('pals').dataset.k !== key) { $('pals').dataset.k = key; $('pals').title = l.join(', '); $('pals').replaceChildren(...l.slice(0, few).map((n) => { let k = 0; for (const c of n) k = (k * 31 + c.codePointAt(0)) % 360; const i = document.createElement('i'); i.textContent = [...n][0].toUpperCase(); i.style.setProperty('--t', `${(k % 9) * 14 - 56}deg`); return i; }), ...(l.length > few ? [Object.assign(document.createElement('i'), { textContent: `+${l.length - few}` })] : [])); }
  if (!g.on && !s?.url) words(g.host ? 'Waiting for the host…' : 'Connecting…'); else if (!s) words('Waiting for the first song…'); else if (!s.url) words(s.title || 'Untitled', `Getting the song, ${Math.round((1 - s.left / s.parts) * 100)}%`); else words(s.title || 'Untitled', blocked ? 'Press play to listen' : !g.on ? 'Connecting again…' : away ? 'Paused for you. The party goes on.' : a.on ? [s.artist, s.album].filter(Boolean).join(' · ') || (bot() ? 'The sound comes from the call' : '') : `${g.host || 'The host'} paused`);
  const q = g.info && a && g.info.n === a.n ? g.info : null, chips = q ? [q.mood, q.key, q.bpm && `${q.bpm} BPM`].filter(Boolean) : [], k = chips.join('|'); if ($('chips').dataset.k !== k) { $('chips').dataset.k = k; $('chips').replaceChildren(...chips.map((c) => Object.assign(document.createElement('span'), { textContent: c }))); } $('next').textContent = q?.next ? `Next: ${q.next}` : '';
}
const RATE = 24000;
async function dress(s) {
  const c = $('cover'); c.style.setProperty('--pic', s.pic ? `url("${s.pic}")` : 'none'); c.classList.remove('swap'); c.classList.toggle('bare', !s.pic); void c.offsetWidth; c.classList.add('swap'); document.title = `${s.title || 'Listening party'} · Afterglow`; peaks = null; paintWave(true);
  if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: s.title || 'Untitled', artist: s.artist || '', album: s.album || '', artwork: s.pic ? [{ src: s.pic, sizes: '360x360' }] : [] });
  cover = s.pic ? await colors(s.pic) : null; if (now === s && s.pic && !cover) c.style.setProperty('--pic', 'none'); if (now === s) c.classList.toggle('bare', !cover); if (now !== s) return; tint();
  // A rough copy of the sound, only for drawing. What you hear comes from the player itself.
  try {
    const d = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await s.blob.arrayBuffer()); if (now !== s) return; const a = d.getChannelData(0), b = d.numberOfChannels > 1 ? d.getChannelData(1) : a, q = new Int16Array(a.length); for (let i = 0; i < q.length; i++) q[i] = Math.max(-1, Math.min(1, (a[i] + b[i]) / 2)) * 32767; low = q; grid = null; plan();
    const n = 220, w = Math.max(1, Math.floor(q.length / n)), p = new Float32Array(n); let top = 1; for (let i = 0; i < n; i++) { let e = 0; const hop = Math.max(1, Math.floor(w / 600)); let k = 0; for (let j = i * w; j < (i + 1) * w && j < q.length; j += hop) { e += q[j] * q[j]; k++; } p[i] = Math.sqrt(e / Math.max(1, k)); top = Math.max(top, p[i]); } peaks = p.map((v) => (v / top) ** 0.8); paintWave(true);
  } catch { /* The visuals idle instead. */ }
}
/** Two lively colors from the cover. */
async function colors(src) {
  try { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 24; x.drawImage(i, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data, h = Array.from({ length: 18 }, () => 0);
    let gray = 0, lo = 255, hi = 0; for (let k = 0; k < d.length; k++) if (k % 4 < 3) { lo = Math.min(lo, d[k]); hi = Math.max(hi, d[k]); } if (hi - lo < 12) return null; /* An empty picture. */ for (let k = 0; k < d.length; k += 4) { const [r, q, b] = [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255], M = Math.max(r, q, b), m = Math.min(r, q, b), w = M - m; if (w < 0.12) { gray++; continue; } const H = (((M === r ? (q - b) / w : M === q ? 2 + (b - r) / w : 4 + (r - q) / w) + 6) % 6) * 3; h[Math.floor(H) % 18] += w * M; }
    if (gray > 540) return ['#cfd6e6', '#7f8bab']; const best = h.indexOf(Math.max(...h)); let two = -1, top = 0; h.forEach((v, k) => { const far = Math.min((k - best + 18) % 18, (best - k + 18) % 18); if (far >= 3 && v > top) { top = v; two = k; } }); const say = (k, l) => `hsl(${k * 20 + 10} 88% ${l}%)`; return [say(best, 66), say(top > h[best] * 0.12 ? two : (best + 15) % 18, 58)];
  } catch { return ['#ff8f5c', '#a95cff']; }
}
loud(vol); FACES.forEach((e) => { const b = document.createElement('button'); b.textContent = e; b.ariaLabel = `Send ${e} to everyone`; b.onclick = () => g?.react(e); $('dock').append(b); });
function float({ e, name }) {
  if (SEED.test(e)) { rolled.set(name, e); room?.dress(name, e); return; } if (club && FACES.includes(e) && club.react(name, e)) return;
  const st = $('stage'); if (!FACES.includes(e) || st.querySelectorAll('.face').length > 24) return; const f = document.createElement('div'), b = document.createElement('b'), n = document.createElement('span'); f.className = 'face'; b.textContent = e; n.textContent = name; f.append(b, n); f.style.left = `${6 + Math.random() * 74}%`; st.append(f); const x = (Math.random() - 0.5) * 80, y = st.clientHeight * 0.75;
  f.animate([{ opacity: 0, transform: 'translateY(30px) scale(.4)' }, { opacity: 1, transform: `translate(${x * 0.2}px,${-y * 0.2}px) scale(1.1)`, offset: 0.16 }, { opacity: 1, transform: `translate(${x * 0.6}px,${-y * 0.65}px)`, offset: 0.65 }, { opacity: 0, transform: `translate(${x}px,${-y}px) scale(.9)` }], { duration: 3200, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => f.remove();
}

/* ---------- the same visuals the player has ---------- */
const N = 2048, HALF = N / 2, re = new Float32Array(N), im = new Float32Array(N), win = Float32Array.from({ length: N }, (_, i) => 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N) + 0.08 * Math.cos((4 * Math.PI * i) / N)), co = Float32Array.from({ length: HALF }, (_, i) => Math.cos((-2 * Math.PI * i) / N)), si = Float32Array.from({ length: HALF }, (_, i) => Math.sin((-2 * Math.PI * i) / N));
/** Browsers report the place in the song in steps, some as coarse as a tenth of a second. Running along in between keeps the visuals smooth. */
let run = 0; const along = (dt) => { const t = el.currentTime; run += dt * el.playbackRate; const d = t - run; if (Math.abs(d) > 0.25) run = t; else run += d * Math.min(1, dt * 4); };
const place = () => (low && !el.paused ? Math.floor(run * RATE) : -1);
/** Stands in for the player's sound engine: the loudness of every pitch at this moment, read from the rough copy. */
const sound = {
  ctx: { sampleRate: RATE }, an: { fftSize: N, getFloatFrequencyData(F) {
    const at = place() - HALF; if (at < -HALF) { F.fill(-200); return; } for (let i = 0, j = 0; i < N; i++) { re[j] = ((low[at + i] || 0) / 32768) * win[i]; im[j] = 0; let b = N >> 1; while (b && j & b) { j ^= b; b >>= 1; } j |= b; }
    for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, st = N / L; for (let i = 0; i < N; i += L) for (let k = 0; k < h; k++) { const c = co[k * st], s = si[k * st], p = i + k, q = p + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
    F.fill(-200); for (let k = 0; k < HALF; k++) { const v = 20 * Math.log10(Math.hypot(re[k], im[k]) / N + 1e-10); seen[k] = F[k] = Math.max(v, (seen[k] ?? -200) - 3); }
  } },
}; const seen = new Float32Array(HALF).fill(-200), side = { getFloatTimeDomainData(w) { const at = place(); for (let i = 0; i < w.length; i++) w[i] = at < 0 ? 0 : (low[at + i] || 0) / 32768; } }; sound.anL = sound.anR = side;
const NICE = [['silk', 'orb'], ['m-curtain'], ['galaxy', 'warp'], ['ribbons'], ['nebula', 'sea'], ['lava'], ['horizon'], ['blossom', 'bokeh'], ['ridges', 'nebula'], ['knot', 'silk'], ['city']], usable = (k) => SCENES[k] && !['video', 'milkdrop', 's-logo'].includes(k), num = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const dpr = () => devicePixelRatio || 1; let sharp = Math.min(dpr(), 2.5), viz = null, mine = -1, thin = 0; try { viz = new Visualizer($('viz'), $('viz'), sound); viz.views = true; viz.s.auto = false; viz.s.quality = sharp / dpr(); if (viz.dead) viz = null; } catch { viz = null; }
if (!viz) { const old = $('viz'), cv = old.cloneNode(); old.replaceWith(cv); viz = new Flat(cv, sound); } const flatOnly = viz instanceof Flat;
/** The host's visuals, checked piece by piece, because they come from someone else's player. Yours, once you picked one yourself. */
function look() {
  if (!g) return; const m = g.look || {}, s = viz.s; viz.fade = 1; if (flatOnly) { const k = String(m.scene || ''); viz.kind = mine >= 0 ? FLAT[mine % FLAT.length] : /galaxy|warp|star|spark|nebula|^s-/.test(k) ? 'stars' : /ribbon|silk|sea|ridge|horizon|curtain/.test(k) ? 'ribbons' : /spectrum|city|bars/.test(k) ? 'bars' : 'orb'; base = num(m.zoom, 0.5, 3, 1); sized(size, false); tint(); return; } if (mine >= 0) { Object.assign(s, { scene: NICE[mine][0], extra: NICE[mine].slice(1).map((scene) => ({ scene, mix: 0.8 })), params: {}, mirror: 0, hue: 0, drift: 0, arrange: 'stack', zoom: 1, glow: 0.7, trails: 0.5, blur: 0.2 }); base = 1; sized(size, false); tint(); return; }
  const ok = usable(m.scene), R = { glow: [0, 2, 0.7], trails: [0, 1, 0.45], blur: [0, 1, 0.15], bounce: [0, 2, 0.6], beat: [0, 2, 0.6], sens: [0.2, 3, 1], smooth: [0, 1, 0.6], sway: [0, 2, 0], zoom: [0.5, 3, 1], mirror: [0, 16, 0], speed: [0.1, 3, 1], hue: [0, 1, 0], drift: [0, 2, 0], sat: [0, 2, 1], bright: [0.3, 2, 1] };
  s.scene = ok ? m.scene : 'silk'; s.extra = ok ? (Array.isArray(m.extra) ? m.extra : []).filter((l) => usable(l?.scene)).slice(0, 3 - thin).map((l) => ({ scene: l.scene, mix: num(l.mix, 0, 2, 1) })) : [{ scene: 'orb', mix: 0.8 }]; s.arrange = m.arrange === 'split' ? 'split' : 'stack'; for (const [k, [a, b, d]] of Object.entries(R)) s[k] = num(m[k], a, b, d); if (typeof m.text === 'string') s.text = m.text.slice(0, 40); if (typeof m.emoji === 'string' && m.emoji) s.emoji = m.emoji.slice(0, 60);
  s.params = {}; for (const k of [s.scene, ...s.extra.map((l) => l.scene)]) { const p = m.params?.[k]; if (p) s.params[k] = Object.fromEntries(SCENES[k].params.filter((q) => Number.isFinite(p[q.k])).map((q) => [q.k, q.opts ? num(Math.round(p[q.k]), 0, q.opts.length - 1, q.def) : num(p[q.k], q.min, q.max, q.def)])); } base = s.zoom; sized(size, false); tint();
}
/* ---------- the club ---------- */
/** Everyone as a little block person on a dance floor. Off until you turn it on, and only for you. */
const ear = new Flat(document.createElement('canvas'), sound); let club = null, room = null, grid = null, ground = '#0b0d17', wants = false; try { wants = localStorage.getItem('party-club') === '1'; } catch { /* Off, then. */ }
const crowd = () => { if (g) newcomers(g.who); if (club && g) club.people([g.host || 'The host', ...g.who], g.name); };
/** Works out the beat a moment later, so that the start of a song stays smooth. */
function plan() { if (!club || grid || !low) return; const q = low; setTimeout(() => { if (q === low && club && !grid) grid = beats(q, RATE, g?.info?.n === g?.state?.n ? g?.info?.bpm : 0); }, 60); }
function dance(on) { wants = on; try { localStorage.setItem('party-club', on ? '1' : '0'); } catch { /* Fine without. */ } if (on === !!club || !g) return; document.body.classList.toggle('club', on); $('disco').ariaPressed = String(on); $('disco').title = $('disco').ariaLabel = on ? 'Leave the club' : 'Club view'; fingers.clear(); document.body.classList.remove('grab'); if (on) { if (!room) { room = new Club($('club')); if (local) window.__c = room; for (const [n, q] of rolled) room.dress(n, q); if (mask) room.dress(g.name, mask); } club = room; if (!dance.told) { dance.told = true; say2('Drag to look around'); } crowd(); plan(); } else club = null; }
$('disco').onclick = () => dance(!club);
/** Your character. The dice makes a new one, and it travels to the others the way an emoji does. */
let mask = ''; try { mask = localStorage.getItem('party-look') || ''; } catch { /* From your name, then. */ } const SEED = /^@[a-z0-9]{1,7}$/, rolled = new Map(); let known = ''; const show2 = () => { if (mask && g?.on) g.react(mask); };
$('dice').onclick = () => { if (!g || !club) return; mask = '@' + Math.random().toString(36).slice(2, 8).padEnd(3, '0'); try { localStorage.setItem('party-look', mask); } catch { /* Fine without. */ } $('dice').animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 500, easing: 'cubic-bezier(.2,1.4,.4,1)' }); club.dress(g.name, mask); show2(); };
/** Someone new can't know yet what the others look like, so everyone says it again a moment later. */
function newcomers(l) { const k = l.join('|'); if (k === known) return; known = k; setTimeout(show2, 400 + Math.random() * 1600); }
/* ---------- how big it is, and theater mode ---------- */
/** The zoom buttons stay out of sight until you touch the picture or move the mouse over it. */
function hint() { document.body.classList.add('hint'); clearTimeout(hint.t); hint.t = setTimeout(() => document.body.classList.remove('hint'), 2600); } addEventListener('pointermove', (e) => { if (g && !e.target.closest?.('#card,.dock')) hint(); }, { passive: true }); addEventListener('pointerdown', () => { if (g) hint(); }, { passive: true });
let base = 1, size = 1; const fingers = new Map(); let grip = 0, grab = 0, tap = null, seen2 = 0;
const say2 = (t) => { $('size').textContent = t; $('size').classList.add('on'); clearTimeout(sized.t); sized.t = setTimeout(() => $('size').classList.remove('on'), 3200); };
function sized(z, say = true) { size = Math.max(0.4, Math.min(4, z)); if (Math.abs(size - 1) < 0.04) size = 1; if (flatOnly) viz.s.zoom = base * size; else if (club) { /* The room grows, not the visual that is hidden. */ } else { viz.s.zoom = Math.max(1, base); viz.view = size * Math.min(1, base); } if (say) { $('size').textContent = `${Math.round(size * 100)}%`; $('size').classList.add('on'); clearTimeout(sized.t); sized.t = setTimeout(() => $('size').classList.remove('on'), 900); } }
$('in').onclick = () => { sized(size * 1.2); peek(); }; $('out').onclick = () => { sized(size / 1.2); peek(); }; const open = (e) => !e.target.closest('button,#card,#door,input,a') && g;
const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
addEventListener('pointerdown', (e) => { if (!open(e)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { grip = size / Math.max(20, apart()); tap = null; } else if (fingers.size === 1) { tap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; grab = e.timeStamp; if (club) { club.vx = club.vy = 0; club.goal = null; document.body.classList.add('grab'); } } });
addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; if (club && fingers.size === 1) { const [x, y] = tilt > 0 ? [dy, -dx] : tilt < 0 ? [-dy, dx] : [dx, dy]; club.drag(x, y, (e.timeStamp - grab) / 1000); grab = e.timeStamp; } if (fingers.size === 2) sized(grip * apart()); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size) { club?.let(); document.body.classList.remove('grab'); } const p = tap; tap = null; if (k === 'pointerup' && p && e.timeStamp - p.t < 350 && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12) { if (e.timeStamp - seen2 < 320) { sized(1); club?.home(); } else if (club && !tilt) club.tap(p.x, p.y); seen2 = e.timeStamp; if (theater) peek(document.body.classList.contains('peek')); } });
addEventListener('wheel', (e) => { if (!open(e)) return; e.preventDefault(); sized(size * Math.exp(-e.deltaY * (e.deltaMode ? 16 : 1) * 0.0012)); }, { passive: false }); for (const k of ['gesturestart', 'dblclick']) addEventListener(k, (e) => e.preventDefault());
let theater = false, by = '', lock = null;
/** In theater mode the buttons come back for a moment when you tap. */
function peek(off) { clearTimeout(peek.t); document.body.classList.toggle('peek', theater && !off); if (theater && !off) peek.t = setTimeout(() => peek(true), 3500); }
async function awake() { try { if (theater && g && !document.hidden) lock ||= await navigator.wakeLock?.request('screen'); else { lock?.release(); lock = null; } lock?.addEventListener?.('release', () => { lock = null; }, { once: true }); } catch { lock = null; } }
/** Phones: turning one sideways starts theater mode. When the phone is locked upright, or can't turn a page itself (iPhones), the page turns itself. tilt is 1 or -1 while it does. */
const apple = /iPhone|iPad/.test(navigator.userAgent), phone = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600, wide = () => innerWidth > innerHeight; let tilt = 0, held = 0, since = 0;
function lean(d) { if (tilt === d) return; tilt = d; document.body.classList.toggle('side', !!d); document.body.classList.toggle('left', d < 0); setTimeout(() => paintWave(true), 60); }
function stageOnly(on, how) {
  if (on === theater || (on && !g)) return; theater = on; by = how; document.body.classList.toggle('theater', on); $('wide').ariaLabel = $('wide').title = on ? 'Leave theater mode' : 'Theater mode'; if (on) peek(); else { peek(true); lean(0); } awake(); const r = document.documentElement;
  if (on && how === 'button') { const turn = () => { if (theater && phone && !wide()) lean(held || 1); }, full = r.requestFullscreen || r.webkitRequestFullscreen; if (!full) { turn(); return; } Promise.resolve(full.call(r, { navigationUI: 'hide' })).then(() => (phone ? screen.orientation.lock('landscape') : 0)).then(() => setTimeout(turn, 700), turn); }
  else if (!on) { try { screen.orientation?.unlock?.(); } catch { /* It was never locked. */ } const x = document.exitFullscreen || document.webkitExitFullscreen; if (document.fullscreenElement || document.webkitFullscreenElement) Promise.resolve(x.call(document)).catch(() => {}); }
}
function turned() { if (!phone) return; if (wide()) { lean(0); if (!theater) stageOnly(true, 'turn'); else if (!document.fullscreenElement) by = 'turn'; } else if (by === 'turn' && !tilt) stageOnly(false, ''); }
let asked = false; $('wide').onclick = () => { if (phone && !asked) { asked = true; try { window.DeviceMotionEvent?.requestPermission?.().catch(() => {}); } catch { /* Not here. */ } } stageOnly(!theater, 'button'); }; addEventListener('resize', turned); addEventListener('orientationchange', () => setTimeout(turned, 250)); for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && theater && by === 'button') stageOnly(false, ''); });
/** Which way the phone is held, felt by its motion sensor. Only needed while the phone keeps the page upright. iPhones ask first, so there it starts with the first press of the theater button. */
if (phone) addEventListener('devicemotion', (e) => {
  const q = e.accelerationIncludingGravity; if (!g || !q || q.x === null) return; const x = Math.abs(q.x), y = Math.abs(q.y), to = x > 7 && y < 4 ? Math.sign(q.x) * (apple ? -1 : 1) : y > 7 && x < 4 ? 0 : held; if (to !== held) { held = to; since = e.timeStamp; return; } if (!since || e.timeStamp - since < 800) return; since = 0; if (wide()) return;
  if (held && !theater) { stageOnly(true, 'turn'); lean(held); } else if (held && tilt) lean(held); else if (!held && tilt && by === 'turn') stageOnly(false, '');
});
addEventListener('keydown', (e) => { if (!g || (e.target.matches?.('input') && e.target.id !== 'vol')) return; if (e.key === 'f') stageOnly(!theater, 'button'); else if (e.key === 'Escape') stageOnly(false, ''); else if (e.key === '+' || e.key === '=') sized(size * 1.15); else if (e.key === '-') sized(size / 1.15); else if (club && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.id !== 'vol') { club.goal = null; club.vx = e.key === 'ArrowLeft' ? -420 : 420; } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (e.target.id === 'vol') return; e.preventDefault(); loud(vol + (e.key === 'ArrowUp' ? 0.05 : -0.05)); slider(true); } });
/** The page wears the host's skin. Players from before 1.5.1 don't send it, and then the colors come from the cover. */
const hex = (c) => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c), light = (c) => { const [r, q, b] = [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2); return r * 0.2126 + q * 0.7152 + b * 0.0722; };
function tint() {
  const p = g?.look?.pal, ok = Array.isArray(p) && p.length === 4 && p.every(hex), k = g?.look?.skin, skin = k && ['bg', 'text', 'dim', 'acc'].every((x) => hex(k[x])) ? k : null, r = document.documentElement, set = (n, v) => { if (v) r.style.setProperty(n, v); else r.style.removeProperty(n); };
  if (ok) viz.pal = p; if (hex(skin?.stage)) viz.bg = [1, 3, 5].map((i) => parseInt(skin.stage.slice(i, i + 2), 16) / 255); const [a, b] = skin ? [skin.acc, ok ? p[1] : skin.acc] : cover || (ok ? [p[2], p[1]] : ['#ff8f5c', '#a95cff']);
  ground = skin?.bg || '#0b0d17'; set('--a', a); set('--b', b); for (const n of ['bg', 'text', 'dim']) set('--' + n, skin?.[n]); set('--ink', hex(a) ? (light(a) > 0.3 ? '#14101a' : '#ffffff') : ''); r.classList.toggle('light', !!skin && light(skin.bg) > 0.4); document.querySelector('[name=theme-color]').content = skin?.bg || '#0b0d17'; setTimeout(() => paintWave(true), 1500);
}
$('other').onclick = () => { mine = mine + 1 >= (flatOnly ? FLAT : NICE).length ? -1 : mine + 1; look(); };
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, wv = $('wave'), wx = wv.getContext('2d'); let waveAt = '';
function paintWave(force) {
  const w = wv.clientWidth, h = wv.clientHeight, D = Math.min(3, devicePixelRatio || 1); if (!w) return; const part = now && el.duration ? el.currentTime / el.duration : 0, id = `${w}|${Math.round(part * w * D)}`; if (!force && id === waveAt) return; waveAt = id; if (wv.width !== Math.round(w * D)) { wv.width = Math.round(w * D); wv.height = Math.round(h * D); }
  wx.setTransform(D, 0, 0, D, 0, 0); wx.clearRect(0, 0, w, h); const c = getComputedStyle(document.documentElement), n = Math.floor(w / 5), gr = wx.createLinearGradient(0, 0, w, 0); const ink = c.getPropertyValue('--text') || '#fff'; gr.addColorStop(0, c.getPropertyValue('--b') || '#a95cff'); gr.addColorStop(1, c.getPropertyValue('--a') || '#ff8f5c');
  for (let i = 0; i < n; i++) { let v = 0.08; if (peaks) { const a = Math.floor((i / n) * peaks.length), b = Math.max(a + 1, Math.floor(((i + 1) / n) * peaks.length)); v = Math.max(0.08, ...peaks.subarray(a, b)); } const H = Math.max(3, v * h), on = (i + 0.5) / n <= part; wx.globalAlpha = on ? 1 : 0.32; wx.fillStyle = on ? gr : ink; wx.beginPath(); wx.roundRect(i * 5, (h - H) / 2, 3, H, 1.5); wx.fill(); } wx.globalAlpha = 1;
}
/** Few pixels only help when pixels are what holds the picture up. So it tries fewer, measures again, and goes back to sharp if that changed nothing, as on a phone that saves power by drawing 30 pictures a second. */
const LEAST = Math.min(dpr(), matchMedia('(pointer:coarse)').matches ? 1.4 : 0.9); let sum = 0, count = 0, before = 0, was = 0, stuck = false;
function pace(ms) {
  if (ms > 250) { sum = count = 0; return; } count++; if (count > 15) sum += ms; if (count < 75) return; const avg = sum / (count - 15); sum = count = 0;
  if (before) { if (avg > before * 0.9) { stuck = true; if (avg < 40) sharp = was; } before = 0; } else if (avg > 21 && !(stuck && avg < 40)) { if (sharp > LEAST + 0.01) { before = avg; was = sharp; sharp = Math.max(LEAST, sharp * 0.75); } else if (avg > 26 && !flatOnly && viz.s.extra?.length) { thin = Math.min(3, thin + 1); look(); } }
  viz.s.quality = sharp / dpr();
}
let last = 0, coarse = 0, same = 0;
function draw(t) {
  requestAnimationFrame(draw); if (!g || document.hidden) return; if (t === last && !coarse && ++same > 3) { coarse = 1; sync.near = 0.08; } if (!coarse && t - last < 7) return; const gap = t - last, dt = coarse ? 1 / 60 : Math.min(0.1, gap / 1000); last = t; along(dt); const d = now && el.duration; $('time').textContent = d ? clock(el.currentTime) : ''; $('left').textContent = d ? clock(el.duration) : ''; paintWave();
  if (club) { ear.hear(dt); club.size = size; club.draw(calm ? dt * 0.5 : dt, { time: run, playing: !!low && !el.paused, grid, level: ear.level, kick: ear.bx, pal: viz.pal, bg: ground }); if (!calm) $('cover').style.scale = 1 + ear.bx * 0.05; return; } viz.draw(calm ? dt * 0.3 : dt); if (!coarse) pace(gap); if (!calm) $('cover').style.scale = 1 + viz.bx * 0.05;
}
requestAnimationFrame(draw); if (local) window.__p = { el, viz, get grid() { return grid; }, get g() { return g; }, step };
