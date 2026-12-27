/** Emoji for the visuals: ready-made sets, and small pictures of them for the shaders and toys. */
export const EMOJI_SETS = { Party: '🎉🥳✨🪩🎈🍾💃🎊', Hearts: '💖❤️💜💙💛💘💕🖤', Heat: '🔥💥⚡🌶️🥵☄️🧨🌋', Space: '🚀🪐🌙⭐👽🛸🌎💫', Animals: '🐸🐱🐶🦊🐼🦋🐙🐝', Snacks: '🍕🍓🍩🍉🍒🥑🍦🧋', Spooky: '👻💀🎃🕷️🦇🧛🕸️🔮', Faces: '😎🤪😍🤯😂🥹😈🫠', Ocean: '🐠🐬🌊🐚🦀🐳🪼🏝️', Garden: '🌸🌻🍄🌈🍀🌵🌷🐞', Studio: '🎧🎹🎤🎸🥁🎷🎶💿', Chill: '🌙☁️🫧🧋🕯️💤🍃🌧️' };
export const split = (s, n = 8) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s || '')].map((x) => x.segment).filter((x) => x.trim() && /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(x)).slice(0, n);
const pics = new Map();
/** One emoji as a square picture. */
export function pic(e, size = 160) {
  const k = e + size; if (pics.has(k)) return pics.get(k); const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${size * 0.78}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(e), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, s = Math.min(1.25, (size * 0.96) / Math.max(w, h, 1));
  g.setTransform(s, 0, 0, s, size / 2, size / 2); g.fillText(e, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); if (pics.size > 60) pics.clear(); pics.set(k, c); return c;
}
/** Eight of them side by side, four across and two down. */
export function sheet(s) { const l = split(s), all = l.length ? l : split(EMOJI_SETS.Party), c = document.createElement('canvas'); c.width = 640; c.height = 320; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) g.drawImage(pic(all[i % all.length]), (i % 4) * 160 + 4, (i >> 2) * 160 + 4, 152, 152); return c; }
