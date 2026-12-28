import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK_NAMES, TRACKS, addBank, addPrivate, available, build, describe, hasBank, hide, makeLesson, makeMock, makePaper, makeRound } from '../server/engine.js';
import { existsSync, readFileSync } from 'node:fs';
import { APT, LOG, MATH } from '../server/generators.js';
import { rng } from '../server/rng.js';
import { LESSONS, PAPERS } from '../src/lessons.js';

const hasPrivate = existsSync('server/bank/private.js'); // absent from the public repository
if (hasPrivate) addPrivate(await import('../server/bank/private.js'));

const sound = (q, id) => {
  assert.ok(q, id);
  assert.equal(new Set(q.options).size, 4, `${id} has repeated options: ${q.options}`);
  assert.ok(q.options.every((o) => o && !/undefined|NaN|Infinity/.test(o)), `${id}: ${q.options}`);
  assert.ok(q.text && q.why && !/undefined|NaN/.test(q.text + q.why), id);
  assert.ok(q.answer >= 0 && q.answer < 4, id);
};

test('every fixed question is complete with four different options', () => {
  for (const [k, t] of Object.entries(TRACKS)) (t.items || []).forEach((x, i) => { assert.equal(x.length, 8, `${k}.${i}`); sound(build(`${k}.s.${i}`), `${k}.s.${i}`); });
});

test('generated questions stay valid across many seeds', () => {
  for (const [k, list] of [['aptitude', APT], ['logical', LOG], ['maths', MATH]])
    list.forEach((g, i) => { const slow = /puzzle|table/i.test(g[1]); for (let s = 0; s < (slow ? 60 : 400); s++) sound(build(`${k}.g.${i}.${s}`), `${k}.g.${i}.${s}`); });
});

test('the same id always gives the same question', () => {
  for (const id of ['logical.g.11.77', 'aptitude.g.3.5', 'dsa.s.4']) assert.deepEqual(build(id), build(id));
});

test('answers agree with a second, independent calculation', () => {
  const by = (list, name, l) => list.find((g) => g[1] === name && (!l || g[0] === l))[2];
  for (let s = 0; s < 200; s++) {
    let q = by(LOG, 'Calendars')(rng(s)); const days = Number(/(\d+) days from/.exec(q.q)[1]);
    const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    assert.equal(q.a, D[(D.indexOf(/is (\w+)\./.exec(q.q)[1]) + days) % 7]);
    q = by(APT, 'Number theory')(rng(s)); const [, b, p, m] = /when (\d+)\^(\d+) is divided by (\d+)/.exec(q.q);
    assert.equal(q.a, String(BigInt(b) ** BigInt(p) % BigInt(m)));
    q = by(LOG, 'Elimination circle')(rng(s)); const k = Number(/^(\d+)/.exec(q.q)[1]); const pw = 2 ** Math.floor(Math.log2(k));
    assert.equal(q.a, String(2 * (k - pw) + 1));
    q = by(LOG, 'Painted cubes')(rng(s)); const side = Math.round(Math.cbrt(Number(/into (\d+)/.exec(q.q)[1]))), want = /exactly two/.test(q.q) ? 2 : /exactly one/.test(q.q) ? 1 : 0;
    let c = 0; const edge = (v) => (v === 0 || v === side - 1 ? 1 : 0);
    for (let x = 0; x < side; x++) for (let y = 0; y < side; y++) for (let z = 0; z < side; z++) if (edge(x) + edge(y) + edge(z) === want) c++;
    assert.equal(q.a, String(c));
    q = by(MATH, 'Eigenvalues')(rng(s)); const [a, one, cc, d] = q.q.match(/-?\d+/g).map(Number);
    for (const l of q.a.split(' and ').map(Number)) assert.ok((a - l) * (d - l) - one * cc === 0);
  }
});

