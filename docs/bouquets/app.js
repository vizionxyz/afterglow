/* Song bouquets: the buttons, forms and saving. */
{
  const F = Flora, $ = i => document.getElementById(i), DAY = 864e5
  const LIVE = location.protocol === 'https:' && !/claude/.test(location.hostname) || location.hostname === 'localhost' // the copy inside Claude can't make links
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } }
  const uid = () => Math.random().toString(36).slice(2, 10), wide = () => innerWidth > 820
  const cut = (s, n) => String(s ?? '').slice(0, n)
  const kinds = Object.keys(F.KINDS), colors = Object.keys(F.COLORS), papers = Object.keys(F.PAPERS)

  const spot = s => { s = String(s || '').trim(); let m = s.match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?|spotify:)(track|album|playlist|artist|episode|show)[/:]([A-Za-z0-9]{8,40})/); if (m) return `https://open.spotify.com/${m[1]}/${m[2]}`; m = s.match(/spotify\.link\/([A-Za-z0-9]{4,40})/); return m ? 'https://spotify.link/' + m[1] : '' }
  const clean = s => ({ id: /^[a-z0-9]{1,12}$/.test(s?.id) ? s.id : uid(), song: cut(s?.song, 80), artist: cut(s?.artist, 80), link: spot(s?.link), note: cut(s?.note, 280), who: cut(s?.who, 30), kind: kinds.includes(s?.kind) ? s.kind : 'rose', color: colors.includes(s?.color) ? s.color : 'ember', at: +s?.at || Date.now() })
  const cleanB = b => ({ to: cut(b?.to, 30), from: cut(b?.from, 30), paper: papers.includes(b?.paper) ? b.paper : 'dusk', ribbon: colors.includes(b?.ribbon) ? b.ribbon : 'ember', songs: (Array.isArray(b?.songs) ? b.songs : []).slice(0, 12).map(clean) })
  const S = (id, song, artist, kind, color, note, who, days = 9) => ({ id, song, artist, kind, color, note, who, link: '', at: Date.now() - days * DAY })
  const SAMPLE = { to: 'Juno', from: 'Sol', paper: 'dusk', ribbon: 'ember', songs: [
    S('a1', 'Space Song', 'Beach House', 'rose', 'ember', 'We drove home the long way and you let this one play twice.'), S('b2', 'Pink + White', 'Frank Ocean', 'peony', 'blush', 'This is what your kitchen sounds like on a Sunday.'),
    S('c3', 'Electric Feel', 'MGMT', 'lily', 'honey', 'You, dancing with a wooden spoon.'), S('d4', 'Nights', 'Frank Ocean', 'dahlia', 'wine', 'Wait for the middle. You know the part.'),
    S('e5', 'Apocalypse', 'Cigarettes After Sex', 'daisy', 'violet', 'For when it rains and you call me anyway.'), S('f6', 'Sweet Disposition', 'The Temper Trap', 'poppy', 'snow', "The first song you ever sent me. I still have the message."),
    S('g7', 'Midnight City', 'M83', 'tulip', 'sky', 'Windows down, no plan.')] }
  const PLOT = [S('h1', 'Space Song', 'Beach House', 'rose', 'ember', 'Planting the first one. Your turn.', 'Sol', 20), S('h2', 'Redbone', 'Childish Gambino', 'daisy', 'honey', 'Yellow, because of your raincoat.', 'Juno', 17), S('h3', 'Midnight City', 'M83', 'peony', 'violet', 'Windows down, no plan.', 'Sol', 14), S('h4', 'Dreams', 'Fleetwood Mac', 'lily', 'blush', 'My mom played this every summer.', 'Juno', 12), S('h5', 'Nights', 'Frank Ocean', 'dahlia', 'wine', 'Wait for the middle.', 'Sol', 9), S('h6', 'Myth', 'Beach House', 'tulip', 'sky', 'For the train ride back.', 'Juno', 6), S('h7', 'Electric Feel', 'MGMT', 'poppy', 'ember', 'You, dancing with a wooden spoon.', 'Sol', 4), S('h8', 'Ivy', 'Frank Ocean', 'rose', 'snow', 'I had this one stuck in my head all day.', 'Juno', 1.1)]

  let B = cleanB(store.get('bq-mine') || { songs: [] }), Gd = (store.get('bq-garden') || PLOT).map(clean), show = B, view = '', cur = -1, step = 0, received = false, sample = false, flower = { kind: 'rose', color: 'blush' }
  const songs = () => view === 'garden' || view === 'planter' ? Gd : show.songs
  const save = () => { store.set('bq-mine', B); store.set('bq-garden', Gd) }

  /* ---------- soft sounds ---------- */
  let ac, muted = !!store.get('bq-quiet')
  const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3], note = (i, when = 0, v = 1) => { if (muted) return; try { ac ||= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const T = ac.currentTime + when + .01, f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 720; a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(.045 * v, T + .14); a.gain.exponentialRampToValueAtTime(.0001, T + 2.1); f.connect(a).connect(ac.destination); for (const [m, d] of [[.5, 0], [1, 4], [1, -4]]) { const o = ac.createOscillator(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = NOTES[(i % 7 + 7) % 7] * m; o.detune.value = d; o.connect(f); o.start(T); o.stop(T + 2.2) } } catch {} }
  const sndUI = () => { $('sndOn').toggleAttribute('hidden', muted); $('sndOff').toggleAttribute('hidden', !muted); $('sndOn').style.display = muted ? 'none' : ''; $('sndOff').style.display = muted ? '' : 'none'; $('snd').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off') }
  $('snd').onclick = () => { muted = !muted; store.set('bq-quiet', muted); sndUI(); note(3) }; sndUI()
  let sayT; const say = s => { $('say').textContent = s; $('say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('say').classList.remove('on'), 3600) }

  /* ---------- small flower pictures for buttons ---------- */
  const thumbs = new Map(), thumb = (k, c, id = 'x') => { const key = k + c + id; if (!thumbs.has(key)) thumbs.set(key, F.drawFlower(F.flower(k, c, F.hash(id)), { size: 140, open: 1, pitch: k === 'tulip' ? .5 : 1.15, yaw: .12, spin: F.hash(id) % 6 })); const s = thumbs.get(key), o = F.canvas(140); o.getContext('2d').drawImage(s, 0, 0); return o }
  const btn = (kid, label, on, f) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.setAttribute('aria-pressed', on); b.append(kid); b.onclick = f; return b }
  const swatch = (a, b) => { const i = document.createElement('i'); i.style.background = `linear-gradient(140deg,${b},${a})`; return i }
  const picks = () => {
    $('kinds').replaceChildren(...kinds.map(k => btn(thumb(k, flower.color), F.KINDS[k], k === flower.kind, () => pick({ kind: k }))))
    $('colors').replaceChildren(...colors.map(c => btn(swatch(F.COLORS[c][1], F.COLORS[c][2]), F.COLORS[c][0], c === flower.color, () => pick({ color: c }))))
  }
  const pick = o => { Object.assign(flower, o); if (view === 'make' && cur >= 0) { Object.assign(B.songs[cur], o); save(); sync(); chips() } picks(); note(kinds.indexOf(flower.kind)) }
  const plus = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', 'M12 5v14M5 12h14'); s.append(p); return s }
  const chips = () => $('chips').replaceChildren(...B.songs.map((s, i) => btn(thumb(s.kind, s.color, s.id), s.song || 'Flower', i === cur, () => choose(i))), ...(B.songs.length < 12 ? [btn(plus(), 'Add a flower', cur < 0, () => choose(-1))] : []))
  const papersUI = () => {
    $('papers').replaceChildren(...papers.map(p => btn(swatch(F.PAPERS[p][1], F.PAPERS[p][2]), F.PAPERS[p][0], p === B.paper, () => { B.paper = p; save(); papersUI(); Scene.look(B); note(2) })))
    $('ribbons').replaceChildren(...colors.map(c => btn(swatch(F.COLORS[c][1], F.COLORS[c][2]), F.COLORS[c][0], c === B.ribbon, () => { B.ribbon = c; save(); papersUI(); Scene.look(B); note(4) })))
  }
  /* ---------- the song form, shared by the bouquet and the garden ---------- */
  const FIELDS = { song: 'fSong', artist: 'fArtist', link: 'fLink', note: 'fNote' }
  const fill = s => { for (const k in FIELDS) $(FIELDS[k]).value = s?.[k] || ''; $('fErr').hidden = true }
  const surprise = () => { const h = F.hash(uid()); flower = { kind: kinds[h % 7], color: colors[(h >>> 5) % 8] } }
  const choose = i => { cur = i; const s = B.songs[i]; fill(s); if (s) flower = { kind: s.kind, color: s.color }; else surprise(); $('fAdd').hidden = i >= 0; $('fDel').hidden = i < 0; picks(); chips(); ready(); $('mTitle').textContent = i < 0 ? B.songs.length ? 'Add a flower' : 'Add your first song' : 'Your bouquet'; $('fresh').hidden = !B.songs.length }
  const ready = () => { const ok = !!$('fSong').value.trim(); $('fAdd').disabled = !ok; $('pGo').disabled = !ok; $('next').disabled = !B.songs.length }
  const read = () => ({ song: $('fSong').value.trim(), artist: $('fArtist').value.trim(), link: spot($('fLink').value), note: $('fNote').value.trim(), ...flower })
  $('form').addEventListener('input', e => {
    if (e.target.id === 'fSong' && spot(e.target.value)) { $('fLink').value = e.target.value; e.target.value = ''; say('Got the link. What is the song called?') }
    const l = $('fLink').value.trim(); $('fErr').hidden = !l || !!spot(l) || l.length < 8
    if (view === 'make' && cur >= 0) { Object.assign(B.songs[cur], read()); save() } ready()
  })
  $('fAdd').onclick = () => { if (B.songs.length >= 12) return; const s = clean({ ...read(), id: uid(), at: Date.now() }); B.songs.push(s); save(); sync(); note(B.songs.length); say(`${s.song} is in the bouquet`); choose(-1); $('mScroll').scrollTo({ top: 0, behavior: 'smooth' }) }
  $('fresh').onclick = () => { const old = B; B = cleanB({ from: old.from }); show = B; save(); sync(); $('to').value = ''; choose(-1); say('Started a new one') }
  $('fDel').onclick = () => { B.songs.splice(cur, 1); save(); sync(); choose(-1) }
  for (const k of ['to', 'from']) $(k).oninput = e => { B[k] = e.target.value; save() }

  /* ---------- moving between views ---------- */
  const PANES = { home: 'home', make: 'maker', wrapped: 'wrapped', opened: 'opened', garden: 'gbar', planter: 'planter' }
  const sync = o => { Scene.set(songs(), o); Scene.look(show) }
  const pane = () => { const f = Scene.focused() >= 0; for (const k in PANES) $(PANES[k]).hidden = f || k !== view; $('card').hidden = !f }
  const go = v => {
    const was = view, inG = v === 'garden' || v === 'planter', wasG = was === 'garden' || was === 'planter'; view = v; Scene.focus(-1)
    if (v === 'make' || v === 'planter') { $(v === 'make' ? 'slotA' : 'slotB').append($('form')); $('fWhoL').hidden = v === 'make' }
    if (v === 'home' || v === 'make') { show = v === 'home' && !B.songs.length ? cleanB(SAMPLE) : B; received = sample = false }
    const apply = () => {
      if (inG !== wasG) { Scene.mode(inG ? 'garden' : 'bouquet'); if (!inG) Scene.openNow() }
      sync(inG !== wasG || !was ? { snap: true } : {})
      if (v === 'make' || (v === 'home' && was !== 'opened')) Scene.openNow()
    }
    if (was && inG !== wasG) { $('scene').classList.add('off'); setTimeout(() => { apply(); setTimeout(() => $('scene').classList.remove('off'), 160) }, 480) } else apply()
    $('tB').setAttribute('aria-pressed', !inG); $('tG').setAttribute('aria-pressed', inG)
    if (v === 'make') { tab(0); choose(B.songs.length ? 0 : -1); $('to').value = B.to; $('from').value = B.from; papersUI() }
    if (v === 'wrapped') { $('tagTo').textContent = show.to ? 'For ' + show.to : 'For you'; $('tagFrom').textContent = show.from ? 'from ' + show.from : '' ; $('tagFrom').hidden = !show.from }
    if (v === 'opened') { for (const i of ['share', 'edit']) $(i).hidden = received || sample; $('mine').hidden = !(received || sample); $('mine').textContent = received ? 'Make one back' : 'Make your own' }
    if (v === 'garden') { const n = new Set(Gd.map(s => s.who).filter(Boolean)).size; $('gInfo').textContent = `${Gd.length} ${Gd.length === 1 ? 'song' : 'songs'} from ${n} ${n === 1 ? 'person' : 'people'}. Drag to look around, tap a flower to read it.` }
    if (v === 'planter') { surprise(); fill(); picks(); $('fAdd').hidden = $('fDel').hidden = true; $('fWho').value = store.get('bq-me') || ''; ready(); $('pScroll').scrollTop = 0 }
    if (v === 'garden' && Gd.every(s => PLOT.some(p => p.id === s.id))) $('gInfo').textContent = 'A sample garden. Drag to look around, tap a flower to read it, and plant a song to start your own.'
    pane()
  }
  const tidy = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search) }
  const tab = s => { step = s; $('stepA').hidden = s; $('stepB').hidden = !s; $('back').hidden = !s; $('next').textContent = s ? 'Wrap it up' : 'Next, the wrapping'; $('mScroll').scrollTop = 0; ready() }
  const wrapUp = () => { Scene.wrap(); go('wrapped'); note(0); note(2, .25) }
  $('make').onclick = $('mine').onclick = () => { tidy(); go('make') }; $('demo').onclick = () => { show = cleanB(SAMPLE); received = false; sample = true; Scene.wrap(); go('wrapped') }
  $('next').onclick = () => step ? wrapUp() : tab(1); $('back').onclick = () => tab(0)
  const unwrap = () => { if (view !== 'wrapped') return; Scene.unwrap(); go('opened'); [0, 2, 4, 5].forEach((n, i) => note(n, .1 + i * .35, .9)) }
  $('open').onclick = unwrap; $('again').onclick = wrapUp; $('edit').onclick = () => go('make')
  $('tB').onclick = () => { if (view === 'garden' || view === 'planter') go('home'); else if (view !== 'home') go('home') }; $('tG').onclick = () => view !== 'garden' && go('garden')
  $('plant').onclick = () => go('planter'); $('pNo').onclick = () => go('garden')
  $('pGo').onclick = () => { const s = clean({ ...read(), who: $('fWho').value.trim(), id: uid(), at: Date.now() }); store.set('bq-me', s.who); Gd = Gd.filter(x => !PLOT.some(p => p.id === x.id)); Gd.push(s); save(); go('garden'); note(Gd.length); note(Gd.length + 2, .3); setTimeout(() => focus(Gd.length - 1), 500) }

  /* ---------- links: the whole bouquet travels inside the link, nothing is stored ---------- */
  const pack = async b => { const s = new Blob([JSON.stringify(b)]).stream().pipeThrough(new CompressionStream('deflate-raw')), u = new Uint8Array(await new Response(s).arrayBuffer()); let t = ''; for (const x of u) t += String.fromCharCode(x); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
  const unpack = async t => { const u = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()) }
  const slim = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''))
  const give = async (tag, data, done) => {
    if (!LIVE) return say('Links only work on the website. This is the preview.')
    const link = pack(data).then(p => location.href.split('#')[0] + '#' + tag + '=' + p)
    try { // Safari wants the copy to start inside the tap, before the link is ready
      if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': link.then(t => new Blob([t], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await link); say(done)
    } catch { try { await navigator.clipboard.writeText(await link); say(done) } catch { say("The link couldn't be copied. Try again.") } }
  }
  $('share').onclick = () => { const { songs, ...b } = show; give('g', { ...slim(b), songs: songs.map(({ at, who, ...s }) => slim(s)) }, 'Link copied. Send it to them.') }
  $('invite').onclick = () => give('p', { songs: Gd.map(slim) }, 'Link copied. They plant a song, then send you the garden back.')
  // a garden that arrives in a link joins the one already here, so it can go back and forth
  const join = d => { const l = (Array.isArray(d?.songs) ? d.songs : []).slice(0, 200).map(clean), sample = x => PLOT.some(p => p.id === x.id), mine = Gd.filter(x => !sample(x)), have = new Set(mine.map(s => s.id)), add = l.filter(s => !have.has(s.id)); if (!l.length) return 0; Gd = (mine.length ? [...mine, ...add.filter(s => !sample(s))] : l).sort((a, b) => a.at - b.at); save(); return add.length }

  /* ---------- one flower up close ---------- */
  const ago = t => { const d = Math.floor((Date.now() - t) / DAY); return d < 1 ? 'today' : d < 2 ? 'yesterday' : `${d} days ago` }
  const focus = i => {
    const l = songs(); if (i >= 0) { const s = l[i]; if (!s) return; Scene.focus(i); $('cSong').textContent = s.song; $('cArtist').textContent = s.artist; $('cNote').textContent = s.note; $('cNote').hidden = !s.note
      const bud = view === 'garden' && Date.now() - s.at < 2 * DAY; $('cWho').textContent = view === 'garden' ? `Planted ${s.who ? 'by ' + s.who + ' ' : ''}${ago(s.at)}${bud ? '. Still a bud, it opens up over two days.' : ''}` : ''
      $('cGo').href = s.link || 'https://open.spotify.com/search/' + encodeURIComponent((s.song + ' ' + s.artist).trim()); $('cGoT').textContent = s.link ? 'Open in Spotify' : 'Find it on Spotify'
      const c = $('card'); c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; note(kinds.indexOf(s.kind) + i) } else Scene.focus(-1)
    pane()
  }
  const move = d => { const n = songs().length; if (n) focus(((Scene.focused() < 0 ? (d > 0 ? -1 : 0) : Scene.focused()) + d + n) % n) }
  $('cPrev').onclick = () => move(-1); $('cNext').onclick = () => move(1); $('cClose').onclick = () => focus(-1)
  Scene.tap(i => { if (view === 'wrapped') unwrap(); else if (view === 'make') { if (i >= 0) { tab(0); choose(i); note(i) } } else if (view !== 'planter') focus(i) })
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || !['home', 'opened', 'garden'].includes(view)) return; if (e.key === 'Escape') focus(-1); else if (e.key === 'ArrowRight') move(1); else if (e.key === 'ArrowLeft') move(-1) })

  /* the picture fills whatever the panels leave free */
  Scene.area(() => {
    const W = innerWidth, H = innerHeight, box = (x, y, w, h) => ({ x, y, w, h }), el = Scene.focused() >= 0 ? $('card') : $(PANES[view]), r = el.getBoundingClientRect()
    if (Scene.focused() >= 0) return wide() ? box(0, 60, r.left || W * .6, H - 60) : box(0, 64, W, Math.max(180, r.top - 76))
    if (view === 'garden') return box(0, 0, W, H); if (view === 'planter') return wide() ? box(410, 0, W - 410, H) : box(0, 0, W, H * .5)
    if (view === 'home') return wide() ? box(W * .42, 70, W * .56, H - 90) : box(0, 64, W, Math.max(200, r.top - 74))
    if (view === 'make') return wide() ? box(410, 70, W - 410, H - 90) : box(0, 62, W, H * .44 - 66)
    return box(0, 66, W, Math.max(200, r.top - 76))
  })
  window.BQ = { pack, unpack, go, focus, unwrap, step: Scene.step, stop: Scene.stop }
  const boot = async () => {
    const gm = location.hash.match(/^#p=([\w-]+)$/); if (gm) { try { const n = join(await unpack(gm[1])); go('garden'); $('scene').classList.remove('off'); tidy(); say(n ? `${n} new ${n === 1 ? 'song' : 'songs'} in the garden` : 'Your garden already has all of these'); return Scene.start() } catch {} }
     const m = location.hash.match(/^#g=([\w-]+)$/); if (m) { try { show = cleanB(await unpack(m[1])); if (show.songs.length) { received = true; Scene.wrapNow(); go('wrapped'); received = true; return Scene.start() } } catch {} show = B } go('home'); Scene.start() }
  boot(); addEventListener('hashchange', () => /^#[gp]=/.test(location.hash) && location.reload())
}
