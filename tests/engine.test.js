import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, addPrivate, available, build, hide, makeMock, makeRound } from '../server/engine.js';
import { existsSync } from 'node:fs';
import { APT, LOG, MATH } from '../server/generators.js';
import { rng } from '../server/rng.js';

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
  for (const k of Object.keys(TRACKS).filter((x) => !TRACKS[x].secret)) {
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
