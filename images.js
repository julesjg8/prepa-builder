/* Images à partager (1.31) : 6 modèles en 1080 × 1920, dessinés dans le navigateur.
   Rien n'est envoyé : la photo choisie reste sur l'appareil, et aucune position ni aucun ressenti n'entre dans l'image. */
window.Images = (function () {
'use strict';
const W = 1080, H = 1920, PX = 86, DF = '"Space Grotesk",system-ui,sans-serif', BF = '-apple-system,system-ui,"Segoe UI",Roboto,sans-serif';
const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => { const B = hx(b); return '#' + hx(a).map((v, i) => Math.round(v * t + B[i] * (1 - t)).toString(16).padStart(2, '0')).join(''); };
const mss = (x) => { x = Math.round(x); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };

// ---------- texte ----------
// Écrit une ligne dans une boîte (haut y, hauteur l). ls = espacement négatif des gros chiffres ; max = largeur à ne pas dépasser (la taille baisse).
const put = (x, t, X, y, l, s, o = {}) => { t = String(t); const f = (z) => { x.font = `${o.w || 600} ${z}px ${o.d ? DF : BF}`; }, wd = (z) => { f(z); return x.measureText(t).width + (o.ls || 0) * z * (t.length - 1); };
  let z = s; while (o.max && wd(z) > o.max && z > 20) z -= Math.max(1, z * 0.03); f(z); const base = y + l / 2 + 0.35 * z, w = wd(z); let p = o.r ? X - w : X;
  if (!o.ls) x.fillText(t, p, base); else for (const c of t) { x.fillText(c, p, base); p += x.measureText(c).width + o.ls * z; }
  return { w, z, base }; };
// Blocs empilés, l'espace restant est partagé entre eux.
const flow = (B, top = 97, bot = 76) => { const s = B.reduce((a, b) => a + b.h, 0), g = Math.max(12, (H - top - bot - s) / Math.max(1, B.length - 1)); let y = top; B.forEach((b) => { b.d(y); y += b.h + g; }); };
// Un nom très long passe sur deux lignes au lieu de rétrécir.
const cut = (x, L, s) => { x.font = `600 ${s}px ${BF}`; const M = W - 2 * PX; return L.filter(Boolean).flatMap((t) => { t = String(t); if (x.measureText(t).width <= M * 1.12) return [t]; const w = t.split(' '); let a = ''; while (w.length > 1 && x.measureText(`${a} ${w[0]}`).width <= M) a = `${a} ${w.shift()}`.trim(); return a ? [a, w.join(' ')] : [t]; }); };
const para = (x, L0, s = 58, L = cut(x, L0, s)) => ({ h: L.length * s * 1.25, d: (y) => L.forEach((t, i) => put(x, t, PX, y + i * s * 1.25, s * 1.25, s, { max: W - 2 * PX })) });
const head = (x, big, small, s = 324, z = 119) => ({ h: s * 0.86 + (small ? 32 + z * 1.1 : 0), d: (y) => { put(x, big, PX - s * 0.02, y, s * 0.86, s, { d: 1, w: 700, ls: -0.045, max: W - 2 * PX }); if (small) put(x, small, PX, y + s * 0.86 + 32, z * 1.1, z, { d: 1, w: 700, ls: -0.02, max: W - 2 * PX }); } });
const stats = (x, L, gap) => ({ h: 164, d: (y) => { const m = L.map(([b, t]) => { x.font = `700 91px ${DF}`; const a = x.measureText(b).width; x.font = `600 51px ${BF}`; return Math.max(a, x.measureText(t).width); }), sum = m.reduce((a, b) => a + b, 0), room = W - 2 * PX, k = Math.min(1, (room - 40 * (L.length - 1)) / sum); let p = PX; const g = gap || (L.length > 1 ? (room - sum * k) / (L.length - 1) : 0);
  L.forEach(([b, t], i) => { put(x, b, p, y, 100, 91 * k, { d: 1, w: 700 }); put(x, t, p, y + 100, 64, 51 * k, {}); p += m[i] * k + g; }); } });
const box = (x, X, y, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, y, w, h, r); else x.rect(X, y, w, h); x.fill(); };
const sig = (x, bg, ink) => ({ h: 82, d: (y) => { const f = x.fillStyle; x.fillStyle = bg; box(x, PX, y, 82, 82, 19); x.fillStyle = ink; x.textAlign = 'center'; x.font = `700 43px ${DF}`; x.fillText('PB', PX + 41, y + 56); x.textAlign = 'left'; x.fillStyle = f; put(x, 'Prépa Builder', PX + 104, y, 82, 49, { w: 650 }); } });
const svg = (code, w) => new Promise((ok) => { const v = /viewBox="([-\d. ]+)"/.exec(code)[1].split(' ').map(Number), h = Math.round(w * v[3] / v[2]), im = new Image(); im.onload = () => ok({ im, w, h }); im.onerror = () => ok(null);
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(code.replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${v.join(' ')}">`)); });
// Remplace les variables CSS d'un dessin par de vraies couleurs : hors de la page, elles n'existent pas.
const flat = (code, V) => { let s = code, n = 0; while (/var\(/.test(s) && n++ < 6) s = s.replace(/var\((--[\w-]+)(?:,([^()]*))?\)/g, (_, k, d) => V[k] || d || '#888'); return s; };

// ---------- la sortie longue ----------
const tons = (c) => (c === '#111315' ? { g: '#262c31', r: '#434b53', u: '#e9ebec' } : { g: mix(c, '#000000', 0.76), r: mix(c, '#000000', 0.36), u: mix(c, '#ffffff', 0.42) });
// Une route qui file vers l'horizon : un pointillé par km, un panneau tous les 5 km.
const route = (x, n, c) => { const T = tons(c), q = Math.pow(0.92, 14 / n), S = (1 - Math.pow(q, n)) / (1 - q), Y0 = 2000, Y1 = 1060, D0 = 0.105, at = (k) => D0 + (0.985 - D0) * (1 - Math.pow(q, k)) / (1 - q) / S, cx = (d) => 600 + 300 * Math.sin(7.1 * d + 0.85) * (1 - 0.64 * d), w = (d) => 185 * Math.pow(1 - d, 1.15) + 22, y = (d) => Y0 - (Y0 - Y1) * d;
  const poly = (a, b, m, N) => { x.beginPath(); for (let i = 0; i <= N; i++) { const d = a + (b - a) * i / N; x.lineTo(cx(d) - w(d) * m, y(d)); } for (let i = N; i >= 0; i--) { const d = a + (b - a) * i / N; x.lineTo(cx(d) + w(d) * m, y(d)); } x.closePath(); x.fill(); };
  x.fillStyle = T.u; x.beginPath(); x.arc(cx(1), Y1, 176, 0, 7); x.fill(); x.fillStyle = T.g; x.fillRect(0, Y1, W, H - Y1); x.fillStyle = T.r; poly(0, 1, 1, 90); x.fillStyle = '#fff'; for (let k = 0; k < n; k++) poly(at(k + 0.08), at(k + 0.66), 0.085, 8);
  for (let k = 5; k < n; k += 5) { const d = at(k), s = 0.5 + 0.55 * (1 - d); x.save(); x.translate(cx(d) + w(d) + 60 * s + 22, y(d)); x.scale(s, s); x.fillStyle = '#fff'; x.fillRect(-6, -92, 12, 92); box(x, -46, -168, 92, 80, 18); x.fillStyle = T.r; x.textAlign = 'center'; x.font = `700 56px ${DF}`; x.fillText(k, 0, -110); x.restore(); } };
// Des bâtons de comptage : un par km, barrés par paquets de 5.
const batons = (x, n, ink) => { const G = Math.ceil(n / 5), C = 2, L = Math.ceil(G / C), X = 100, cg = 110, bw = (1080 - 2 * X - cg) / 2, gap = 92, top = 300, HH = 860, h = Math.min(400, (HH - (L - 1) * gap) / L), y1 = top + (HH - L * h - (L - 1) * gap) / 2, p = bw / 4; let z = 17; const J = (a) => { z = (z * 9301 + 49297) % 233280; return (z / 233280 - 0.5) * a; };
  x.strokeStyle = ink; x.lineWidth = Math.min(46, h * 0.16); x.lineCap = 'round'; x.beginPath();
  for (let g = 0; g < G; g++) { const x0 = X + (g % C) * (bw + cg), y0 = y1 + Math.floor(g / C) * (h + gap), m = Math.min(5, n - g * 5); for (let j = 0; j < Math.min(4, m); j++) { const a = x0 + p * (j + 0.5); x.moveTo(a + J(18), y0 + J(24)); x.lineTo(a + J(18), y0 + h + J(24)); } if (m === 5) { x.moveTo(x0 - 8, y0 + h * 0.79); x.lineTo(x0 + bw + 8, y0 + h * 0.23); } } x.stroke(); };
const kmBig = (x, km, y, s, z) => { const o = put(x, km, PX - s * 0.02, y, s * 0.82, s, { d: 1, w: 700, ls: -0.035, max: W - 2 * PX - z * 1.7 }); x.font = `700 ${z}px ${DF}`; x.fillText('km', PX + o.w + 26, o.base); };

// ---------- les 6 modèles ----------
// c = [couleur du fond, couleur du texte]
const M = {
  total: async (x, d, c) => { x.fillStyle = c[0]; x.fillRect(0, 0, W, H); x.fillStyle = c[1]; const K = d.weeks, mx = Math.max(...K, 1), n = K.length, g = n > 16 ? 9 : 15, bw = Math.min(150, (W - g * (n - 1)) / n);
    flow([para(x, [d.name, d.sub]), head(x, d.km, 'km courus'), { h: 640, d: (y) => K.forEach((k, i) => { const h = Math.max(10, k / mx * 640); x.globalAlpha = i === n - 1 && n > 1 ? 0.55 : k ? 1 : 0.4; box(x, i * (bw + g), y + 640 - h, bw, h, [10, 10, 0, 0]); x.globalAlpha = 1; }) }, stats(x, [[d.time, 'de course'], [d.ses, d.ses > 1 ? 'séances' : 'séance'], [`${d.top} km`, 'en 1 semaine']]), sig(x, c[1], c[0])]); },
  chemin: async (x, d, c) => { const k = c[0] === '#111315' ? '#ff8a52' : mix(c[0], '#ffffff', 0.62); x.fillStyle = '#101316'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff';
    const code = flat(d.frise, { '--border': '#444b52', '--text': '#fff', '--text-2': '#fff', '--muted': '#c5cacf', '--surface': '#101316', '--surface-2': '#2a2f34', '--good': '#2fb37b', '--accent-ink': k, '--accent': k, '--fill': k, '--on-accent': '#101316', '--track': '#444b52', '--t-race-ink': '#ffd45c' }).replace(/system-ui,sans-serif/g, BF.replace(/"/g, "'"));
    const v = /viewBox="([-\d. ]+)"/.exec(code)[1].split(' ').map(Number), w = Math.min(1040, 1230 * v[2] / v[3]), s = await svg(code.replace(/<text /g, '<text font-family="-apple-system,system-ui,Segoe UI,sans-serif" font-weight="650" text-anchor="middle" ').replace(/(<text [^>]*fill="#fff")/g, '$1 stroke="#101316" stroke-width="7" stroke-linejoin="round" paint-order="stroke"'), w);
    flow([para(x, [d.name, d.sub]), { h: s ? s.h : 0, d: (y) => s && x.drawImage(s.im, (W - s.w) / 2, y, s.w, s.h) }, stats(x, [[`${d.km} km`, 'déjà courus'], [d.ses, d.ses > 1 ? 'séances' : 'séance']]), sig(x, '#fff', '#101316')]); },
  compte: async (x, d, c) => { x.fillStyle = c[0]; x.fillRect(0, 0, W, H); x.fillStyle = c[1]; flow([para(x, [d.name, d.date]), head(x, d.j, d.sub, 540), para(x, [d.line]), sig(x, c[1], c[0])]); },
  seance: async (x, d, c) => { x.fillStyle = c[0]; x.fillRect(0, 0, W, H); x.fillStyle = c[1]; const v = d.vals || [], n = v.length, mn = Math.min(...v), sp = Math.max(Math.max(...v) - mn, mn * 0.04), rel = (t) => (t - mn) / sp; let mid;
    if (n > 1 && n <= 10) { const g = 26, h = Math.min(140, (830 - (n - 1) * g) / n); mid = { h: n * h + (n - 1) * g, d: (y) => v.forEach((t, i) => { const w = 994 - 370 * rel(t), Y = y + i * (h + g); x.fillStyle = c[1]; box(x, 0, Y, w, h, [0, h * 0.23, h * 0.23, 0]); x.fillStyle = c[0]; put(x, mss(t), w - 44, Y, h, Math.min(69, h * 0.62), { d: 1, w: 700, r: 1 }); x.fillStyle = c[1]; }) }; }
    else if (n > 10) { const g = 12, w = (W - g * (n - 1)) / n; mid = { h: 620, d: (y) => v.forEach((t, i) => { const h = 620 - 330 * rel(t); box(x, i * (w + g), y + 620 - h, w, h, [10, 10, 0, 0]); }) }; }
    else { const S = d.segs || [], sum = S.reduce((a, s) => a + s[0], 0) || 1, g = S.length > 24 ? 5 : 10, room = W - g * (S.length - 1); mid = { h: 520, d: (y) => { let p = 0; S.forEach(([t, k]) => { const w = t / sum * room, h = k ? 520 : 200; x.globalAlpha = k ? 1 : 0.5; box(x, p, y + 520 - h, w, h, [10, 10, 0, 0]); x.globalAlpha = 1; p += w + g; }); } }; }
    flow([para(x, [d.date]), head(x, d.big, d.small, 270), mid, stats(x, d.stats), sig(x, c[1], c[0])]); },
  longue: async (x, d, c, o) => { const st = o.style || 0, n = Math.max(2, Math.floor(d.n)); x.fillStyle = c[0]; x.fillRect(0, 0, W, H);
    if (st === 2) { x.fillStyle = '#59636b'; x.fillRect(0, 0, W, H); const im = o.photo; if (im) { const k = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); }
      const g = x.createLinearGradient(0, 0, 0, H); [[0, 0.34], [0.24, 0], [0.46, 0], [1, 0.74]].forEach(([a, b]) => g.addColorStop(a, `rgba(0,0,0,${b})`)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; if (!im) put(x, 'Ta photo ici', W / 2 - 160, 780, 72, 58, {}); para(x, ['Sortie longue']).d(97); kmBig(x, d.km, 1180, 432, 151); stats(x, d.stats, 86).d(1555); sig(x, '#fff', '#16191c').d(1762); return; }
    if (st === 1) { batons(x, n, c[1]); x.fillStyle = c[1]; para(x, d.top).d(97); kmBig(x, d.km, 1300, 270, 119); stats(x, d.stats, 86).d(1555); sig(x, c[1], c[0]).d(1762); return; }
    route(x, n, c[0]); x.fillStyle = c[1]; const L = d.top; para(x, L).d(97); const y = 97 + L.length * 72 + 54; kmBig(x, d.km, y, 432, 151); stats(x, d.stats, 86).d(y + 354 + 48); x.fillStyle = '#fff'; sig(x, c[1], c[0]).d(1762); },
  resultat: async (x, d) => { const g = x.createLinearGradient(230, 0, 850, H); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.42, '#ffc91a'); g.addColorStop(1, '#e39a00'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#1c1500'; const m = await svg(d.medal, 518);
    flow([para(x, [d.name, d.date]), { h: m ? m.h : 0, d: (y) => m && x.drawImage(m.im, (W - m.w) / 2, y, m.w, m.h) }, head(x, d.t, d.sub, 292), para(x, [d.line]), sig(x, '#1c1500', '#ffc91a')]); } };
// Dessine un modèle dans un canevas neuf (même après un changement rapide, chaque appel a le sien).
const draw = async (model, d, c, o = {}) => { try { await Promise.all([document.fonts.load('700 100px "Space Grotesk"', '0J'), document.fonts.ready]); } catch (e) { /* police du téléphone */ } const v = document.createElement('canvas'); const k = o.k || 1; v.width = Math.round(W * k); v.height = Math.round(H * k); const x = v.getContext('2d'); x.scale(k, k); x.textBaseline = 'alphabetic'; await M[model](x, d, c, o); return v; };
// Partage natif si le téléphone le permet, sinon téléchargement. Renvoie « shared », « saved » ou « fail ».
const send = (v, name, photo) => { const type = photo ? 'image/jpeg' : 'image/png', bin = atob(v.toDataURL(type, 0.92).split(',')[1]), file = new File([Uint8Array.from(bin, (c) => c.charCodeAt(0))], `${name}.${photo ? 'jpg' : 'png'}`, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).then(() => 'shared', (e) => (e.name === 'AbortError' ? 'shared' : 'fail'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return Promise.resolve('saved'); };
return { draw, send, W, H };
})();
