import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { carica } from './carica.mjs';

test('un nuovo login admin non conserva i privilegi sviluppatore della sessione precedente', async () => {
  const { login, isLoggedIn, isSviluppatore } = carica('lib/auth.ts', {
    'node:crypto': crypto,
    'astro:env/server': { DASHBOARD_PASSWORD: 'admin-test', SVILUPPATORI_PASSWORD: 'dev-test' },
  });
  const dati = new Map();
  const sessione = { regenerate: async () => {}, get: (k) => dati.get(k), set: (k, v) => dati.set(k, v) };
  await login(sessione, 'sviluppatore');
  assert.equal(await isSviluppatore(sessione), true);
  await login(sessione, 'admin');
  assert.equal(await isLoggedIn(sessione), true);
  assert.equal(await isSviluppatore(sessione), false);
});
