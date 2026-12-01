import { conferma } from './conferma';
import { toast } from './toast';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const MAX_SIZE = 20 * 1024 * 1024;
export const CHIAVE_ANTEPRIMA = 'db-anteprima';

function ricordaAnteprima(anteprima: string) {
  try {
    sessionStorage.setItem(CHIAVE_ANTEPRIMA, anteprima);
  } catch {
    return;
  }
}

export function dopoModifica(anteprima: string, attesa = 700) {
  ricordaAnteprima(anteprima);
  setTimeout(() => location.reload(), attesa);
}

export const aggiornaAnteprima = () => document.dispatchEvent(new Event('anteprima'));

export function aggiornaContatore(campo: HTMLElement) {
  const max = Number(campo.dataset.counter);
  const contatore = $(`${campo.id}-counter`);
  const len = campo instanceof HTMLInputElement || campo instanceof HTMLTextAreaElement ? campo.value.length : campo.innerText.trim().length;
  contatore.textContent = len > max * 0.8 ? `${len}/${max}` : '';
  contatore.classList.toggle('vicino', len > max * 0.9);
}

export function attivaContatori() {
  document.querySelectorAll<HTMLElement>('[data-counter]').forEach((el) => {
    aggiornaContatore(el);
    el.addEventListener('input', () => aggiornaContatore(el));
  });
}

export function zonaCaricamento(zona: HTMLElement, input: HTMLInputElement, scelti: (files: File[]) => void) {
  zona.addEventListener('click', (e) => {
    if (e.target !== input) input.click();
  });
  zona.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    input.value = '';
    scelti(files);
  });
  zona.addEventListener('dragover', (e) => {
    e.preventDefault();
    zona.classList.add('sopra');
  });
  zona.addEventListener('dragleave', () => zona.classList.remove('sopra'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    zona.classList.remove('sopra');
    scelti([...(e.dataTransfer?.files ?? [])]);
  });
}

export function elencoOrdinabile(lista: HTMLElement | null, selettore: string, salva: (ids: string[]) => Promise<{ error?: { message: string } }>) {
  const righe = () => [...(lista?.querySelectorAll<HTMLElement>(selettore) ?? [])];
  const tasto = (riga: HTMLElement, verso: 'su' | 'giu') => riga.querySelector<HTMLButtonElement>(`[data-azione="${verso}"]`)!;

  return async function sposta(riga: HTMLElement, verso: 'su' | 'giu') {
    const altra = verso === 'su' ? riga.previousElementSibling : riga.nextElementSibling;
    if (!altra) return;
    if (verso === 'su') altra.before(riga);
    else altra.after(riga);
    const tutte = righe();
    tutte.forEach((r, i) => {
      tasto(r, 'su').disabled = i === 0;
      tasto(r, 'giu').disabled = i === tutte.length - 1;
    });
    (tasto(riga, verso).disabled ? tasto(riga, verso === 'su' ? 'giu' : 'su') : tasto(riga, verso)).focus();

    const { error } = await salva(tutte.map((r) => r.dataset.id!));
    if (error) {
      toast(error.message || "Errore nel salvataggio dell'ordine", 'error');
      setTimeout(() => location.reload(), 1200);
      return;
    }
    toast('Ordine aggiornato', 'success');
    aggiornaAnteprima();
  };
}

export function mostraModal(modal: HTMLElement) {
  modal.classList.add('open');
  document.documentElement.classList.add('modal-aperta');
}

export function nascondiModal(modal: HTMLElement) {
  modal.classList.remove('open');
  if (!document.querySelector('.modal.open')) document.documentElement.classList.remove('modal-aperta');
}

export function gestisciElenco<T>(
  nome: string,
  selettore: string,
  apri: (dati?: T) => void,
  chiudi: () => Promise<void>,
  elimina: (riga: HTMLElement) => Promise<void>,
  sposta: (riga: HTMLElement, verso: 'su' | 'giu') => Promise<void>,
) {
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest(`[data-nuovo-${nome}]`)) return apri();
    if (t.closest(`[data-chiudi-${nome}]`)) return void chiudi();
    const azione = t.closest<HTMLElement>('[data-azione]');
    const riga = azione?.closest<HTMLElement>(selettore);
    if (!azione || !riga) return;
    const quale = azione.dataset.azione;
    if (quale === 'elimina') return void elimina(riga);
    if (quale === 'su' || quale === 'giu') return void sposta(riga, quale);
    apri(JSON.parse(riga.dataset.modifica!));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    void chiudi();
  });
}

export function apriModulo(modal: HTMLElement, campo: HTMLElement) {
  mostraModal(modal);
  modal.querySelector('.modal-body')!.scrollTop = 0;
  if (matchMedia('(hover: hover)').matches) campo.focus();
}

export function chiusuraModulo(modal: HTMLElement, tipo: string, modificato: () => boolean, inCorso = () => false) {
  return async (forza = false) => {
    if (!modal.classList.contains('open') || inCorso()) return;
    if (
      !forza &&
      modificato() &&
      !(await conferma({
        titolo: 'Chiudere senza salvare?',
        testo: `Le modifiche a questo ${tipo} andranno perse.`,
        ok: 'Chiudi senza salvare',
        pericolo: true,
      }))
    )
      return;
    nascondiModal(modal);
  };
}

export async function eliminaRiga(
  riga: HTMLElement,
  titolo: string,
  testo: string,
  azione: () => Promise<{ error?: { message: string } }>,
  successo: string,
  pagina: string,
) {
  if (!(await conferma({ titolo, testo, ok: 'Elimina', pericolo: true }))) return;
  const { error } = await azione();
  if (error) return toast(error.message || "Errore durante l'eliminazione", 'error');
  toast(successo, 'success');
  riga.classList.add('in-uscita');
  dopoModifica(pagina);
}

export const valoreCampo = (id: string) => $<HTMLInputElement>(id).value.trim();

export function salvaTestiPagina(form: HTMLFormElement, titolo: string, messaggio: string, azione: () => Promise<{ error?: { message: string } }>) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!valoreCampo(titolo)) {
      $(titolo).focus();
      return toast(messaggio, 'error');
    }
    const salva = $<HTMLButtonElement>('btnSalvaTesti');
    salva.disabled = true;
    salva.textContent = 'Salvataggio…';
    const { error } = await azione();
    salva.disabled = false;
    salva.textContent = 'Salva i testi';
    if (error) return toast(error.message || 'Errore nel salvataggio', 'error');
    toast('Testi salvati', 'success');
    aggiornaAnteprima();
  });
}
