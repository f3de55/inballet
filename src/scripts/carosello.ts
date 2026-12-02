const ridotto = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobile = window.matchMedia('(max-width: 768px)');
const SOGLIA_TRASCINAMENTO = 6;
const RAMPA = 500;
const RIPRESA = 2000;

let puntatoreMouse: { x: number; y: number } | null = null;
const aggiornaPuntatore = (event: PointerEvent) => {
  puntatoreMouse = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : null;
};
window.addEventListener('pointermove', aggiornaPuntatore, { capture: true, passive: true });
window.addEventListener('pointerdown', aggiornaPuntatore, { capture: true, passive: true });
window.addEventListener('pointerout', (event) => {
  if (event.pointerType === 'mouse' && !event.relatedTarget) puntatoreMouse = null;
});

const modaleAperta = () => !!document.querySelector('dialog[open]');

document.querySelectorAll<HTMLElement>('.carosello').forEach((fila) => {
  const track = fila.querySelector<HTMLElement>('.carosello-track');
  if (!track) return;

  const foto = [...track.querySelectorAll<HTMLImageElement>('img')];
  const ricarica = (img: HTMLImageElement) => {
    const src = img.currentSrc || img.src;
    if (!src || img.dataset.riprovato === '2') return;
    img.dataset.riprovato = String(Number(img.dataset.riprovato ?? 0) + 1);
    img.removeAttribute('srcset');
    img.src = '';
    img.src = src;
  };
  foto.forEach((img) => img.addEventListener('error', () => setTimeout(() => ricarica(img), 1500)));
  const controlla = () => foto.forEach((img) => img.complete && img.naturalWidth === 0 && img.src && ricarica(img));
  document.addEventListener('visibilitychange', () => !document.hidden && controlla());
  window.addEventListener('pageshow', controlla);

  if (ridotto.matches) return;

  const secondi = () => Number((mobile.matches && fila.dataset.giroMobile) || fila.dataset.giro) || 60;
  const giro = () => track.scrollWidth / 2;
  const mod = (x: number) => {
    const g = giro();
    return g ? ((x % g) + g) % g : 0;
  };

  let anim: Animation | null = null;
  let velocita = 1;
  let rampa = 0;
  let tRampa = 0;
  let sopra = false;
  let visibile = false;
  let fermo = false;
  let ripresa = 0;
  let ultimoScroll = 0;
  let trascinando = false;
  let spostato = false;

  const obiettivo = () => (sopra || modaleAperta() ? 0 : 1);
  const posizione = () => (anim ? mod((Number(anim.currentTime) / (secondi() * 1000)) * giro()) : mod(fila.scrollLeft));

  const passo = (t: number) => {
    rampa = 0;
    if (!anim) return;
    const meta = obiettivo();
    const dt = tRampa ? t - tRampa : 16;
    tRampa = t;
    velocita = meta > velocita ? Math.min(meta, velocita + dt / RAMPA) : Math.max(meta, velocita - dt / RAMPA);
    anim.updatePlaybackRate(velocita);
    if (velocita !== meta) rampa = requestAnimationFrame(passo);
  };

  const regola = () => {
    if (!anim) return;
    if (!visibile || document.hidden) {
      if (anim.playState !== 'paused') anim.pause();
      return;
    }
    if (anim.playState === 'paused') anim.play();
    if (!rampa && velocita !== obiettivo()) {
      tRampa = 0;
      rampa = requestAnimationFrame(passo);
    }
  };

  const parti = (da: number) => {
    const g = giro();
    if (!g) return;
    const durata = secondi() * 1000;
    anim?.cancel();
    fila.scrollLeft = 0;
    anim = track.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(${-g}px, 0, 0)` }], { duration: durata, iterations: Infinity });
    anim.currentTime = (mod(da) / g) * durata;
    anim.playbackRate = velocita;
    regola();
  };

  const ferma = () => {
    fermo = true;
    clearTimeout(ripresa);
    if (!anim) return;
    const p = posizione();
    anim.cancel();
    anim = null;
    fila.scrollLeft = p;
  };

  const riparti = () => {
    clearTimeout(ripresa);
    ripresa = window.setTimeout(function ripresaTimer() {
      if (trascinando || modaleAperta() || fila.contains(document.activeElement)) return;
      if (performance.now() - ultimoScroll < 250) {
        ripresa = window.setTimeout(ripresaTimer, 300);
        return;
      }
      fermo = false;
      parti(fila.scrollLeft);
    }, RIPRESA);
  };

  parti(giro() / 2);
  window.addEventListener('load', () => !fermo && parti(posizione()), { once: true });
  window.addEventListener('resize', () => !fermo && parti(posizione()), { passive: true });

  new IntersectionObserver(([e]) => {
    visibile = e.isIntersecting;
    regola();
  }).observe(fila);
  document.addEventListener('visibilitychange', regola);
  new MutationObserver(regola).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  document.addEventListener(
    'close',
    (event) => {
      if (!(event.target instanceof HTMLDialogElement) || modaleAperta()) return;
      trascinando = false;
      spostato = false;
      fila.classList.remove('trascinando');
      sopra = puntatoreMouse !== null && fila.contains(document.elementFromPoint(puntatoreMouse.x, puntatoreMouse.y));
      if (fermo && !fila.contains(document.activeElement)) {
        clearTimeout(ripresa);
        fermo = false;
        parti(fila.scrollLeft);
      }
      regola();
    },
    true,
  );

  fila.addEventListener('focusin', ferma);
  fila.addEventListener('focusout', (e) => {
    if (!fila.contains(e.relatedTarget as Node | null)) riparti();
  });

  fila.addEventListener(
    'scroll',
    () => {
      if (!fermo) return;
      ultimoScroll = performance.now();
      const g = giro();
      if (!g) return;
      if (fila.scrollLeft >= g) fila.scrollLeft -= g;
      else if (fila.scrollLeft <= 0) fila.scrollLeft += g;
    },
    { passive: true },
  );

  fila.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    aggiornaPuntatore(e);
    sopra = true;
    regola();
  });
  fila.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    sopra = false;
    regola();
  });

  let xPrec = 0;
  let totale = 0;
  fila.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    sopra = true;
    velocita = 0;
    ferma();
    trascinando = true;
    spostato = false;
    totale = 0;
    xPrec = e.clientX;
  });
  window.addEventListener('pointermove', (e) => {
    if (!trascinando) return;
    const dx = e.clientX - xPrec;
    xPrec = e.clientX;
    totale += dx;
    if (!spostato && Math.abs(totale) > SOGLIA_TRASCINAMENTO) {
      spostato = true;
      fila.classList.add('trascinando');
    }
    if (!spostato) return;
    const g = giro();
    let x = fila.scrollLeft - dx;
    if (g && x >= g) x -= g;
    else if (g && x <= 0) x += g;
    fila.scrollLeft = x;
  });
  window.addEventListener('pointerup', () => {
    if (!trascinando) return;
    trascinando = false;
    fila.classList.remove('trascinando');
    riparti();
  });
  fila.addEventListener(
    'click',
    (e) => {
      if (!spostato) return;
      e.stopPropagation();
      e.preventDefault();
      spostato = false;
    },
    true,
  );

  const tocco = () => {
    velocita = 0;
    ferma();
  };
  fila.addEventListener('touchstart', tocco, { passive: true });
  fila.addEventListener('touchend', riparti, { passive: true });
  fila.addEventListener('touchcancel', riparti, { passive: true });
  fila.addEventListener(
    'wheel',
    () => {
      ferma();
      riparti();
    },
    { passive: true },
  );
});

export {};
