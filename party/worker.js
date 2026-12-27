/** The front door for listening parties. It hands messages between a host and their guests and never sees what is in them: everything is locked with a key that is only in the link. Nothing is stored except who the host is. */
const MOST = 20, BIGGEST = 300000, AWAY = 120000;
export default {
  async fetch(req, env) {
    const u = new URL(req.url), room = /^\/r\/([\w-]{22})$/.exec(u.pathname)?.[1];
    if (!room || req.headers.get('Upgrade') !== 'websocket') return new Response('Afterglow listening parties', { status: room ? 426 : 404 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
  },
};
export class Room {
  constructor(ctx) { this.ctx = ctx; }
  async fetch(req) {
    const token = new URL(req.url).searchParams.get('host'), now = await this.ctx.storage.get('host'); let id = 0;
    if (token) { if (!/^[\w-]{22}$/.test(token) || (now && now !== token)) return new Response('Taken', { status: 403 }); if (!now) await this.ctx.storage.put('host', token); await this.ctx.storage.deleteAlarm(); for (const w of this.ctx.getWebSockets('host')) w.close(4000, 'moved'); }
    else { if (!now) return new Response('No such party', { status: 404 }); if (this.ctx.getWebSockets('guest').length >= MOST) return new Response('Full', { status: 409 }); id = crypto.getRandomValues(new Uint32Array(1))[0] || 1; }
    const [mine, theirs] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(theirs, id ? ['guest', 'g' + id] : ['host']); theirs.serializeAttachment({ id });
    theirs.send(JSON.stringify({ t: 'hello', id, guests: id ? undefined : this.ctx.getWebSockets('guest').map((w) => w.deserializeAttachment().id), host: this.ctx.getWebSockets('host').length > 0 }));
    if (id) this.tell('host', { t: 'join', id }); else this.tell('guest', { t: 'host', on: true });
    return new Response(null, { status: 101, webSocket: mine });
  }
  tell(tag, m) { const s = typeof m === 'object' && !(m instanceof ArrayBuffer) ? JSON.stringify(m) : m; for (const w of this.ctx.getWebSockets(tag)) { try { w.send(s); } catch { /* It is on its way out. */ } } }
  /** Messages start with four bytes: from the host, who they are for (0 is everyone); from a guest, room for the server to write who sent it. */
  webSocketMessage(ws, m) {
    if (typeof m === 'string') { if (m === 'end' && !ws.deserializeAttachment().id) return this.end(); return undefined; } if (m.byteLength < 5 || m.byteLength > BIGGEST) return ws.close(4001, 'size');
    const { id } = ws.deserializeAttachment(), v = new DataView(m); if (id) { v.setUint32(0, id); this.tell('host', m); } else { const to = v.getUint32(0); this.tell(to ? 'g' + to : 'guest', m); } return undefined;
  }
  async webSocketClose(ws) { const { id } = ws.deserializeAttachment(); if (id) this.tell('host', { t: 'gone', id }); else if (!this.ctx.getWebSockets('host').some((w) => w !== ws)) { this.tell('guest', { t: 'host', on: false }); await this.ctx.storage.setAlarm(Date.now() + AWAY); } }
  webSocketError(ws) { return this.webSocketClose(ws); }
  alarm() { return this.end(); }
  async end() { for (const w of this.ctx.getWebSockets()) w.close(4002, 'over'); await this.ctx.storage.deleteAll(); }
}
