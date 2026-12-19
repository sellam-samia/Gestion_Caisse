'use strict';
// M6 · Réglages et PIN — base en mémoire + seed_demo.sql
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'caisse-b-settings-'));
process.env.ATTACHMENTS_DIR = path.join(tmp, 'attachments');
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const svc = require('../../src/services/settings.service');
const core = require('../../src/services/core.service');

test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('updateIdentity : enregistre nom, adresse, responsable (snake_case et camelCase)', () => {
  let r = svc.updateIdentity({ structure_name: 'Mosquée Al-Nour', address: '12 rue de la Paix', manager_name: 'Karim' });
  assert.equal(r.ok, true);
  assert.equal(r.data.structure_name, 'Mosquée Al-Nour');
  r = svc.updateIdentity({ managerName: 'Samir' });
  assert.equal(r.data.manager_name, 'Samir');
  assert.equal(r.data.structure_name, 'Mosquée Al-Nour'); // le reste ne bouge pas
  assert.equal(core.getSettings().address, '12 rue de la Paix');
});

test('updateIdentity : refuse un texte trop long ou non textuel', () => {
  assert.equal(svc.updateIdentity({ structure_name: 'x'.repeat(201) }).code, 'VALIDATION');
  assert.equal(svc.updateIdentity({ address: 42 }).code, 'VALIDATION');
});

test('les réglages renvoyés ne contiennent jamais le sel ni le hachage', () => {
  const r = svc.updateIdentity({ address: 'ici' });
  assert.equal('pin_hash' in r.data, false);
  assert.equal('pin_salt' in r.data, false);
});

test('formatMoney : format par défaut, négatif, puis réglages personnalisés', () => {
  assert.equal(svc.formatMoney(348200).data, '3 482,00 €');
  assert.equal(svc.formatMoney(-1234).data, '-12,34 €');
  assert.equal(svc.formatMoney(0).data, '0,00 €');
  svc.updateCurrency({ currency_symbol: 'DA', number_format: 'DOT_COMMA', show_cents: false });
  assert.equal(svc.formatMoney(348200).data, '3.482 DA');
  svc.updateCurrency({ number_format: 'COMMA_DOT', show_cents: true });
  assert.equal(svc.formatMoney(123456789).data, '1,234,567.89 DA');
  assert.equal(svc.formatMoney('abc').code, 'VALIDATION');
  assert.equal(svc.formatMoney(null).code, 'VALIDATION');
});

test('updateCurrency : accepte camelCase et les anciennes étiquettes, refuse le reste', () => {
  assert.equal(svc.updateCurrency({ numberFormat: '1 234,56' }).data.number_format, 'SPACE_COMMA');
  assert.equal(svc.updateCurrency({ number_format: '1.234,56' }).data.number_format, 'DOT_COMMA');
  assert.equal(svc.updateCurrency({ number_format: 'n_importe_quoi' }).code, 'VALIDATION');
  assert.equal(svc.updateCurrency({ currency_symbol: '   ' }).code, 'VALIDATION');
  assert.equal(svc.updateCurrency({ show_cents: 'peut-être' }).code, 'VALIDATION');
  svc.updateCurrency({ currency_symbol: '€', number_format: 'SPACE_COMMA', show_cents: 1 });
});

test('updatePeriodMode : MONTHLY, YEARLY, CUSTOM et erreurs', () => {
  assert.equal(svc.updatePeriodMode({ period_mode: 'YEARLY' }).data.period_mode, 'YEARLY');
  assert.equal(svc.updatePeriodMode({ period_mode: 'WEEKLY' }).code, 'VALIDATION');
  assert.equal(svc.updatePeriodMode({ period_mode: 'CUSTOM' }).code, 'VALIDATION');
  assert.equal(svc.updatePeriodMode({ period_mode: 'CUSTOM', period_start: '2026-12-31', period_end: '2026-12-01' }).code, 'VALIDATION');
  assert.equal(svc.updatePeriodMode({ period_mode: 'CUSTOM', period_start: '2026-02-30', period_end: '2026-03-01' }).code, 'VALIDATION');
  const r = svc.updatePeriodMode({ period_mode: 'CUSTOM', period_start: '2026-01-01', period_end: '2026-06-30' });
  assert.equal(r.ok, true);
  assert.deepEqual([r.data.period_start, r.data.period_end], ['2026-01-01', '2026-06-30']);
  const back = svc.updatePeriodMode({ period_mode: 'MONTHLY' }); // les dates sont effacées hors mode libre
  assert.deepEqual([back.data.period_start, back.data.period_end], [null, null]);
});

test('updateAlertSettings : alertes, découvert autorisé, mode', () => {
  const r = svc.updateAlertSettings({ alerts_enabled: false, allow_negative: false, negative_mode: 'CONFIRM' });
  assert.deepEqual([r.data.alerts_enabled, r.data.allow_negative, r.data.negative_mode], [0, 0, 'CONFIRM']);
  assert.equal(svc.updateAlertSettings({ negativeMode: 'WARN' }).data.negative_mode, 'WARN');
  assert.equal(svc.updateAlertSettings({ negative_mode: 'AUCUN' }).code, 'VALIDATION');
  svc.updateAlertSettings({ alerts_enabled: true, allow_negative: true });
});

