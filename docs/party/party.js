/** Listening parties. The host sends each song to the guests before it plays, everyone lines up their clocks, and then all of them play the same moment.
 *  Everything is locked with a key that only travels in the link, so the server in between can't look inside. */
const PART = 128 * 1024, AHEAD = 16, KEEP = 3, BIG = 14e6, text = new TextEncoder(), untext = new TextDecoder(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), rnd = () => crypto.getRandomValues(new Uint8Array(16));
export const readLink = (s) => { const m = /([\w-]{22})\.([\w-]{22})\s*$/.exec(s || ''); return m && { room: m[1], key: m[2] }; };
const say = (s, n) => String(s ?? '').slice(0, n);

/** One locked line to the server. */
class Line extends EventTarget {
  constructor(server, { room, key }, token) { super(); Object.assign(this, { url: `${server}/r/${room}${token ? `?host=${token}` : ''}`, raw: key, token, tries: 0, chain: Promise.resolve() }); this.open(); }
  async open() {
    this.key ||= await crypto.subtle.importKey('raw', un64(this.raw), 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.off) return; const ws = this.ws = new WebSocket(this.url); ws.binaryType = 'arraybuffer';
    ws.onmessage = ({ data }) => { this.chain = this.chain.then(() => this.take(data)).catch(() => {}); };
    ws.onopen = () => { this.was = true; this.tries = 0; }; ws.onclose = (e) => { if (this.off || this.ws !== ws) return; if (e.code === 4002 || e.code === 4000 || (!this.was && this.tries >= 1) || this.tries >= 8) { this.off = true; this.emit('over', this.was ? 'over' : 'none'); return; } this.emit('lost'); setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.tries++)); };
  }
  emit(k, detail) { this.dispatchEvent(new CustomEvent(k, { detail })); }
  async take(d) {
    if (typeof d === 'string') { this.emit('server', JSON.parse(d)); return; } const from = new DataView(d).getUint32(0), u = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(d, 4, 12) }, this.key, new Uint8Array(d, 16)));
    if (u[0] === 0) this.emit('msg', { from, m: JSON.parse(untext.decode(u.subarray(1))) }); else if (u[0] === 1) { const v = new DataView(u.buffer); this.emit('part', { n: v.getUint32(1), i: v.getUint32(5), bytes: u.slice(9) }); }
  }
  async raws(u, to) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, u)), o = new Uint8Array(16 + c.length); new DataView(o.buffer).setUint32(0, to); o.set(iv, 4); o.set(c, 16); if (this.ws?.readyState !== 1) return false; this.ws.send(o); return true; }
  send(m, to = 0) { const t = text.encode(JSON.stringify(m)), u = new Uint8Array(1 + t.length); u.set(t, 1); return this.key ? this.raws(u, to) : Promise.resolve(false); }
  part(n, i, bytes, to = 0) { const u = new Uint8Array(9 + bytes.length), v = new DataView(u.buffer); u[0] = 1; v.setUint32(1, n); v.setUint32(5, i); u.set(bytes, 9); return this.raws(u, to); }
  get full() { return (this.ws?.bufferedAmount || 0) > 1e6; }
  close(end) { if (this.off) return; this.off = true; try { if (end) this.ws.send('end'); } catch { /* Not open. */ } this.ws?.close(); }
}

