import { rng, hash } from './rng.js';
import { APT, LOG, MATH } from './generators.js';
import logic from './bank/logic.js';
import verbal from './bank/verbal.js';
import technical from './bank/technical.js';
import sql from './bank/sql.js';
import dsa from './bank/dsa.js';
import ml from './bank/ml.js';
import design from './bank/design.js';
import hr from './bank/hr.js';
import guide from './bank/guide.js';

const GEN_CAP = 20;
export const LEVELS = { b: 'basic', i: 'intermediate', a: 'advanced' };

// minutes = time allowed for a 15-question unseen paper
export const TRACKS = {
  aptitude: { name: 'Quantitative aptitude', about: 'Percentages, work, speed, interest, probability', like: 'TCS NQT, Infosys, Wipro, Accenture', minutes: 20, gens: APT },
  logical: { name: 'Logical reasoning', about: 'Series, coding, seating, syllogisms, truth and lies', like: 'TCS NQT, Cognizant, Capgemini, Deloitte', minutes: 22, gens: LOG, items: logic },
  verbal: { name: 'Verbal ability', about: 'Grammar, vocabulary, sentence order, inference', like: 'Infosys, Accenture, Wipro', minutes: 12, items: verbal },
  technical: { name: 'Technical core', about: 'Python, OOP, operating systems, networks', like: 'TCS, Zoho, Oracle, Microsoft', minutes: 15, items: technical },
  sql: { name: 'SQL and databases', about: 'Joins, grouping, windows, indexes, transactions', like: 'Amazon, Meta and Flipkart data roles', minutes: 15, items: sql },
  dsa: { name: 'DSA', about: 'Complexity, arrays, trees, graphs, dynamic programming', like: 'Amazon, Google, Microsoft, Adobe', minutes: 18, items: dsa },
  ml: { name: 'AI, ML and data science', about: 'Metrics, models, deep learning, transformers', like: 'Google, Amazon and Meta ML roles', minutes: 16, items: ml },
  maths: { name: 'Engineering maths', about: 'Linear algebra, probability, Boolean algebra', like: 'ML research and core engineering screens', minutes: 22, gens: MATH },
  design: { name: 'System design', about: 'Caching, scaling, queues, consistency', like: 'Amazon, Uber, Netflix design rounds', minutes: 14, items: design },
  hr: { name: 'HR and behavioural', about: 'STAR answers, conflict, ownership, offers', like: 'Amazon leadership principles, campus HR rounds', minutes: 12, items: hr },
  guide: { name: 'Guide paper', items: guide, paper: true }, // only used by the fixed mock papers below
};

// Private banks are added only once they are unlocked (or on the server, where the passcode guards them).
export let privateInfo = null;
export function addPrivate({ bluLogic, bluMaths, briefing }) {
  privateInfo = briefing;
  TRACKS['blu-logic'] = { name: 'Private advanced logic', about: 'Harder puzzles', minutes: 30, items: bluLogic, secret: true };
  TRACKS['blu-maths'] = { name: 'Private maths', about: 'Matrices, eigenvalues, Boolean algebra, probability', minutes: 25, items: bluMaths, secret: true };
}
export function dropPrivate() { privateInfo = null; delete TRACKS['blu-logic']; delete TRACKS['blu-maths']; }

// The question bank is added once it is unlocked in the browser, or when its file sits next to the server.
export const BANK_NAMES = {
  'bank-quant': ['Question bank: aptitude', 'Every quantitative topic', 20],
  'bank-logical': ['Question bank: logic', 'Series, coding, relations, syllogisms', 18],
  'bank-analytical': ['Question bank: analytical', 'Puzzles, data sufficiency, cubes', 20],
  'bank-critical': ['Question bank: critical thinking', 'Assumptions, actions, flaws', 15],
  'bank-computer': ['Question bank: computer basics', 'Hardware, networks, databases, security', 12],
  'bank-programming': ['Question bank: programming', 'Output of Python, C and Java', 16],
  'bank-detail': ['Question bank: attention to detail', 'Codes, records and totals', 15],
};
export const hasBank = () => Object.hasOwn(TRACKS, 'bank-quant');
export const isBank = (qid) => String(qid).startsWith('bank-');
export function addBank(data) {
  for (const [key, [name, about, minutes]] of Object.entries(BANK_NAMES)) TRACKS[key] = { name, about, minutes, like: 'campus hiring tests', items: data[key] };
}

