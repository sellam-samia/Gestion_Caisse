'use strict';
// Le serveur démarre, les routes se chargent seules, les fonctions vides répondent 501.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helpers/testDb');
setup({ seed: true });
const app = require('../src/app');

let server; let base;
test.before(async () => { await new Promise((r) => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => server.close());

test('GET /api/health', async () => {
  const j = await (await fetch(`${base}/api/health`)).json();
  assert.deepEqual(j, { ok: true, data: { status: 'up' } });
});

test('GET /api/settings répond sans exposer le PIN', async () => {
  const r = await fetch(`${base}/api/settings`);
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal('pin_hash' in j.data, false);
});

test('fonction pas encore écrite : 501 NOT_IMPLEMENTED', async () => {
  const r = await fetch(`${base}/api/envelopes`);
  assert.equal(r.status, 501);
  assert.equal((await r.json()).code, 'NOT_IMPLEMENTED');
});

test('route inconnue : 404 au même format', async () => {
  const r = await fetch(`${base}/api/nimporte`);
  assert.equal(r.status, 404);
  assert.equal((await r.json()).ok, false);
});
