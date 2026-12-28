/* Montre : lit les courses du coureur sur Intervals.icu, avec son accord et en lecture seule, puis les range dans son plan.
   Tout se passe dans le navigateur, rien ne passe par un serveur à nous.
   L'accès est gardé sous « mt.auth », hors des clés « pb. » : il ne part donc jamais dans une sauvegarde, un transfert ou un partage.
   Ce fichier ne dessine rien : les écrans sont dans index.html. */
(function () {
'use strict';
// Essais sur le Mac : le faux serveur remplace l'adresse et l'identifiant. Impossible hors de localhost.
const TEST = (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.MONTRE_TEST) || {};
// Identifiant de l'app chez Intervals.icu. Vide = connexion proposée seulement si « mt.perso » est ouvert sur l'appareil (chacun colle alors sa propre clé).
const CLIENT = TEST.client || '', SITE = TEST.site || 'https://intervals.icu';
const AUTH = 'mt.auth', WAIT = 'mt.wait', INFO = 'mt.info', OPEN = 'mt.perso';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const fail = (k) => Object.assign(new Error(k), { k });

// ---------- connexion (OAuth avec PKCE : aucun mot de passe ni secret dans l'app) ----------
const b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = (n) => b64(crypto.getRandomValues(new Uint8Array(n)));
const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
const login = async () => { const v = rnd(48), s = rnd(16), c = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));
  if (!put(WAIT, { v, s, at: Date.now() })) throw fail('memoire');
  location.assign(`${SITE}/oauth/authorize?` + new URLSearchParams({ client_id: CLIENT, redirect_uri: home(), scope: 'ACTIVITY:READ', state: s, code_challenge: c, code_challenge_method: 'S256' })); };
const ask = async (url, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
  try { return await fetch(url, { cache: 'no-store', credentials: 'omit', signal: c.signal, ...o }); } catch (e) { throw fail('reseau'); } finally { clearTimeout(t); } };
// Retour d'Intervals.icu : ?code=…&state=… ou ?error=…. L'adresse est nettoyée tout de suite. Renvoie null si l'app s'ouvre normalement.
const back = () => { const q = new URLSearchParams(location.search); if (!CLIENT || !q.get('state') || !(q.get('code') || q.get('error'))) return null;
  const w = get(WAIT), code = q.get('code'), st = q.get('state'), er = q.get('error'); history.replaceState(null, '', location.pathname); put(WAIT, null);
  return (async () => { if (!w || w.s !== st || Date.now() - w.at > 15 * 60e3) throw fail('ailleurs'); if (er) throw fail('refus');
    const r = await ask(`${SITE}/api/oauth/token`, { method: 'POST', body: new URLSearchParams({ client_id: CLIENT, code, code_verifier: w.v }) });
    const j = await r.json().catch(() => null); if (!r.ok || !j || !j.access_token) throw fail('echange');
    if (!/ACTIVITY:(READ|WRITE)/.test(j.scope || '')) throw fail('case');
    put(AUTH, { t: j.access_token }); put(INFO, { ...(get(INFO) || {}), st: '', at: 0 }); })(); };
const perso = () => !CLIENT && get(OPEN) === true, on = () => !!CLIENT || perso();
const linked = () => { const a = get(AUTH) || {}; return on() && !!(a.t || a.k); };
const head = (a) => ({ Authorization: a.k ? `Basic ${btoa(`API_KEY:${a.k}`)}` : `Bearer ${a.t}` });
// Clé personnelle : essayée d'abord, gardée sur cet appareil seulement si elle marche.
const key = async (x) => { const k = String(x || '').trim(); if (!/^[!-~]{8,200}$/.test(k)) throw fail('cle'); const d = new Date().toISOString().slice(0, 10);
  const r = await ask(`${SITE}/api/v1/athlete/0/activities?oldest=${d}&newest=${d}&fields=id`, { headers: head({ k }) });
  if (r.status === 401 || r.status === 403) throw fail('cle'); if (!r.ok) throw fail('service');
  if (!put(AUTH, { k })) throw fail('memoire'); put(INFO, { ...(get(INFO) || {}), st: '', at: 0 }); };
const api = async (path, o = {}) => { const a = get(AUTH); if (!a || !(a.t || a.k)) throw fail('perdu');
  const r = await ask(`${SITE}/api/v1${path}`, { ...o, headers: head(a) });
  if (r.status === 401 || r.status === 403) { const n = get(AUTH) || {}; if (n.t === a.t && n.k === a.k) put(AUTH, null); throw fail('perdu'); }
  if (!r.ok) throw fail(r.status === 429 ? 'attente' : 'service');
  return o.method === 'DELETE' ? null : r.json().catch(() => { throw fail('service'); }); };
// Déconnecter coupe l'accès chez Intervals.icu, puis l'oublie ici même si le réseau manque.
const logout = async () => { let ok = true; if (!(get(AUTH) || {}).k) try { await api('/disconnect-app', { method: 'DELETE' }); } catch (e) { ok = e.k === 'perdu'; } put(AUTH, null); put(INFO, null); return ok; };