test('round table clues point to the stated answer only', () => {
  const g = LOG.find((x) => x[1] === 'Round table')[2];
  const perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm(l.filter((_, j) => j !== i)).map((p) => [x, ...p])));
  for (let s = 0; s < 25; s++) {
    const { q, a } = g(rng(s)), names = [...new Set(q.match(/Asha|Bala|Charu|Dev|Esha|Farid|Gita|Hari/g))];
    const lines = q.split('\n').filter((l) => l.startsWith('•')), ask = q.split('\n').at(-1);
    while (names.length < 6) names.push(`x${names.length}`);
    const at = (p, x) => p.indexOf(x), diff = (p, x, y) => (at(p, x) - at(p, y) + 6) % 6;
    const ok = (p) => lines.every((l) => { const [x, y] = l.match(/Asha|Bala|Charu|Dev|Esha|Farid|Gita|Hari/g), d = diff(p, x, y); return /opposite/.test(l) ? d === 3 : /immediately/.test(l) ? d === 1 : /second/.test(l) ? d === 2 : d !== 1 && d !== 5; });
    const z = /(\w+)\?$/.exec(ask)[1], off = /opposite/.test(ask) ? 3 : /left/.test(ask) ? 1 : 5;
    const answers = new Set(perm(names.slice(1)).map((p) => [names[0], ...p]).filter(ok).map((p) => p[(at(p, z) + off) % 6]));
    assert.deepEqual([...answers].map((x) => (x.startsWith('x') ? a : x)), [a], q);
  }
});

test('rounds have the right size and shape', () => {
  for (const k of Object.keys(TRACKS).filter((x) => !TRACKS[x].secret && !TRACKS[x].paper)) {
    const r = makeRound({ mode: 'unseen', track: k });
    assert.equal(new Set(r.ids).size, 15, k);
    assert.deepEqual(r.ids.map((i) => build(i).level), [...Array(5).fill('basic'), ...Array(5).fill('intermediate'), ...Array(5).fill('advanced')]);
    for (const level of ['basic', 'intermediate', 'advanced', 'mixed']) {
      const s = makeRound({ mode: 'seen', track: k, level, count: 99 });
      assert.equal(s.ids.length, available(k, level));
      if (level !== 'mixed') assert.ok(s.ids.every((i) => build(i).level === level));
    }
  }
  if (!hasPrivate) return;
  assert.equal(new Set(makeMock(1).ids).size, 40);
  assert.equal(new Set(makeMock(2).ids).size, 20);
});

test('bad ids are refused and hidden questions carry no answer', () => {
  for (const id of ['', 'x', 'dsa.s.999', 'dsa.g.0.1', 'constructor.s.0', '__proto__.s.0', 'logical.g.0.-1', 'logical.g.0', null, 5]) assert.equal(build(id), null);
  const q = hide(build('dsa.s.0')); assert.ok(!('answer' in q) && !('why' in q));
});

test('every lesson can start practice on its own topics', () => {
  assert.equal(new Set(LESSONS.map((l) => l.key)).size, LESSONS.length);
  for (const { key, track, topics, bank } of LESSONS.filter((l) => l.topics)) {
    for (const t of topics) assert.ok(available(track, 'mixed', [t]) > 0, `${key}: no questions on ${t}`);
    const { ids } = makeLesson({ track, topics, bank });
    assert.equal(new Set(ids).size, ids.length, key); assert.ok(ids.length > 0 && ids.length <= 10, key);
    assert.ok(ids.every((i) => topics.includes(build(i).topic)), key);
  }
  assert.equal(makeLesson({ track: 'logical', topics: ['nope'] }), null);
  assert.equal(makeLesson({ track: '__proto__', topics: ['Ranking'] }), null);
  assert.equal(makeLesson({ bank: ['Geometry'] }), null); // locked
});

test('lesson blocks are complete', () => {
  for (const l of LESSONS) for (const b of l.blocks) {
    assert.equal(Object.keys(b).length, 1, l.key);
    if (b.table) assert.ok(b.table.every((r) => r.length === b.table[0].length && r.every(Boolean)), `${l.key}: ${b.table[0]}`);
    if (b.ex) assert.ok(b.ex.q && b.ex.a && b.ex.steps.length, `${l.key}: ${b.ex.q}`);
  }
  for (const l of LESSONS.filter((x) => x.group !== 'Start here')) assert.ok(l.blocks.some((b) => b.ex) || l.key === 'geometry', `${l.key} has no example`);
});

test('study papers match what the page promises', () => {
  for (const p of PAPERS) {
    const made = makePaper(p.key);
    assert.equal(new Set(made.ids).size, p.n, p.key); assert.equal(made.minutes, p.minutes);
    made.ids.forEach((i) => sound(build(i), i));
  }
  assert.equal(makePaper('__proto__'), null); assert.equal(makePaper(1), null);
  assert.ok(!describe(false).some((t) => t.key === 'guide'));
  assert.equal(TRACKS.guide.items.length, 37);
});