test('updateBackupSettings : sauvegarde automatique', () => {
  const r = svc.updateBackupSettings({ auto_backup_enabled: false, auto_backup_dir: 'D:/Sauvegardes' });
  assert.deepEqual([r.data.auto_backup_enabled, r.data.auto_backup_dir], [0, 'D:/Sauvegardes']);
  assert.equal(svc.updateBackupSettings({ auto_backup_dir: '' }).data.auto_backup_dir, null);
  svc.updateBackupSettings({ auto_backup_enabled: true });
});

test('setLogo : copie le fichier, refuse un mauvais format ou un fichier absent', () => {
  const png = path.join(tmp, 'logo.png');
  fs.writeFileSync(png, Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]));
  const r = svc.setLogo(png);
  assert.equal(r.ok, true);
  assert.match(r.data.logo_path, /^logo\/logo_\d+\.png$/);
  const abs = svc.getLogoAbsolutePath();
  assert.ok(abs && fs.existsSync(abs));
  const first = abs;
  const gif = path.join(tmp, 'logo.gif');
  fs.writeFileSync(gif, 'GIF89a');
  assert.equal(svc.setLogo(gif).code, 'VALIDATION');
  assert.equal(svc.setLogo(path.join(tmp, 'absent.png')).code, 'FILE_ERROR');
  assert.equal(svc.setLogo(undefined).code, 'FILE_ERROR');
  // un nouveau logo remplace l'ancien fichier
  fs.writeFileSync(png, Buffer.from([0x89, 0x50, 0x4e, 0x47, 9, 9]));
  return new Promise((resolve) => setTimeout(resolve, 5)).then(() => {
    assert.equal(svc.setLogo(png).ok, true);
    assert.equal(fs.existsSync(first), false);
  });
});

test('PIN : format et confirmation', () => {
  assert.equal(svc.setPin('12', '12').code, 'VALIDATION');
  assert.equal(svc.setPin('abcd', 'abcd').code, 'VALIDATION');
  assert.equal(svc.setPin('123456789', '123456789').code, 'VALIDATION');
  assert.equal(svc.setPin('1234', '4321').code, 'VALIDATION');
  assert.equal(core.getSettings().pin_enabled, 0);
});

test('PIN : activé, haché avec un sel, jamais en clair', () => {
  const r = svc.setPin('1234', '1234');
  assert.equal(r.ok, true);
  assert.equal(r.data.pin_enabled, 1);
  assert.equal('pin_hash' in r.data, false);
  const raw = db.prepare('SELECT pin_salt, pin_hash FROM app_settings WHERE id = 1').get();
  assert.ok(raw.pin_salt && raw.pin_hash);
  assert.notEqual(raw.pin_hash, '1234');
  assert.equal(JSON.stringify(raw).includes('1234'), false);
  // deux activations donnent deux sels différents
  svc.setPin('1234', '1234');
  assert.notEqual(db.prepare('SELECT pin_salt FROM app_settings').get().pin_salt, raw.pin_salt);
});

test('verifyPin : bon PIN accepté, mauvais PIN refusé (PIN_INVALID)', () => {
  assert.equal(svc.verifyPin('1234').data.unlocked, true);
  const bad = svc.verifyPin('0000');
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'PIN_INVALID');
  assert.equal(svc.verifyPin(undefined).code, 'PIN_INVALID');
  svc.resetPinGuard();
});

test('verifyPin : 5 erreurs de suite verrouillent même le bon PIN', () => {
  svc.resetPinGuard();
  for (let i = 0; i < 5; i += 1) assert.equal(svc.verifyPin('9999').code, 'PIN_INVALID');
  const locked = svc.verifyPin('1234');
  assert.equal(locked.code, 'PIN_INVALID');
  assert.match(locked.message, /Trop de tentatives/);
  svc.resetPinGuard();
  assert.equal(svc.verifyPin('1234').ok, true);
});

test('disablePin : exige le bon PIN actuel', () => {
  assert.equal(svc.disablePin('0000').code, 'PIN_INVALID');
  assert.equal(core.getSettings().pin_enabled, 1);
  svc.resetPinGuard();
  const r = svc.disablePin('1234');
  assert.equal(r.ok, true);
  assert.equal(r.data.pin_enabled, 0);
  const raw = db.prepare('SELECT pin_salt, pin_hash FROM app_settings WHERE id = 1').get();
  assert.deepEqual(raw, { pin_salt: null, pin_hash: null });
  assert.equal(svc.disablePin('1234').code, 'VALIDATION'); // déjà désactivé
  assert.deepEqual(svc.verifyPin('nimporte').data, { unlocked: true, pin_enabled: false }); // accès libre
});
