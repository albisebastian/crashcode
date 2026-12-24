import test from 'node:test';
import assert from 'node:assert/strict';
import { seal, stretch, unseal } from '../src/seal.js';

test('sealed content opens only with the right passphrase and is unreadable otherwise', async () => {
  const data = { secret: 'eigenvalue puzzle ₹ λ' }, box = await seal(data, 'four plain test words');
  assert.ok(!JSON.stringify(box).includes('eigenvalue'));
  assert.deepEqual(await unseal(box, await stretch('four plain test words', box.salt, box.rounds)), data);
  await assert.rejects(async () => unseal(box, await stretch('four plain test word', box.salt, box.rounds)));
});