/** api: where() what is playing now {n?, track, on, at, rate, keep}; load(track) its file as bytes; pic(track) a small cover as a data address, or ''; pack(bytes) a smaller file; name. */
export class Host extends EventTarget {
  constructor(server, api) {
    super(); this.id = { room: b64(rnd()), key: b64(rnd()) }; Object.assign(this, { api, songs: [], guests: new Map(), left: new Map(), extra: {}, n: 0, on: false }); const l = this.line = new Line(server, this.id, b64(rnd()));
    l.addEventListener('server', ({ detail: m }) => { if (m.t === 'hello') { this.on = true; for (const id of [...this.guests.keys()]) if (!m.guests.includes(id)) this.guests.delete(id); m.guests.forEach((id) => this.meet(id)); this.tick(); this.change(); } else if (m.t === 'join') this.meet(m.id); else if (m.t === 'gone') { const g = this.guests.get(m.id); this.guests.delete(m.id); if (g?.name) { this.left.set(g.name, performance.now()); this.people(); } this.change(); } });
    l.addEventListener('msg', ({ detail }) => this.hear(detail.from, detail.m)); l.addEventListener('over', () => { this.on = false; this.over = true; clearInterval(this.beat); this.dispatchEvent(new Event('over')); }); l.addEventListener('lost', () => { this.on = false; this.change(); }); this.beat = setInterval(() => this.tick(), 4000);
  }
  get link() { return `${this.id.room}.${this.id.key}`; }
  change() { this.dispatchEvent(new Event('change')); }
  get here() { return [...this.guests.values()].filter((g) => g.name); }
  meet(id) { if (!this.guests.has(id)) this.guests.set(id, { id, name: '', have: new Set(), got: {}, seen: performance.now(), due: 0 }); for (const s of this.songs) if (s.meta) this.line.send(s.meta, id); for (const m of Object.values(this.extra)) this.line.send(m, id); }
  /** What goes with the song: 'info' about it, and the 'look' of the visuals. Sent again only when it changed. */
  also(t, d) { const m = { ...d, t }; if (JSON.stringify(m) === JSON.stringify(this.extra[t])) return; this.extra[t] = m; if (this.on) this.line.send(m); }
  people() { this.line.send({ t: 'people', host: this.api.name(), who: this.here.map((g) => g.name) }); }
  hear(id, m) {
    const g = this.guests.get(id); if (!g || !m) return; g.seen = performance.now();
    if (m.t === 'ping') this.line.send({ t: 'pong', a: m.a, h: performance.now() }, id);
    else if (m.t === 'name') { const first = !g.name; g.name = say(m.name, 24).trim() || 'Someone'; this.people(); this.tick(); this.change(); if (first) this.dispatchEvent(new CustomEvent('join', { detail: { name: g.name, back: performance.now() - (this.left.get(g.name) ?? -1e9) < 60000 } })); }
    else if (m.t === 'got') g.got[m.n] = m.i; else if (m.t === 'have') { g.have.add(m.n); this.change(); }
    else if (m.t === 'need' && Array.isArray(m.parts)) this.again(g, m.n, m.parts.slice(0, 64));
    else if (m.t === 'react' && g.name && performance.now() > g.due) { g.due = performance.now() + 150; this.react(say(m.e, 8), g.name); }
  }
  react(e, name = this.api.name()) { if (this.on) this.line.send({ t: 'react', e, name }); this.dispatchEvent(new CustomEvent('react', { detail: { e, name } })); }
  async again(g, n, parts) { const s = this.songs.find((x) => x.n === n); if (!s?.bytes || g.busy) return; g.busy = true; try { for (const i of parts) { if (!(i >= 0 && i < s.parts)) continue; while (this.line.full) await wait(20); await this.line.part(n, i, s.bytes.subarray(i * PART, (i + 1) * PART), g.id); } } finally { g.busy = false; } }
  /** Gets a song to everybody. Resolves to its number, or 0 if it can't be sent. */
  share(track) {
    let s = this.songs.find((x) => x.track === track); if (s) return s.ready; s = { track, n: ++this.n, bytes: null }; this.songs.push(s); while (this.songs.length > KEEP) { const old = this.songs.findIndex((x) => x.track !== this.now && x !== s); if (old < 0) break; this.songs.splice(old, 1); }
    s.ready = (async () => { try {
      let b = await this.api.load(track), type = ''; if (b.length > BIG || /\.(wav|flac|aiff?)$/i.test(track.path)) { b = await this.api.pack(b); type = 'audio/ogg'; } if (!b || b.length > 6e7) return 0; s.bytes = b; s.parts = Math.ceil(b.length / PART);
      s.meta = { t: 'song', n: s.n, title: say(track.title, 200), artist: say(track.artist, 200), album: say(track.album, 200), dur: track.dur || 0, size: b.length, parts: s.parts, type, pic: await this.api.pic(track) }; await this.line.send(s.meta); this.push(s); return s.n; } catch (e) { console.warn('party', e); return 0; } })(); return s.ready;
  }
  /** One copy goes up, and the server hands it to everyone. It never runs far ahead of the slowest guest who is still answering. */
  push(s) { this.queue = (this.queue || Promise.resolve()).then(async () => { if (!this.guests.size) return; for (let i = 0; i < s.parts && !this.over && this.songs.includes(s); i++) { const from = performance.now(); while (!this.over && (this.line.full || (performance.now() - from < 6000 && this.here.some((g) => !g.slow && (g.got[s.n] ?? -1) < i - AHEAD)))) await wait(15); if (performance.now() - from >= 6000) for (const g of this.here) if ((g.got[s.n] ?? -1) < i - AHEAD) g.slow = true; await this.line.part(s.n, i, s.bytes.subarray(i * PART, (i + 1) * PART)); } }).catch(() => {}); }
  waiting(n) { return this.here.filter((g) => !g.have.has(n)); }
  /** Tells everyone what is playing and where it is. */
  tick() { if (!this.on) return; const w = this.api.where(), s = w.track && this.songs.find((x) => x.track === w.track); this.now = w.track; this.line.send({ t: 'at', n: s?.n || 0, on: !!w.on && !!s, at: w.at, h: performance.now(), rate: w.rate, keep: w.keep }); }
  end() { clearInterval(this.beat); this.over = true; this.line.close(true); }
}

