import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync(new URL('../src/scripts/carosello.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

const GIRO = 1000;
const DURATA = 40000;

function setup({ reducedMotion = false } = {}) {
  class Target {
    listeners = new Map();
    addEventListener(type, callback, options) {
      const listeners = this.listeners.get(type) ?? [];
      listeners.push({ callback, capture: options === true || options?.capture === true });
      this.listeners.set(type, listeners);
    }
    emit(type, event = {}, captureOnly = false) {
      for (const listener of this.listeners.get(type) ?? []) {
        if (!captureOnly || listener.capture) listener.callback(event);
      }
    }
  }
  const animazioni = [];
  class Animazione {
    currentTime = 0;
    playbackRate = 1;
    playState = 'running';
    constructor() {
      animazioni.push(this);
    }
    cancel() {
      this.playState = 'idle';
    }
    pause() {
      this.playState = 'paused';
    }
    play() {
      this.playState = 'running';
    }
    updatePlaybackRate(rate) {
      this.playbackRate = rate;
    }
  }
  const osservatori = [];
  const document = new Target();
  const window = new Target();
  const dialogs = [];
  class Dialog {
    open = true;
    constructor() {
      dialogs.push(this);
      osservatori.forEach((callback) => callback());
    }
    close() {
      this.open = false;
      document.emit('close', { target: this }, true);
    }
  }
  const rows = Array.from({ length: 2 }, () => {
    const row = new Target();
    const classes = new Set();
    const track = { scrollWidth: GIRO * 2, style: {}, querySelectorAll: () => [], animate: () => (track.anim = new Animazione()) };
    Object.assign(row, {
      track,
      focusVisible: false,
      dataset: { giro: String(DURATA / 1000) },
      scrollLeft: 0,
      classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value), contains: (value) => classes.has(value) },
      querySelector: (selector) => (selector === ':focus-visible' ? (row.focusVisible ? row : null) : track),
      contains: (target) => target === row,
    });
    return row;
  });
  document.hidden = false;
  document.body = {};
  document.querySelectorAll = () => rows;
  document.querySelector = () => dialogs.find((dialog) => dialog.open) ?? null;
  document.elementFromPoint = (x, y) => {
    if (x < 0 || x >= 400) return null;
    return rows.find((_, index) => y >= 100 + index * 200 && y < 200 + index * 200) ?? null;
  };
  window.matchMedia = () => ({ matches: reducedMotion });
  let now = 1000;
  let nextTimer = 0;
  let frames = [];
  const timers = new Map();
  const setTimeout = (callback, delay) => {
    const id = ++nextTimer;
    timers.set(id, { callback, at: now + delay });
    return id;
  };
  window.setTimeout = setTimeout;
  vm.runInNewContext(source, {
    window,
    document,
    HTMLDialogElement: Dialog,
    exports: {},
    performance: { now: () => now },
    requestAnimationFrame: (callback) => frames.push(callback),
    setTimeout,
    clearTimeout: (id) => timers.delete(id),
    IntersectionObserver: class {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        this.callback([{ isIntersecting: true }]);
      }
    },
    MutationObserver: class {
      constructor(callback) {
        osservatori.push(callback);
      }
      observe() {}
    },
  });
  const frame = (elapsed = 16) => {
    now += elapsed;
    for (const animazione of animazioni) if (animazione.playState === 'running') animazione.currentTime += elapsed * animazione.playbackRate;
    for (const [id, timer] of timers) {
      if (timer.at <= now) {
        timers.delete(id);
        timer.callback();
      }
    }
    const pending = frames;
    frames = [];
    pending.forEach((callback) => callback(now));
  };
  const frames_ = (n, elapsed = 16) => {
    for (let i = 0; i < n; i++) frame(elapsed);
  };
  return { rows, window, document, Dialog, frame, frames: frames_ };
}

const mouse = { pointerType: 'mouse', button: 0, clientX: 200, clientY: 150 };
const posizione = (row) => {
  const anim = row.track.anim;
  return anim && anim.playState !== 'idle' ? (anim.currentTime / DURATA) * GIRO : row.scrollLeft;
};
const posizioni = (rows) => rows.map(posizione);
const inMovimento = (rows, prima) => rows.forEach((row, index) => assert.ok(posizione(row) > prima[index], `fila ${index}`));

