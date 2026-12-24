import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { PROBLEMS, same } from '../src/problems.js';

test('JavaScript solutions pass their tests', () => {
  for (const p of PROBLEMS) {
    const f = new Function(`${p.js}\n;return ${p.fn}`)();
    for (const [args, want] of p.tests) assert.ok(same(f(...structuredClone(args)), want, p.anyOrder), `${p.title} ${JSON.stringify(args)}`);
  }
});

test('Python solutions pass their tests', () => {
  const run = spawnSync('python', ['-c', 'import sys,json\nout=[]\nfor p in json.load(sys.stdin):\n    s={}\n    exec(p["py"],s)\n    out.append([s[p["fn"]](*a) for a,_ in p["tests"]])\nprint(json.dumps(out))'], { input: JSON.stringify(PROBLEMS), encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  JSON.parse(run.stdout).forEach((got, i) => got.forEach((g, j) => assert.ok(same(g, PROBLEMS[i].tests[j][1], PROBLEMS[i].anyOrder), `${PROBLEMS[i].title} test ${j}: ${JSON.stringify(g)}`)));
});
