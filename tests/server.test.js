import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAuth } from '../server/auth.js';
import { createApp } from '../server/app.js';

const file = join(mkdtempSync(join(tmpdir(), 'cc-')), 'p.json');
const server = createApp({ auth: createAuth(file, ''), dist: 'dist', pyodide: 'node_modules/pyodide' });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const post = (path, data, headers = {}) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data) });
test.after(() => server.close());

test('private content stays shut until the passcode is entered', { skip: !existsSync('server/bank/private.js') }, async () => {
  for (const [p, d] of [['/api/round', { mock: 1 }], ['/api/round', { mode: 'seen', track: 'blu-logic' }], ['/api/questions', { ids: ['blu-logic.s.0'] }], ['/api/grade', { ids: ['dsa.s.0', 'blu-maths.s.0'] }]]) assert.equal((await post(p, d)).status, 401, p);
  assert.equal((await fetch(base + '/api/private')).status, 401);
  assert.ok(!JSON.stringify(await (await fetch(base + '/api/home')).json()).includes('blu-'));

  assert.equal((await post('/api/private/setup', { passcode: 'abcdef1' }, { 'X-Forwarded-For': '9.9.9.9' })).status, 403);
  assert.equal((await post('/api/private/setup', { passcode: '123' })).status, 400);
  const made = await post('/api/private/setup', { passcode: 'test-code-1' });
  assert.equal(made.status, 200);
  assert.match(made.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  assert.ok(!readFileSync(file, 'utf8').includes('test-code-1'));
  assert.equal((await post('/api/private/setup', { passcode: 'other-code' })).status, 409);

  const Cookie = made.headers.get('set-cookie').split(';')[0];
  const mock = await (await post('/api/round', { mock: 2 }, { Cookie })).json();
  assert.equal(mock.questions.length, 20); assert.equal(mock.minutes, 30);
  assert.ok(mock.questions.every((q) => !('answer' in q)));
  await post('/api/private/lock', {}, { Cookie });
  assert.equal((await fetch(base + '/api/private', { headers: { Cookie } })).status, 401);
});

test('grading marks right, wrong and skipped', async () => {
  const ids = ['dsa.s.0', 'dsa.s.1', 'dsa.s.2'];
  const all = (await (await post('/api/grade', { ids })).json()).results;
  assert.ok(all.every((r) => r.choice === null && !r.correct));
  const choices = { [ids[0]]: all[0].answer, [ids[1]]: (all[1].answer + 1) % 4 };
  const r = (await (await post('/api/grade', { ids, choices })).json()).results;
  assert.deepEqual(r.map((x) => x.correct), [true, false, false]);
});

test('bad requests are refused', async () => {
  assert.equal((await post('/api/questions', { ids: 'x' })).status, 400);
  assert.equal((await post('/api/round', { mode: 'seen', track: '__proto__' })).status, 400);
  assert.equal((await fetch(base + '/..%2fserver%2fauth.js')).status, 404);
  assert.equal((await fetch(base + '/data/passcode.json')).status, 404);
  assert.equal((await fetch(base + '/api/grade', { method: 'POST', body: '{}' })).status, 415);
});

test('five wrong passcodes lock the door for a while', async () => {
  await post('/api/private/setup', { passcode: 'test-code-1' }); // already set if the private test ran
  for (let i = 0; i < 5; i++) assert.equal((await post('/api/private/unlock', { passcode: 'nope' })).status, 401);
  assert.equal((await post('/api/private/unlock', { passcode: 'test-code-1' })).status, 429);
});
