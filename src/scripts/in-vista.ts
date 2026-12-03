const osservatore = new IntersectionObserver((voci) => {
  for (const voce of voci) voce.target.classList.toggle('in-vista', voce.isIntersecting);
});

const unaVolta = new IntersectionObserver(
  (voci) => {
    for (const voce of voci) {
      if (!voce.isIntersecting) continue;
      voce.target.classList.add('in-vista');
      unaVolta.unobserve(voce.target);
    }
  },
  { threshold: 0.3 },
);

document
  .querySelectorAll<HTMLElement>('[data-in-vista]')
  .forEach((elemento) => (elemento.dataset.inVista === 'una-volta' ? unaVolta : osservatore).observe(elemento));

export {};
