import { useSyncExternalStore } from 'react';

// The GitHub Pages build has no server, so the same requests are answered in the browser.
const inBrowser = import.meta.env.MODE === 'pages' ? () => import('./local-api.js') : null;

export async function api(path, data) {
  if (inBrowser) return (await inBrowser()).answer(path, data);
  let res;
  try {
    res = await fetch(`/api/${path}`, data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : undefined);
  } catch { throw new Error('Cannot reach CrashCode. Check that the server is running, then try again.'); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(out.error || 'Something went wrong. Try again.'), { status: res.status });
  return out;
}

export const load = (key, fallback = null) => { try { return JSON.parse(localStorage.getItem(`cc.${key}`)) ?? fallback; } catch { return fallback; } };
export const save = (key, value) => { try { if (value === null) localStorage.removeItem(`cc.${key}`); else localStorage.setItem(`cc.${key}`, JSON.stringify(value)); } catch { /* storage full or blocked: the app still works for this visit */ } };

const path = () => location.hash.replace(/^#\/?/, '');
export const go = (to, replace) => { if (replace) location.replace(`#/${to}`); else location.hash = `/${to}`; };
export const useRoute = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, path).split('/');

export const attempts = () => load('attempts', []);
// Share of all questions answered correctly, such as '73.3'
export const average = (list) => { const total = list.reduce((n, a) => n + a.total, 0); return total ? (list.reduce((n, a) => n + a.score, 0) / total * 100).toFixed(1) : '0.0'; };
export const clock = (s) => { const t = Math.max(0, Math.round(s)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const MODE = { unseen: 'Unseen', seen: 'Seen' };

let held = null; // questions for the round in progress, kept in memory only
export const heldQuestions = (ids) => (held && held.map((q) => q.id).join() === ids.join() ? held : null);
export const hold = (qs) => { held = qs; };

export async function startRound(params, label) {
  const track = params.mock ? `mock${params.mock}` : params.paper ? `paper-${params.paper}` : params.lesson ? `study-${params.lesson}` : params.track;
  const avoid = attempts().filter((a) => a.track === track).flatMap((a) => a.ids).filter((x) => x.includes('.s.')).slice(0, 100);
  const r = await api('round', { ...params, avoid });
  hold(r.questions);
  const now = Date.now();
  save('round', { mode: params.mode || 'unseen', track, label, ids: r.ids, choices: {}, flags: [], at: 0, started: now, deadline: r.minutes ? now + r.minutes * 60_000 : null });
  go('round');
}

export function saveAttempt(round, results) {
  const levels = {};
  for (const q of results) { const l = (levels[q.level] ||= [0, 0]); l[1]++; if (q.correct) l[0]++; }
  const end = round.deadline ? Math.min(Date.now(), round.deadline) : Date.now();
  const a = { id: Date.now().toString(36), mode: round.mode, track: round.track, label: round.label, ids: round.ids, choices: round.choices, score: results.filter((q) => q.correct).length, total: results.length, skipped: results.filter((q) => q.choice === null).length, levels, seconds: Math.round((end - round.started) / 1000), at: Date.now() };
  save('attempts', [a, ...attempts()].slice(0, 50));
  save('round', null);
  return a;
}