// Fair random integer from 0 to max - 1, in Node and in browsers
const randomInt = (max) => { const top = Math.floor(2 ** 32 / max) * max, x = new Uint32Array(1); do globalThis.crypto.getRandomValues(x); while (x[0] >= top); return x[0] % max; };

export const describe = (secret) => Object.keys(TRACKS).filter((k) => !!TRACKS[k].secret === secret && !TRACKS[k].paper).map((key) => {
  const t = TRACKS[key];
  return { key, name: t.name, about: t.about, like: t.like, minutes: t.minutes, available: Object.fromEntries(['mixed', ...Object.values(LEVELS)].map((l) => [l, available(key, l)])) };
});
export const gradeAll = (list, choices) => list.map((q) => { const c = choices?.[q.id]; const choice = Number.isInteger(c) ? c : null; return { ...q, choice, correct: choice === q.answer }; });

const id = (track, kind, index, seed) => [track, kind, index, seed].filter((x) => x !== undefined).join('.');

export const isSecret = (qid) => String(qid).startsWith('blu-');

// Rebuild a question from its id. Options are shuffled the same way every time.
export function build(qid) {
  if (typeof qid !== 'string' || qid.length > 60) return null;
  const [track, kind, rawIndex, rawSeed] = qid.split('.');
  const t = Object.hasOwn(TRACKS, track) ? TRACKS[track] : null;
  const index = Number(rawIndex);
  if (!t || !Number.isInteger(index) || index < 0) return null;
  let level, topic, q, a, w, e;
  if (kind === 'g') {
    const g = t.gens?.[index], seed = Number(rawSeed);
    if (!g || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return null;
    [level, topic] = g;
    ({ q, a, w, e } = g[2](rng(seed)));
  } else if (kind === 's') {
    const s = t.items?.[index];
    if (!s) return null;
    let w1, w2, w3;
    [level, topic, q, a, w1, w2, w3, e] = s;
    w = [w1, w2, w3];
  } else return null;
  const options = rng(hash(qid)).shuffle([a, ...w]);
  return { id: qid, track, trackName: t.name, level: LEVELS[level], topic, text: q, options, answer: options.indexOf(a), why: e };
}

export const hide = ({ answer, why, ...rest }) => rest;

const deck = { shuffle: (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = randomInt(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; } };

const fits = (level, topics) => (x) => (level === 'mixed' || LEVELS[x[0]] === level) && (!topics || topics.includes(x[1]));

function draw(track, level, count, avoid = new Set(), topics) {
  const t = TRACKS[track];
  const match = fits(level, topics);
  let fixed = (t.items || []).map((x, i) => [x, id(track, 's', i)]).filter(([x]) => match(x)).map(([, q]) => q);
  fixed = deck.shuffle(fixed);
  fixed = [...fixed.filter((q) => !avoid.has(q)), ...fixed.filter((q) => avoid.has(q))];
  const gens = (t.gens || []).map((x, i) => [x, i]).filter(([x]) => match(x)).map(([, i]) => i);
  if (!gens.length) return fixed.slice(0, count);
  const out = fixed.slice(0, Math.min(fixed.length, Math.floor(count / 3)));
  for (let pool = []; out.length < count;) {
    if (!pool.length) pool = deck.shuffle(gens);
    out.push(id(track, 'g', pool.pop(), randomInt(0x7fffffff)));
  }
  return deck.shuffle(out);
}

export function available(track, level, topics) {
  const t = TRACKS[track], has = (l) => (l || []).filter(fits(level, topics)).length;
  return has(t.gens) ? GEN_CAP : Math.min(GEN_CAP, has(t.items));
}

// Unseen papers climb from basic to advanced. Seen rounds use the chosen level and count.
export function makeRound({ mode, track, level = 'mixed', count = 10, avoid = [] }) {
  if (!Object.hasOwn(TRACKS, track) || TRACKS[track].paper) return null;
  const skip = new Set(Array.isArray(avoid) ? avoid.slice(0, 200) : []);
  if (mode === 'unseen') return { ids: ['basic', 'intermediate', 'advanced'].flatMap((l) => draw(track, l, 5, skip)), minutes: TRACKS[track].minutes };
  if (level !== 'mixed' && !Object.values(LEVELS).includes(level)) return null;
  const k = Math.max(1, Math.min(available(track, level), Math.floor(Number(count)) || 10));
  return { ids: draw(track, level, k, skip), minutes: null };
}

// Mock papers follow the invitation: 100 minutes, then 30 minutes.
export function makeMock(round) {
  const ids = round === 1
    ? [...draw('logical', 'basic', 4), ...draw('aptitude', 'intermediate', 6), ...draw('maths', 'basic', 3), ...draw('logical', 'intermediate', 9), ...draw('maths', 'intermediate', 5), ...draw('blu-maths', 'mixed', 4), ...draw('aptitude', 'advanced', 4), ...draw('blu-logic', 'intermediate', 5)]
    : [...draw('blu-logic', 'advanced', 11), ...draw('logical', 'advanced', 9)];
  return round === 1 ? { ids, minutes: 100 } : { ids: deck.shuffle(ids), minutes: 30 };
}

// Practice for one lesson: about half from the question bank when it is open, the rest from the lesson's own topics.
const fromBank = (level, count, topics, skip = new Set(), keys = Object.keys(BANK_NAMES)) => {
  if (!hasBank()) return [];
  const all = deck.shuffle(keys.flatMap((k) => TRACKS[k].items.map((x, i) => [x, id(k, 's', i)]).filter(([x]) => fits(level, topics)(x)).map(([, q]) => q)));
  return [...all.filter((q) => !skip.has(q)), ...all.filter((q) => skip.has(q))].slice(0, count);
};
const strings = (l) => (Array.isArray(l) && l.length ? l.filter((x) => typeof x === 'string').slice(0, 20) : null);
export function makeLesson({ track, topics, bank, avoid }) {
  const own = strings(topics), extra = strings(bank), skip = new Set(Array.isArray(avoid) ? avoid.slice(0, 200) : []), count = 10;
  if (own && (!Object.hasOwn(TRACKS, track) || TRACKS[track].paper || TRACKS[track].secret)) return null;
  const banked = extra ? fromBank('mixed', count, extra, skip) : [], left = own ? available(track, 'mixed', own) : 0;
  const mine = own ? draw(track, 'mixed', Math.min(left, Math.max(count - banked.length, Math.floor(count / 2))), skip, own) : [];
  const ids = deck.shuffle([...mine, ...banked.slice(0, count - mine.length)]);
  return ids.length ? { ids, minutes: null } : null;
}
// Up to half of a mock section comes from the question bank when it is open.
const SISTERS = { logical: ['bank-logical', 'bank-analytical'], aptitude: ['bank-quant'] };
const section = (track, level, count) => { const b = fromBank(level, Math.floor(count / 2), null, new Set(), SISTERS[track]); return [...b, ...draw(track, level, count - b.length)]; };

// Public mock papers for the Study page. The first two are fixed, the others are new every time.
const fixed = (from, to) => Array.from({ length: to - from }, (_, i) => id('guide', 's', from + i));
const PAPERS = {
  starter: { minutes: 50, ids: () => fixed(0, 25) },
  puzzles: { minutes: 30, ids: () => fixed(25, 37) },
  long: { minutes: 100, ids: () => [...section('logical', 'basic', 8), ...section('aptitude', 'basic', 6), ...section('logical', 'intermediate', 10), ...section('aptitude', 'intermediate', 8), ...section('logical', 'advanced', 4), ...section('aptitude', 'advanced', 4)] },
  sprint: { minutes: 30, ids: () => [...section('logical', 'intermediate', 6), ...section('logical', 'advanced', 14)] },
};
export const makePaper = (name) => (typeof name === 'string' && Object.hasOwn(PAPERS, name) ? { ids: PAPERS[name].ids(), minutes: PAPERS[name].minutes } : null);
