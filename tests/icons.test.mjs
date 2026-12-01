import assert from 'node:assert/strict';
import test from 'node:test';
import { icons, svg } from '../src/icons/inballet.mjs';

const semplici = new Set([
  'bars',
  'minus',
  'xmark',
  'arrow-right',
  'arrow-left',
  'arrow-up',
  'arrow-down',
  'chevron-right',
  'chevron-left',
  'chevron-down',
  'arrow-up-right-from-square',
  'arrows-left-right',
  'arrows-up-down-left-right',
  'arrow-trend-up',
  'expand',
  'compress',
  'arrows-rotate',
  'redo-alt',
  'rotate-left',
  'shuffle',
  'check',
  'circle',
  'plus',
  'grip-lines',
]);

test('solo i comandi elementari sono monocolore, anche con gli alias', () => {
  for (const [nome, icona] of Object.entries(icons)) {
    assert.equal(Boolean(icona.monochrome), semplici.has(nome), nome);
    if (!semplici.has(nome)) assert.ok(icona.accent, nome);
  }
  assert.equal(svg('times', { layer: 'accent' }), svg('xmark', { layer: 'accent' }));
});

test('contatti, social e azioni conservano entrambi i livelli', () => {
  for (const nome of ['phone', 'envelope', 'location-dot', 'instagram', 'facebook', 'whatsapp', 'comments', 'share-alt', 'clock-check', 'clock-xmark']) {
    assert.match(svg(nome, { layer: 'accent' }), /<(?:path|circle|rect|g)[ >]/, nome);
    assert.notEqual(svg(nome, { layer: 'outline' }), svg(nome, { layer: 'accent' }), nome);
  }
});