test('entrambe le file partono da sole e il mouse sopra le rallenta fino a fermarle', () => {
  const { rows, frame, frames } = setup();
  const prima = posizioni(rows);
  frame();
  inMovimento(rows, prima);
  rows.forEach((row) => row.emit('pointerenter', mouse));
  frame();
  assert.ok(rows.every((row) => row.track.anim.playbackRate > 0 && row.track.anim.playbackRate < 1));
  frames(40);
  const ferme = posizioni(rows);
  frame();
  assert.deepEqual(posizioni(rows), ferme);
  rows.forEach((row) => row.emit('pointerleave', mouse));
  frames(40);
  assert.ok(rows.every((row) => row.track.anim.playbackRate === 1));
});

test('chiudendo la modale con il mouse sulle card la fila resta ferma e l’altra riparte', () => {
  const { rows, window, Dialog, frame, frames } = setup();
  window.emit('pointermove', mouse, true);
  rows[0].emit('pointerenter', mouse);
  rows[0].emit('pointerdown', mouse);
  window.emit('pointerup');
  const dialog = new Dialog();
  frames(40);
  const prima = posizioni(rows);
  frame();
  assert.deepEqual(posizioni(rows), prima);
  dialog.close();
  frames(40);
  assert.equal(posizione(rows[0]), prima[0]);
  assert.ok(posizione(rows[1]) > prima[1]);
  frames(10, 300);
  assert.equal(posizione(rows[0]), prima[0]);
  rows[0].emit('pointerleave', mouse);
  const fuori = posizioni(rows);
  frames(40);
  inMovimento(rows, fuori);
});

test('una chiusura touch non eredita la pausa del mouse usato prima', () => {
  const { rows, window, Dialog, frames } = setup();
  window.emit('pointermove', mouse, true);
  rows[0].emit('pointerenter', mouse);
  const dialog = new Dialog();
  window.emit('pointerdown', { ...mouse, pointerType: 'touch' }, true);
  frames(40);
  const prima = posizioni(rows);
  dialog.close();
  frames(40);
  inMovimento(rows, prima);
});

test('un trascinamento interrotto non resta attivo dopo la chiusura', () => {
  const { rows, window, Dialog, frames } = setup();
  rows.forEach((row) => row.emit('pointerdown', mouse));
  window.emit('pointermove', { ...mouse, clientX: 170 });
  assert.ok(rows.every((row) => row.classList.contains('trascinando')));
  const dialog = new Dialog();
  window.emit('pointermove', { ...mouse, clientY: 700 }, true);
  dialog.close();
  const prima = posizioni(rows);
  window.emit('pointermove', { ...mouse, clientX: 900 });
  assert.deepEqual(posizioni(rows), prima);
  assert.ok(rows.every((row) => !row.classList.contains('trascinando')));
  rows.forEach((row) => row.emit('pointerleave', mouse));
  frames(40);
  inMovimento(rows, prima);
});

test('la ripresa aspetta che anche l’ultima modale sia chiusa', () => {
  const { rows, Dialog, frames } = setup();
  rows.forEach((row) => row.emit('touchstart'));
  rows.forEach((row) => row.emit('touchend'));
  const prima = new Dialog();
  const ultima = new Dialog();
  frames(10, 300);
  const ferme = posizioni(rows);
  prima.close();
  frames(40);
  assert.deepEqual(posizioni(rows), ferme);
  ultima.close();
  frames(40);
  inMovimento(rows, ferme);
});

test('il movimento ridotto resta rispettato anche dopo una modale', () => {
  const { rows, Dialog, frames } = setup({ reducedMotion: true });
  assert.ok(rows.every((row) => !row.track.anim));
  new Dialog().close();
  frames(40);
  assert.deepEqual(posizioni(rows), [0, 0]);
});

test('la fila con il focus da tastiera rimane ferma mentre l’altra continua', () => {
  const { rows, frame, frames } = setup();
  rows[0].focusVisible = true;
  rows[0].emit('focusin');
  const prima = posizioni(rows);
  frames(10, 300);
  assert.equal(posizione(rows[0]), prima[0]);
  assert.ok(posizione(rows[1]) > prima[1]);
  rows[0].focusVisible = false;
  rows[0].emit('focusout', { relatedTarget: null });
  frames(10, 300);
  const dopo = posizioni(rows);
  frame();
  inMovimento(rows, dopo);
});
