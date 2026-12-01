export function isolaSfondo(pannello: HTMLElement, esclusi: HTMLElement[] = []) {
  const stati = new Map<HTMLElement, boolean>();
  return {
    attiva() {
      for (let ramo: HTMLElement | null = pannello; ramo && ramo !== document.body; ramo = ramo.parentElement) {
        for (const el of ramo.parentElement?.children ?? []) {
          if (!(el instanceof HTMLElement) || el === ramo || esclusi.includes(el) || stati.has(el)) continue;
          stati.set(el, el.inert);
          el.inert = true;
        }
      }
    },
    ripristina() {
      stati.forEach((inert, el) => (el.inert = inert));
      stati.clear();
    },
  };
}

export function trattieniFocus(evento: KeyboardEvent, pannello: HTMLElement) {
  if (evento.key !== 'Tab') return;
  const elementi = [...pannello.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')].filter(
    (el) =>
      el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden',
  );
  const primo = elementi[0];
  const ultimo = elementi.at(-1);
  if (!primo || !ultimo) {
    evento.preventDefault();
    return;
  }
  const attivo = document.activeElement;
  if (evento.shiftKey && (attivo === primo || attivo === pannello || !pannello.contains(attivo))) {
    evento.preventDefault();
    ultimo.focus();
  } else if (!evento.shiftKey && (attivo === ultimo || !pannello.contains(attivo))) {
    evento.preventDefault();
    primo.focus();
  }
}