export class Guest extends EventTarget {
  constructor(server, link, name) {
    super(); Object.assign(this, { name, songs: new Map(), pings: [], off: null, cuts: 0, state: null, info: null, look: null, host: '', who: [], on: false }); const l = this.line = new Line(server, link);
    l.addEventListener('server', ({ detail: m }) => { if (m.t === 'hello') { this.on = m.host; l.send({ t: 'name', name }); for (const s of this.songs.values()) if (s.url) l.send({ t: 'have', n: s.n }); /* After a dropped connection the host would wait for songs we already hold. */ for (let i = 0; i < 5; i++) setTimeout(() => this.ping(), i * 120); } else if (m.t === 'host') this.on = m.on; if (m.t === 'host' && m.on) l.send({ t: 'name', name }); this.change(); });
    l.addEventListener('msg', ({ detail }) => this.hear(detail.m)); l.addEventListener('part', ({ detail }) => this.part(detail)); l.addEventListener('lost', () => { this.on = false; this.change(); });
    l.addEventListener('over', ({ detail }) => { this.stop(); this.dispatchEvent(new CustomEvent('over', { detail })); }); this.beat = setInterval(() => { this.ping(); this.chase(); }, 2500);
  }
  change() { this.dispatchEvent(new Event('change')); }
  ping() { this.line.send({ t: 'ping', a: performance.now() }); }
  hear(m) {
    if (m.t === 'pong') { const b = performance.now(), p = { trip: b - m.a, off: m.h - (m.a + b) / 2 }; if (!(p.trip >= 0)) return; this.lined(p); }
    else if (m.t === 'song' && !this.songs.has(m.n) && m.parts > 0 && m.parts < 600) { this.songs.set(m.n, { ...m, title: say(m.title, 200), artist: say(m.artist, 200), album: say(m.album, 200), pic: /^data:image\/(jpeg|webp|png);base64,/.test(m.pic || '') ? m.pic : '', bits: new Array(m.parts), left: m.parts, late: performance.now() }); this.trim(m.n); this.change(); }
    else if (m.t === 'at') { this.state = this.steady(m); this.dispatchEvent(new Event('at')); } else if (m.t === 'people') { this.host = say(m.host, 24); this.who = (m.who || []).slice(0, 20).map((x) => say(x, 24)); this.change(); }
    else if (m.t === 'info') { this.info = { n: m.n, mood: say(m.mood, 24), key: say(m.key, 12), bpm: +m.bpm || 0, next: say(m.next, 200) }; this.change(); } else if (m.t === 'voice') { this.voice = say(m.ch, 30); this.change(); this.dispatchEvent(new Event('at')); } else if (m.t === 'look') { this.look = m; this.dispatchEvent(new Event('look')); }
    else if (m.t === 'react') this.dispatchEvent(new CustomEvent('react', { detail: { e: say(m.e, 8), name: say(m.name, 24) } }));
  }
  /** The quickest answer tells the difference between the two clocks best. It is followed gently, because one odd answer must not move the music. */
  lined(p) {
    const best = () => { const t = Math.min(...this.pings.map((x) => x.trip)) + 12, l = this.pings.filter((x) => x.trip <= t), sum = (k) => l.reduce((a, x) => a + x[k], 0) / l.length; return { trip: sum('trip'), off: sum('off') }; }; if (this.pings.length) { const b = best(); if (Math.abs(p.off - b.off) > (p.trip + b.trip) / 2 + 150) this.pings = []; } // Two answers that can't both be true: a clock stood still for a while, as phones do when they sleep.
    this.pings.push(p); if (this.pings.length > 40) this.pings.shift(); const to = best().off, d = to - (this.off ?? 1e9); this.off = this.pings.length < 7 || Math.abs(d) > 250 ? to : this.off + d * 0.2;
  }
  /** Small differences between two reports are measuring noise and get averaged out. A large one means the host moved in the song. */
  steady(m) {
    const a = this.state; if (!a || a.n !== m.n || !a.on || !m.on || a.rate !== m.rate) { this.cuts++; return m; } const at = a.at + ((m.h - a.h) / 1000) * a.rate, d = m.at - at; if (!(Math.abs(d) < 0.3)) { this.cuts++; return m; } return { ...m, at: at + d * 0.25 };
  }
  trim(n) { for (const [k, s] of this.songs) if (k < n - 3 && k !== this.state?.n) { if (s.url) { const u = s.url; setTimeout(() => URL.revokeObjectURL(u), 5000); } this.songs.delete(k); } }
  part({ n, i, bytes }) {
    const s = this.songs.get(n); if (!s || s.url || i >= s.parts || s.bits[i]) return; s.bits[i] = bytes; s.left--; s.late = performance.now(); if (i % 4 === 3 || !s.left) this.line.send({ t: 'got', n, i });
    if (!s.left) { s.blob = new Blob(s.bits, { type: s.type || 'audio/mpeg' }); s.bits = null; s.url = URL.createObjectURL(s.blob); this.line.send({ t: 'have', n }); this.dispatchEvent(new CustomEvent('song', { detail: s })); }
    if (!s.left || i % 8 === 0) this.change();
  }
  /** Asks again for pieces that went missing, or that were sent before we came in. */
  chase() { for (const s of this.songs.values()) if (s.left && !s.url && performance.now() - s.late > 1500) { const p = []; for (let i = 0; i < s.parts && p.length < 64; i++) if (!s.bits[i]) p.push(i); this.line.send({ t: 'need', n: s.n, parts: p }); } }
  /** Where the host's song is this very moment, in seconds. */
  spot() { const a = this.state; if (!a || this.off === null) return null; return a.at + (a.on ? ((performance.now() + this.off - a.h) / 1000) * a.rate : 0); }
  react(e) { this.line.send({ t: 'react', e }); }
  stop() { clearInterval(this.beat); for (const s of this.songs.values()) if (s.url) URL.revokeObjectURL(s.url); this.songs.clear(); this.line.close(); }
}

