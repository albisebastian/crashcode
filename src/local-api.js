// Answers the app's requests in the browser, for hosting without a server.
import { addBank, addPrivate, build, describe, dropPrivate, gradeAll, hasBank, hide, isBank, isSecret, makeLesson, makeMock, makePaper, makeRound, privateInfo } from '../server/engine.js';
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

// The question bank has its own sealed file. Its key stays on this device, so the code is typed once.
const BANK = 'cc.bankkey';
let bankBox;
async function sealedBank() {
  if (bankBox !== undefined) return bankBox;
  const res = await fetch('./bank.sealed.json').catch(() => fail(0, 'Cannot load the question bank. Check your connection.'));
  if (!res.ok && res.status !== 404) fail(res.status, 'Cannot load the question bank. Try again.');
  return (bankBox = res.ok && res.headers.get('content-type')?.includes('json') ? await res.json() : null);
}
const kept = (v) => { try { if (v === undefined) return localStorage.getItem(BANK); if (v === null) localStorage.removeItem(BANK); else localStorage.setItem(BANK, v); } catch { /* storage blocked: the bank stays open for this visit */ } return null; };
async function openBank() {
  const key = kept();
  if (hasBank() || !key) return;
  const b = await sealedBank();
  try { if (b) addBank(await unseal(b, key)); } catch { kept(null); }
}
async function questions(ids) {
  if (ids.some(isBank)) { await openBank(); if (!hasBank()) fail(423, 'These questions are in the question bank. Open it on the Study page first.'); }
  if (ids.some(isSecret)) { await restore(); if (!privateInfo) fail(401, 'This round is locked.'); }
  const list = ids.map(build);
  return list.includes(null) ? fail(404, 'Unknown question') : list;
}

const routes = {
  home: async () => { await restore(); await openBank().catch(() => {}); return { tracks: describe(false), bank: hasBank() ? 'open' : (await sealedBank().catch(() => null)) ? 'locked' : 'none', private: { configured: !!(await sealed().catch(() => null)), unlocked: !!privateInfo, canSetup: false, hosted: true } }; },
  private: async () => { await restore(); return privateInfo ? { briefing: privateInfo, tracks: describe(true) } : fail(401, 'Locked'); },
  round: async (b) => {
    if (b.mock || isSecret(b.track)) { await restore(); if (!privateInfo) fail(401, 'This round is locked.'); }
    const r = b.mock ? makeMock(b.mock) : b.paper ? makePaper(b.paper) : b.lesson ? makeLesson(b) : makeRound(b);
    return r ? { ...r, questions: (await questions(r.ids)).map(hide) } : fail(400, 'Unknown round');
  },
  questions: async (b) => ({ questions: (await questions(b.ids)).map(hide) }),
  grade: async (b) => ({ results: gradeAll(await questions(b.ids), b.choices) }),
  'bank/unlock': async (b) => {
    const s = (await sealedBank()) || fail(409, 'This site has no question bank.');
    const key = await stretch(String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), s.salt, s.rounds);
    try { addBank(await unseal(s, key)); } catch { fail(401, 'That code is not right.'); }
    kept(key);
    return { ok: true };
  },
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
