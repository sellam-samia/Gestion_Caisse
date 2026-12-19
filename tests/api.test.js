'use strict';
// Le serveur démarre et expose les routes de l'API.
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

test('GET /api/envelopes retourne les enveloppes actives avec leur solde', async () => {
  const r = await fetch(`${base}/api/envelopes`);
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.equal(j.ok, true);
  assert.equal(j.data.length, 6);
  assert.equal(j.data[0].name, 'Salaires imam');
  assert.equal(typeof j.data[0].balanceCents, 'number');
});

test('route inconnue : 404 au même format', async () => {
  const r = await fetch(`${base}/api/nimporte`);
  assert.equal(r.status, 404);
  assert.equal((await r.json()).ok, false);
});
test('fonction pas encore écrite : NOT_IMPLEMENTED devient une réponse HTTP 501', () => {
  // Ne dépend d'aucun module : reste vrai même quand toutes les fonctions sont écrites.
  const { notImplemented } = require('../src/utils/result');
  const { send } = require('../src/utils/http');
  const r = notImplemented('X.test');
  let status; let payload;
  send({ status(c) { status = c; return this; }, json(p) { payload = p; } }, r);
  assert.equal(status, 501);
  assert.equal(payload.code, 'NOT_IMPLEMENTED');
});