/** Keeps a guest on the host's moment without anyone hearing it. Every jump and every change of speed can be a gap in the sound, so a song is put in place once, as it starts, and then left alone. Two clocks drift apart by a few hundredths of a second in a whole song, which nobody hears. */
export class Keep {
  constructor(near = 0.03) { this.near = near; this.jump = 0; this.start(true); }
  /** A new song, or the host moved. quiet: nobody hears it yet, so it may take a few tries to get it exactly right. */
  start(quiet = false) { this.list = []; this.quiet = quiet; this.tries = quiet ? 4 : 1; this.set = false; this.err = 0; }
  /** e: how far behind we are, in seconds. Says whether to jump now. */
  take(e, now) {
    const l = this.list; l.push(e); if (l.length > 16) l.shift(); const s = [...l].sort((a, b) => a - b), m = this.err = s[s.length >> 1], far = Math.abs(m), learn = (k) => { if (far < 1) this.jump = Math.max(0, Math.min(0.5, this.jump + m * k)); };
    if (!this.set) { if (l.length < 4) return false; if (this.tries > 0 && far > (this.quiet ? this.near : Math.max(0.09, this.near))) { learn(1); this.tries--; this.last = now; this.list = []; return true; } this.set = true; learn(0.5); return false; }
    // Far off for four seconds in a row: the device was asleep or stood still. Only then is a jump better than leaving it.
    if (l.length < 16 || !l.every((x) => x * m > 0 && Math.abs(x) > 0.3) || now - (this.last ?? -1e9) < 10000) return false; this.last = now; this.list = []; return true;
  }
}