// ---------- lecture ----------
const RUN = /^(Run|TrailRun|VirtualRun|Treadmill)$/;
const num = (x) => (typeof x === 'number' && isFinite(x) && x > 0 ? x : 0);
const word = (t, n) => String(t || '').replace(/[<>&"'`]/g, '').replace(/_/g, ' ').trim().slice(0, n);
// Une activité devient { i, d: jour, m: minute de la journée, km, s: temps en mouvement, e: temps écoulé, hr, dev, race }.
const norm = (a) => { const t = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec((a && a.start_date_local) || ''); if (!t || !RUN.test(a.type)) return null;
  const km = num(a.distance) / 1000, s = num(a.moving_time) || num(a.elapsed_time), e = Math.max(s, num(a.elapsed_time)); if (km < 0.8 || s < 300 || s / km < 120 || s / km > 1800) return null;
  return { i: word(a.id, 40), d: t[1], m: t[2] * 60 + +t[3], km: Math.round(km * 100) / 100, s: Math.round(s), e: Math.round(e), hr: Math.round(num(a.average_heartrate)), dev: word(a.device_name, 40), race: a.race === true || a.sub_type === 'RACE' }; };
// Des enregistrements qui se suivent à moins de 30 min forment une seule sortie (échauffement, séance, retour au calme). Une course reste à part.
const outings = (list) => { const seen = [], out = []; list.slice().sort((a, b) => (a.d + String(a.m).padStart(4, '0') < b.d + String(b.m).padStart(4, '0') ? -1 : 1)).forEach((r) => {
    // La même course reçue deux fois (deux applis reliées) : on garde la première.
    if (seen.some((x) => x.d === r.d && Math.abs(x.m - r.m) <= 5 && Math.abs(x.km - r.km) <= 0.05 * x.km)) return; seen.push(r);
    const p = out[out.length - 1]; if (p && p.d === r.d && !p.race && !r.race && r.m - (p.m + p.e / 60) < 30) { const s = p.s + r.s; p.hr = p.hr && r.hr ? Math.round((p.hr * p.s + r.hr * r.s) / s) : p.hr || r.hr; p.e = Math.round(Math.max(p.e, (r.m - p.m) * 60) + r.e); p.km = Math.round((p.km + r.km) * 100) / 100; p.s = s; p.i += `+${r.i}`; } else out.push({ ...r }); });
  return out; };
const F = 'id,start_date_local,type,sub_type,race,distance,moving_time,elapsed_time,average_heartrate,device_name';
// Sorties entre deux jours. « mute » : des activités arrivent vides, la marque a donc coupé le partage.
const runs = async (from, to) => { const l = await api(`/athlete/0/activities?` + new URLSearchParams({ oldest: from, newest: `${to}T23:59:59`, fields: F })); if (!Array.isArray(l)) throw fail('service');
  return { list: outings(l.map(norm).filter(Boolean)), mute: l.length > 0 && l.every((a) => !a.type) }; };
// Tours d'une sortie, dans l'ordre : { s: secondes, m: mètres }.
const laps = async (id) => { const out = []; for (const i of id.split('+')) { const j = await api(`/activity/${encodeURIComponent(i)}/intervals`); (j && j.icu_intervals || []).forEach((x) => { const s = num(x.elapsed_time) || num(x.moving_time); if (s) out.push({ s, m: num(x.distance) }); }); } return out; };

// ---------- quelle course va avec quelle séance ? ----------
// Écart entre une sortie et une séance : le plus petit des deux, durée ou distance. 0 = pareil.
const gap = (r, s) => Math.min(...[r.s / s.s, r.e / s.s, r.km / s.km].map((x) => Math.abs(Math.log(x))));
const NEAR = Math.log(1.35); // même séance jusqu'à 35 % d'écart (mon choix)
const fits = (r, s) => (s.race ? Math.abs(Math.log(r.km / s.km)) <= 0.08 : gap(r, s) <= NEAR);
// sess : [{ id, d, s, km, race, taken }]. Même jour et durée proche : rangée seule. Sinon la sortie attend une réponse.
const match = (list, sess) => { const set = {}, free = []; const days = [...new Set(list.map((r) => r.d))];
  days.forEach((d) => { let R = list.filter((r) => r.d === d); const T = sess.filter((s) => s.d === d && !s.taken), pairs = [];
    R.forEach((r) => T.forEach((s) => { if (fits(r, s)) pairs.push([(s.race ? -1 : 0) + gap(r, s), r, s]); }));
    pairs.sort((a, b) => a[0] - b[0]).forEach(([, r, s]) => { if (set[s.id] || !R.includes(r)) return; set[s.id] = r; R = R.filter((x) => x !== r); });
    free.push(...R); });
  return { set, free }; };
// Séances proposées quand l'app hésite : celles de la même semaine, pas encore courues, la plus proche d'abord.
const choices = (r, sess) => { const day = (x) => Date.parse(x + 'T12:00:00Z') / 864e5, mon = (x) => Math.floor((day(x) + 3) / 7);
  return sess.filter((s) => !s.taken && !s.race && mon(s.d) === mon(r.d)).sort((a, b) => Math.abs(day(a.d) - day(r.d)) + gap(r, a) - Math.abs(day(b.d) - day(r.d)) - gap(r, b)).slice(0, 2); };

// ---------- les blocs, à partir des tours ----------
// La montre coupe souvent un bloc à chaque kilomètre : on recolle les tours qui se suivent jusqu'à retrouver la durée (ou la distance) prévue.
// want : [{ s ou m, gap: secondes de récup avant le bloc suivant, soft: récup en footing }]. Renvoie [{ s, m }] ou null si les tours ne racontent pas cette séance.
const glue = (L, want) => { const N = want.length, n = L.length, cum = [[0, 0]]; L.forEach((l) => { const c = cum[cum.length - 1]; cum.push([c[0] + l.s, c[1] + l.m]); });
  const span = (a, b) => ({ a, b, s: cum[b][0] - cum[a][0], m: cum[b][1] - cum[a][1] });
  const cand = want.map((w, i) => { const o = []; for (let a = 0; a < n; a++) for (let b = a + 1; b <= n; b++) { const x = span(a, b), over = w.m ? x.m - w.m : x.s - w.s, tol = w.m ? Math.max(25, w.m * 0.06) : Math.max(Math.min(10, w.s * 0.1), w.s * 0.04); if (over > tol) break; if (over >= -tol && x.m > 0) o.push({ ...x, i, v: x.m / x.s }); } return o; });
  // Une vraie récup : présente quand elle est prévue, et nettement plus lente que les blocs autour.
  const link = (p, q, g) => { if (q.a < p.b) return false; const r = span(p.b, q.a); if (!g) return r.s <= 15; return r.s >= g * 0.3 && r.s <= g * 3 + 60 && r.m / r.s < (want[p.i].soft ? 0.93 : 0.88) * Math.min(p.v, q.v); };
  let best = null, row = cand[0].map((c) => ({ c, v: c.v, k: 1, p: null }));
  for (let i = 0; i < N; i++) { if (i) row = cand[i].map((c) => { let t = null; row.forEach((x) => { if (link(x.c, c, want[i - 1].gap) && (!t || x.v > t.v)) t = x; }); return t && { c, v: t.v + c.v, k: i + 1, p: t }; }).filter(Boolean);
    if (!row.length) break; const t = row.reduce((a, b) => (b.v > a.v ? b : a)); if (!best || t.k > best.k) best = t; }
  if (!best || best.k < Math.max(2, N / 2)) return null;
  const out = []; for (let x = best; x; x = x.p) out.unshift({ s: x.c.s, m: x.c.m });
  // Des blocs à peine plus rapides que le reste de la sortie : c'était un footing, pas cette séance.
  const t = out.reduce((a, x) => [a[0] + x.s, a[1] + x.m], [0, 0]), z = cum[n]; return t[1] / t[0] < 1.06 * (z[1] - t[1]) / Math.max(1, z[0] - t[0]) ? null : out; };
// Test de 6 min : le tour (ou les tours collés) de 6 min le plus rapide, s'il se détache du reste de la sortie.
const six = (L) => { let b = null; const T = L.reduce((a, l) => [a[0] + l.s, a[1] + l.m], [0, 0]); for (let i = 0; i < L.length; i++) { let s = 0, m = 0; for (let j = i; j < L.length && s < 370; j++) { s += L[j].s; m += L[j].m; if (Math.abs(s - 360) <= 6 && (!b || m / s > b.m / b.s)) b = { s, m }; } }
  if (!b || b.m / b.s < 1.12 * (T[1] - b.m) / Math.max(1, T[0] - b.s)) return 0; const m = Math.round(b.m * 360 / b.s / 10) * 10; return m >= 600 && m <= 2600 ? m : 0; };
// Meilleur temps sur une distance courue d'une traite pendant un test (5 ou 10 km), à partir des tours collés.
const effort = (L, meters) => { let b = 0; for (let i = 0; i < L.length; i++) { let s = 0, m = 0; for (let j = i; j < L.length && m < meters * 1.02; j++) { s += L[j].s; m += L[j].m; if (Math.abs(m - meters) <= 0.02 * meters) { const t = s * meters / m; if (!b || t < b) b = t; } } } return Math.round(b); };

window.Montre = { on, perso, key, open: () => put(OPEN, true), linked, login, back, logout, runs, laps, match, choices, glue, six, effort, outings, norm, info: () => get(INFO) || {}, setInfo: (o) => put(INFO, { ...(get(INFO) || {}), ...o }), site: SITE };
})();
