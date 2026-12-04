const riduciMovimento = matchMedia('(prefers-reduced-motion: reduce)');

function giraRullo(elemento: HTMLElement) {
  const finale = elemento.textContent?.trim() ?? '';
  const valore = Number(finale);
  if (!Number.isSafeInteger(valore) || valore < 1) return;

  const rullo = document.createElement('span');
  rullo.className = 'numero-rullo';
  const passi = Math.min(valore, 24);
  for (let passo = 0; passo <= passi; passo++) {
    const numero = document.createElement('span');
    numero.textContent = String(Math.round((valore * passo) / passi));
    rullo.append(numero);
  }

  elemento.replaceChildren(rullo);
  const corsa = rullo.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${passi}em)` }], {
    duration: Math.min(780, 400 + passi * 16),
    easing: 'cubic-bezier(0.18, 0.65, 0.24, 1)',
    fill: 'forwards',
  });

  const ferma = () => {
    corsa.cancel();
    elemento.textContent = finale;
    riduciMovimento.removeEventListener('change', ferma);
  };
  corsa.addEventListener('finish', ferma, { once: true });
  riduciMovimento.addEventListener('change', ferma, { once: true });
}

if (!riduciMovimento.matches && 'IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
  const osservatore = new IntersectionObserver(
    (voci) => {
      for (const voce of voci) {
        if (voce.intersectionRatio < 0.5 || !(voce.target instanceof HTMLElement)) continue;
        osservatore.unobserve(voce.target);
        if (!riduciMovimento.matches) giraRullo(voce.target);
      }
    },
    { threshold: 0.5 },
  );

  document.querySelectorAll('[data-numero-rullo]').forEach((elemento) => osservatore.observe(elemento));
}

export {};