/* ---------- a smaller copy of big files: Opus sound in an Ogg file ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, i) => { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1; return r >>> 0; });
function page(packets, gran, seq, flag) {
  const lace = []; for (const p of packets) { let n = p.length; while (n >= 255) { lace.push(255); n -= 255; } lace.push(n); } const size = packets.reduce((a, p) => a + p.length, 0), u = new Uint8Array(27 + lace.length + size), v = new DataView(u.buffer);
  u.set(text.encode('OggS')); u[5] = flag; v.setUint32(6, gran % 2 ** 32, true); v.setUint32(10, Math.floor(gran / 2 ** 32), true); v.setUint32(14, 0x41474c57, true); v.setUint32(18, seq, true); u[26] = lace.length; u.set(lace, 27); let o = 27 + lace.length; for (const p of packets) { u.set(p, o); o += p.length; }
  let c = 0; for (const b of u) c = ((c << 8) ^ CRC[((c >>> 24) ^ b) & 255]) >>> 0; v.setUint32(22, c, true); return u;
}
export async function pack(bytes, rate = 192000) {
  const au = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)), L = au.getChannelData(0), R = au.getChannelData(Math.min(1, au.numberOfChannels - 1)), n = au.length, pk = []; let bad = null, skip = 312;
  const enc = new AudioEncoder({ output: (c, m) => { const d = m?.decoderConfig?.description; if (d) { const q = new Uint8Array(d.buffer || d); if (q.length >= 12) skip = q[10] | (q[11] << 8); } const u = new Uint8Array(c.byteLength); c.copyTo(u); pk.push([u, Math.round((c.duration || 20000) * 0.048)]); }, error: (e) => { bad = e; } }); enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: rate });
  for (let i = 0; i < n + 960 && !bad; i += 48000) { const m = Math.min(48000, n + 960 - i), b = new Float32Array(m * 2); b.set(L.subarray(i, Math.min(n, i + m))); b.set(R.subarray(i, Math.min(n, i + m)), m); const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round((i / 48000) * 1e6), data: b }); enc.encode(a); a.close(); while (enc.encodeQueueSize > 8) await wait(4); }
  await enc.flush(); enc.close(); if (bad) throw bad; const head = new Uint8Array(19), v = new DataView(head.buffer); head.set(text.encode('OpusHead')); head[8] = 1; head[9] = 2; v.setUint16(10, skip, true); v.setUint32(12, 48000, true); const tag = new Uint8Array(25); tag.set(text.encode('OpusTags')); tag[8] = 9; tag.set(text.encode('Afterglow'), 12);
  const out = [page([head], 0, 0, 2), page([tag], 0, 1, 0)]; let g = 0, q = [], lace = 0, seq = 2; pk.forEach(([u, d], k) => { q.push(u); lace += Math.floor(u.length / 255) + 1; g += d; const last = k === pk.length - 1; if (last || q.length >= 50 || lace > 240) { out.push(page(q, last ? Math.min(g, n + skip) : g, seq++, last ? 4 : 0)); q = []; lace = 0; } });
  const all = new Uint8Array(out.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of out) { all.set(p, o); o += p.length; } return all;
}
