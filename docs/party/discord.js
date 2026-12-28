/** The party page as an activity inside a Discord call. Discord shows the page in a frame and passes everything through its own address, so the page talks to the server by way of "/live" there. */
const q = new URLSearchParams(location.search), HOME = /^(\d+)\.discordsays\.com$/.exec(location.hostname), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const FROM = /^https:\/\/((ptb|canary)\.)?discord(app)?\.com$/, call = q.get('instance_id') || '';
/** The voice channel this was opened in. */
export const channel = q.get('channel_id') || '';
export const inside = !!((HOME || local) && q.get('frame_id') && call);
export const server = HOME ? `wss://${location.host}/live` : '';
/** The party this was opened with, when it came from a party's own Discord link. */
export const given = q.get('custom_id') || '';
const tell = (op, m) => (parent.opener || parent).postMessage([op, m], document.referrer || '*');
/** Until the page says hello, Discord keeps its loading screen up. */
export function hello() { if (inside) tell(0, { v: 1, encoding: 'json', client_id: HOME?.[1] || '0', frame_id: q.get('frame_id'), sdk_version: '2.5.0' }); }
let ready = false; const waiting = [];
addEventListener('message', (e) => { if (!inside || !(FROM.test(e.origin) || (local && e.origin === location.origin)) || !Array.isArray(e.data)) return; const [op, m] = e.data; if (op === 1 && m?.evt === 'READY') { ready = true; for (const f of waiting.splice(0)) f(); } });
/** Links can't leave the frame by themselves. Discord asks first and then opens them. */
export function openOut(url) { const f = () => tell(1, { cmd: 'OPEN_EXTERNAL_LINK', args: { url }, nonce: crypto.randomUUID() }); if (ready) f(); else waiting.push(f); }

/* One person brings the party link, and everyone else in the call gets it. It is kept under a name and locked with a key that are both made from the call's own id, so the server can't read it. */
const text = new TextEncoder(), hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(s))), b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const place = async (base) => `${base.replace(/^ws/, 'http')}/i/${b64(await hash('afterglow call ' + call)).slice(0, 22)}`, lock = async () => crypto.subtle.importKey('raw', await hash('afterglow key ' + call), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function recall(base) { try { const r = await fetch(await place(base), { cache: 'no-store' }); if (r.status !== 200) return ''; const b = un64(await r.text()); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await lock(), b.subarray(12))); } catch { return ''; } }
export async function share(base, link) { try { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(), text.encode(link))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); await fetch(await place(base), { method: 'PUT', body: b64(b) }); } catch { /* The others can still paste it. */ } }