test('floor clues allow one order, and syllogisms hold in every case', () => {
  const by = (n) => LOG.findLast((g) => g[1] === n)[2];
  const perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm(l.filter((_, j) => j !== i)).map((p) => [x, ...p])));
  for (let s = 0; s < 60; s++) {
    const { q, a } = by('Floor puzzle')(rng(s)), names = q.split(' live on')[0].split(', '), lines = q.split('\n').filter((l) => l.startsWith('•'));
    const ok = (p) => lines.every((l) => { const [x, y] = names.filter((n) => l.includes(n)).sort((m, n) => l.indexOf(m) - l.indexOf(n)).map((n) => p.indexOf(n) + 1); return /even/.test(l) ? x % 2 === 0 : /odd/.test(l) ? x % 2 === 1 : /immediately/.test(l) ? x - y === 1 : /Exactly/.test(l) ? Math.abs(x - y) === 2 : x > y; });
    const fits = perm(names).filter(ok);
    assert.equal(fits.length, 1, q); assert.equal(fits[0][Number(/floor (\d)\?/.exec(q)[1]) - 1], a, q);
  }
  // Each of the 8 regions of a three-circle drawing is empty or not. Every group has at least one member.
  const cells = [0, 1, 2, 3, 4, 5, 6, 7], worlds = Array.from({ length: 256 }, (_, m) => cells.filter((c) => m >> c & 1)).filter((w) => [1, 2, 4].every((b) => w.some((c) => c & b)));
  for (let s = 0; s < 80; s++) {
    const { q, a, w } = by('Syllogism')(rng(s)), bits = {};
    const bit = (n) => (bits[n] ??= 1 << Object.keys(bits).length);
    const holds = (t, w) => { const [, how, x, not, y] = /(All|Some|No) (\w+) are (not )?(\w+)/.exec(t), X = bit(x), Y = bit(y); const both = w.some((c) => c & X && c & Y), only = w.some((c) => c & X && !(c & Y)); return how === 'All' ? !only : how === 'No' ? !both : not ? only : both; };
    const given = q.split('\n')[0].replace('Treat these as true: ', '').split('. '), real = worlds.filter((v) => given.every((g) => holds(g, v)));
    const must = (t) => real.every((v) => holds(t, v));
    if (!a.startsWith('Nothing')) assert.ok(must(a), `${q} ${a}`);
    for (const x of w) assert.ok(!must(x), `${q} ${x}`);
  }
});

// Last, because it opens the bank for every test after it. The file is not in the public repository.
const bankFile = 'server/bank/question-bank.json';
test('the question bank is sound, and every topic in it has a lesson', { skip: !existsSync(bankFile) }, () => {
  addBank(JSON.parse(readFileSync(bankFile, 'utf8'))); assert.ok(hasBank());
  const taught = new Set(LESSONS.flatMap((l) => l.bank || []));
  for (const k of Object.keys(BANK_NAMES)) {
    assert.equal(TRACKS[k].items.length, 150);
    TRACKS[k].items.forEach((x, i) => { assert.equal(x.length, 8); assert.ok(x.every(Boolean)); assert.equal(new Set(x.slice(3, 7)).size, 4, `${k}.${i}`); assert.ok(taught.has(x[1]), `${k}: no lesson for ${x[1]}`); });
    assert.equal(new Set(makeRound({ mode: 'unseen', track: k }).ids).size, 15);
  }
  const has = (t) => Object.keys(BANK_NAMES).some((k) => TRACKS[k].items.some((x) => x[1] === t));
  for (const l of LESSONS.filter((x) => x.bank)) { l.bank.forEach((t) => assert.ok(has(t), `${l.key}: ${t}`)); const { ids } = makeLesson(l); assert.equal(new Set(ids).size, Math.min(ids.length, 10)); assert.ok(ids.length >= 6, `${l.key} ${ids.length}`); }
  for (const p of ['long', 'sprint']) { const { ids } = makePaper(p); assert.equal(new Set(ids).size, p === 'long' ? 40 : 20); assert.ok(ids.some((i) => i.startsWith('bank-'))); }
});
