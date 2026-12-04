document.querySelectorAll<HTMLElement>('.corsi-stile-contenuto, .corsi-wrapper').forEach((contenuto) => {
  const fila = contenuto.querySelector<HTMLElement>('.corsi-stile-elenco, .corsi-indice');
  const comandi = contenuto.querySelector<HTMLElement>('.corsi-stile-comandi');
  const indietro = contenuto.querySelector<HTMLButtonElement>('[data-corsi-direzione="-1"]');
  const avanti = contenuto.querySelector<HTMLButtonElement>('[data-corsi-direzione="1"]');
  if (!fila || !comandi || !indietro || !avanti) return;

  const aggiorna = () => {
    const fine = fila.scrollWidth - fila.clientWidth;
    comandi.hidden = fine <= 1;
    fila.tabIndex = fine <= 1 ? -1 : 0;
    const inizio = parseFloat(getComputedStyle(fila).paddingLeft) || 0;
    indietro.disabled = fila.scrollLeft <= inizio + 1;
    avanti.disabled = fila.scrollLeft >= fine - 1;
  };

  [indietro, avanti].forEach((pulsante) => {
    pulsante.addEventListener('click', () => {
      const corso = fila.firstElementChild;
      if (!corso) return;
      const spazio = parseFloat(getComputedStyle(fila).columnGap) || 0;
      fila.scrollBy({
        left: Number(pulsante.dataset.corsiDirezione) * (corso.getBoundingClientRect().width + spazio),
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
  });

  fila.addEventListener('scroll', aggiorna, { passive: true });
  new ResizeObserver(aggiorna).observe(fila);
  aggiorna();

  if (fila.matches('#corsi-home-elenco, #oltre-percorsi') && 'IntersectionObserver' in window) {
    const suggerimento = new IntersectionObserver(
      (voci, osservatore) => {
        if (!voci.some((voce) => voce.isIntersecting) || !matchMedia('(max-width: 600px) and (prefers-reduced-motion: no-preference)').matches) return;
        avanti.dataset.corsiSuggerimento = '';
        osservatore.disconnect();
      },
      { threshold: 0.6 },
    );
    suggerimento.observe(avanti);
  }
});
