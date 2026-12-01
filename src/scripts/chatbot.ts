export {};

type Tipo = 'usr' | 'bot';
interface Messaggio {
  type: Tipo;
  content: string;
  time: string;
}

const STORAGE_KEY = 'inballet_chatbot_session';
const CONV_KEY = 'inballet_chatbot_conv';
const WELCOME =
  "Ciao! Sono <b>Étoile</b>, l'assistente di InBallet basata sull'<b>intelligenza artificiale</b>: rispondo in automatico su corsi, sedi, orari e iscrizioni. Cosa vorresti sapere?";
const PAUSA_MIN = 2000;

const box = document.getElementById('cb-box')!;
const toggle = document.getElementById('cb-toggle')!;
const msgs = document.getElementById('cb-msgs')!;
const form = document.getElementById('cb-inp') as HTMLFormElement;
const input = document.getElementById('cb-txt') as HTMLInputElement;
const invia = document.getElementById('cb-send') as HTMLButtonElement;
const suggerimenti = document.getElementById('cb-suggerimenti')!;
const mobile = matchMedia('(max-width: 600px)');

let ultimoInvio = 0;
let inAttesa = false;
let caricata = false;

const leggi = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const scrivi = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {}
};

const ora = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const inFondo = () => msgs.scrollTo({ top: msgs.scrollHeight });
const telefono = () => `<a href="${box.dataset.telHref}" class="cb-link">${box.dataset.tel}</a>`;

let client: Promise<typeof import('astro:actions')> | null = null;
const azioni = () => (client ??= import('astro:actions'));

function appendMsg(type: Tipo, html: string, time = ora()) {
  const d = document.createElement('div');
  d.className = `cb-m ${type}`;
  d.innerHTML = `<span class="cb-txt">${html}</span><span class="cb-time">${time}</span>`;
  msgs.appendChild(d);
  inFondo();
  return d;
}

function aggiornaSuggerimenti() {
  suggerimenti.hidden = msgs.querySelectorAll('.cb-m.usr').length > 0;
}

function loadSession() {
  try {
    const saved: Messaggio[] = JSON.parse(leggi(STORAGE_KEY) ?? '[]');
    saved.forEach((m) => appendMsg(m.type, m.content, m.time));
  } catch (e) {
    console.error('Errore caricamento sessione chatbot:', e);
  }
}

function saveMessage(type: Tipo, content: string) {
  try {
    const messages: Messaggio[] = JSON.parse(leggi(STORAGE_KEY) ?? '[]');
    messages.push({ type, content, time: ora() });
    scrivi(STORAGE_KEY, JSON.stringify(messages.slice(-100)));
  } catch (e) {
    console.error('Errore salvataggio messaggio:', e);
  }
}

function addBot(html: string) {
  saveMessage('bot', html);
  return appendMsg('bot', html);
}

function addUser(text: string) {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  appendMsg('usr', escaped);
  saveMessage('usr', escaped);
}

function addAttesa() {
  const d = document.createElement('div');
  d.className = 'cb-m bot load';
  d.setAttribute('aria-label', 'Étoile sta scrivendo');
  d.innerHTML = '<span></span><span></span><span></span>';
  msgs.appendChild(d);
  inFondo();
  return d;
}

function adattaAllaTastiera() {
  const vv = window.visualViewport;
  if (!vv || !mobile.matches || box.hidden) {
    box.style.height = '';
    box.style.top = '';
    return;
  }
  box.style.height = `${vv.height}px`;
  box.style.top = `${vv.offsetTop}px`;
  inFondo();
}
window.visualViewport?.addEventListener('resize', adattaAllaTastiera);
window.visualViewport?.addEventListener('scroll', adattaAllaTastiera);

const sfondoChat = new Map<HTMLElement, boolean>();

function aggiornaModalitaChat() {
  if (!box.hidden && mobile.matches) {
    box.setAttribute('aria-modal', 'true');
    for (const el of document.body.children) {
      if (!(el instanceof HTMLElement) || el === box || el.contains(box) || sfondoChat.has(el)) continue;
      sfondoChat.set(el, el.inert);
      el.inert = true;
    }
  } else {
    box.removeAttribute('aria-modal');
    sfondoChat.forEach((inert, el) => (el.inert = inert));
    sfondoChat.clear();
  }
}

mobile.addEventListener('change', aggiornaModalitaChat);

function apri() {
  box.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('cb-aperto');
  if (!caricata) {
    caricata = true;
    loadSession();
    if (!msgs.children.length) addBot(WELCOME);
    void azioni()
      .then(({ actions }) => actions.chatbot.prepara())
      .catch(() => {});
  }
  aggiornaSuggerimenti();
  inFondo();
  adattaAllaTastiera();
  if (!mobile.matches) input.focus();
  else box.focus();
  aggiornaModalitaChat();
}

function chiudi() {
  box.hidden = true;
  aggiornaModalitaChat();
  toggle.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('cb-aperto');
  adattaAllaTastiera();
  toggle.focus();
}

function nuovaConversazione() {
  scrivi(STORAGE_KEY, null);
  scrivi(CONV_KEY, null);
  msgs.replaceChildren();
  addBot(WELCOME);
  aggiornaSuggerimenti();
  if (!mobile.matches) input.focus();
}

async function send(testo = input.value.trim()) {
  if (!testo || inAttesa) return;
  if (Date.now() - ultimoInvio < PAUSA_MIN) return;
  ultimoInvio = Date.now();

  addUser(testo);
  input.value = '';
  aggiornaSuggerimenti();

  inAttesa = true;
  invia.disabled = true;
  const attesa = addAttesa();
  try {
    const { actions } = await azioni();
    const { data, error } = await actions.chatbot.invia({ message: testo, conversazione: leggi(CONV_KEY) ?? undefined });
    attesa.remove();
    if (data) {
      scrivi(CONV_KEY, data.conversazione);
      addBot(data.response);
    } else {
      addBot(`Non riesco a rispondere in questo momento. Riprova tra poco o chiamaci al ${telefono()}.`);
      if (error) console.error('Chatbot:', error.message);
    }
  } catch {
    attesa.remove();
    addBot(`Problema di connessione. Controlla la rete e riprova, oppure chiamaci al ${telefono()}.`);
  } finally {
    inAttesa = false;
    invia.disabled = false;
  }
}

toggle.addEventListener('click', apri);
document.getElementById('cb-close')!.addEventListener('click', chiudi);
document.getElementById('cb-reset')!.addEventListener('click', nuovaConversazione);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  void send();
});
suggerimenti.addEventListener('click', (e) => {
  const chip = (e.target as Element).closest<HTMLButtonElement>('.cb-chip');
  if (chip) void send(chip.textContent!.trim());
});
document.addEventListener('keydown', (e) => {
  if (box.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    chiudi();
  }
  if (e.key !== 'Tab' || !mobile.matches) return;
  const elementi = [...box.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled)')].filter(
    (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden',
  );
  const primo = elementi[0];
  const ultimo = elementi.at(-1);
  if (e.shiftKey && (document.activeElement === primo || document.activeElement === box) && ultimo) {
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo && primo) {
    e.preventDefault();
    primo.focus();
  }
});
