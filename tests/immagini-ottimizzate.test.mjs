import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { carica } from './carica.mjs';

const caricaCache = () =>
  carica(
    'lib/immagini-ottimizzate.ts',
    { 'node:crypto': crypto, './storage': { nonTrovato: () => new Response('Not found', { status: 404 }) } },
    { Response, URLSearchParams, Uint8Array },
  ).immagineOttimizzata;

const url = new URL('https://example.test/_image?href=/_astro/foto.jpg&w=320&f=webp');

test('HEAD non avvelena la cache GET e non restituisce un corpo', async () => {
  const cache = caricaCache();
  let chiamate = 0;
  const genera = () => {
    chiamate++;
    return Promise.resolve(new Response('foto', { headers: { 'Content-Type': 'image/webp' } }));
  };
  const head = await cache(new Request(url, { method: 'HEAD' }), url, genera);
  assert.equal(await head.text(), '');
  const get = await cache(new Request(url), url, genera);
  assert.equal(await get.text(), 'foto');
  assert.equal(chiamate, 2);
  const secondo = await cache(new Request(url, { method: 'HEAD' }), url, genera);
  assert.equal(await secondo.text(), '');
  assert.equal(secondo.headers.get('content-length'), '4');
  assert.equal(chiamate, 2);
});

test('la cache deduplica richieste concorrenti e ignora parametri duplicati', async () => {
  const cache = caricaCache();
  let chiamate = 0;
  const genera = async () => {
    chiamate++;
    return new Response('foto');
  };
  const risultati = await Promise.all([cache(new Request(url), url, genera), cache(new Request(url), url, genera)]);
  assert.equal(chiamate, 1);
  assert.equal(await risultati[0].text(), 'foto');
  assert.equal(await risultati[1].text(), 'foto');
  const doppio = new URL(url);
  doppio.searchParams.append('w', '640');
  assert.equal((await cache(new Request(doppio), doppio, genera)).status, 302);
  assert.equal(chiamate, 1);
});
