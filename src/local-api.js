// Answers the app's requests in the browser, for hosting without a server.
import { addPrivate, build, describe, dropPrivate, gradeAll, hide, isSecret, makeMock, makeRound, privateInfo } from '../server/engine.js';
import { stretch, unseal } from './seal.js';

const KEY = 'cc.key'; // the stretched key, kept for this tab only
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

let box; // undefined: not fetched yet, null: this site has no private room
async function sealed() {
  if (box !== undefined) return box;
  const res = await fetch('./private.sealed.json').catch(() => fail(0, 'Cannot load the private room. Check your connection.'));
  if (!res.ok && res.status !== 404) fail(res.status, 'Cannot load the private room. Try again.');
  return (box = res.ok && res.headers.get('content-type')?.includes('json') ? await res.json() : null);
}
async function restore() {
  const key = sessionStorage.getItem(KEY);
  if (privateInfo || !key) return;
  const b = await sealed();
  try { if (b) addPrivate(await unseal(b, key)); } catch { sessionStorage.removeItem(KEY); }
}
async function questions(ids) {
  if (ids.some(isSecret)) { await restore(); if (!privateInfo) fail(401, 'This round is locked.'); }
  const list = ids.map(build);
  return list.includes(null) ? fail(404, 'Unknown question') : list;
}

const routes = {
  home: async () => { await restore(); return { tracks: describe(false), private: { configured: !!(await sealed().catch(() => null)), unlocked: !!privateInfo, canSetup: false, hosted: true } }; },
  private: async () => { await restore(); return privateInfo ? { briefing: privateInfo, tracks: describe(true) } : fail(401, 'Locked'); },
  round: async (b) => {
    if (b.mock || isSecret(b.track)) { await restore(); if (!privateInfo) fail(401, 'This round is locked.'); }
    const r = b.mock ? makeMock(b.mock) : makeRound(b);
    return r ? { ...r, questions: (await questions(r.ids)).map(hide) } : fail(400, 'Unknown round');
  },
  questions: async (b) => ({ questions: (await questions(b.ids)).map(hide) }),
  grade: async (b) => ({ results: gradeAll(await questions(b.ids), b.choices) }),
  'private/unlock': async (b) => {
    const s = (await sealed()) || fail(409, 'This site has no private room yet.');
    const key = await stretch(b.passcode, s.salt, s.rounds);
    let data;
    try { data = await unseal(s, key); } catch { fail(401, 'That passcode is not right.'); }
    addPrivate(data); sessionStorage.setItem(KEY, key);
    return { ok: true };
  },
  'private/lock': async () => { sessionStorage.removeItem(KEY); dropPrivate(); return { ok: true }; },
};
export const answer = (path, data) => (routes[path] || (() => fail(404, 'Not found')))(data);
