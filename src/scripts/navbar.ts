const DESKTOP = window.matchMedia('(min-width: 1201px)');
const HOVER = window.matchMedia('(hover: hover) and (pointer: fine)');
const CHIUSURA_MS = 150;

interface Tendina {
  item: HTMLElement;
  trigger: HTMLElement;
  pannello: HTMLElement;
  timer?: number;
}

const tendine: Tendina[] = [...document.querySelectorAll<HTMLElement>('.nav-item[data-menu]')].flatMap((item) => {
  const trigger = item.querySelector<HTMLElement>('.nav-link');
  const pannello = document.getElementById(`mega-menu-${item.dataset.menu}`);
  return trigger && pannello ? [{ item, trigger, pannello }] : [];
});

function puntaFreccia(t: Tendina) {
  const p = t.pannello.getBoundingClientRect();
  const v = t.trigger.getBoundingClientRect();
  if (!p.width || !v.width) return;
  const x = Math.min(Math.max(v.left + v.width / 2 - p.left, 24), p.width - 24);
  t.pannello.style.setProperty('--freccia-x', `${x}px`);
}

function imposta(t: Tendina, aperta: boolean) {
  if (aperta) puntaFreccia(t);
  clearTimeout(t.timer);
  t.pannello.classList.toggle('active', aperta);
  t.pannello.inert = !aperta;
  t.trigger.setAttribute('aria-expanded', String(aperta));
}

function apri(t: Tendina) {
  tendine.forEach((altra) => altra !== t && imposta(altra, false));
  imposta(t, true);
}

const chiudiTutte = () => tendine.forEach((t) => imposta(t, false));
const aperta = (t: Tendina) => t.pannello.classList.contains('active');

for (const t of tendine) {
  imposta(t, false);
  const conPagina = t.trigger instanceof HTMLAnchorElement;

  t.item.addEventListener('pointerenter', () => HOVER.matches && apri(t));
  t.item.addEventListener('pointerleave', () => {
    if (!HOVER.matches) return;
    t.timer = window.setTimeout(() => {
      if (!t.pannello.contains(document.activeElement)) imposta(t, false);
    }, CHIUSURA_MS);
  });

  t.trigger.addEventListener('click', (e) => {
    if (conPagina) return;
    e.preventDefault();
    if (HOVER.matches) return apri(t);
    aperta(t) ? imposta(t, false) : apri(t);
  });

  t.trigger.addEventListener('focus', () => {
    if (DESKTOP.matches && t.trigger.matches(':focus-visible')) apri(t);
  });

  t.trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      apri(t);
      t.pannello.querySelector<HTMLElement>('a')?.focus();
    }
  });

  t.item.addEventListener('focusout', (e) => {
    if (!t.item.contains(e.relatedTarget as Node | null)) imposta(t, false);
  });
}

document.addEventListener('click', (e) => {
  if (!(e.target as Element).closest('.nav-item')) chiudiTutte();
});

const aggiornaFrecce = () => tendine.forEach(puntaFreccia);
const osservatore = new ResizeObserver(aggiornaFrecce);
const nav = document.querySelector('.nav-menu');
if (nav) osservatore.observe(nav);
tendine.forEach((t) => osservatore.observe(t.trigger));
window.addEventListener('resize', aggiornaFrecce);
document.fonts?.ready.then(aggiornaFrecce);

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const t = tendine.find(aperta);
  if (t) {
    t.trigger.focus();
    imposta(t, false);
  }
});

const root = document.documentElement;
const menuBtn = document.getElementById('mobileMenuBtn')!;
const menu = document.getElementById('mobileMenu')!;
const overlay = document.getElementById('mobileOverlay')!;
const chiudiBtn = document.getElementById('mobileMenuClose')!;
const sezioni = [...document.querySelectorAll<HTMLElement>('.mobile-nav-toggle')].map((toggle) => ({
  toggle,
  submenu: document.getElementById(toggle.dataset.target!)!,
}));

function impostaSezione(s: (typeof sezioni)[number], aperta: boolean) {
  s.submenu.classList.toggle('active', aperta);
  s.submenu.inert = !aperta;
  s.toggle.classList.toggle('active', aperta);
  s.toggle.setAttribute('aria-expanded', String(aperta));
}

const sfondoMenu = new Map<HTMLElement, boolean>();

function impostaMenu(aperto: boolean) {
  if (aperto === menu.classList.contains('active')) return;
  menu.classList.toggle('active', aperto);
  overlay.classList.toggle('active', aperto);
  menuBtn.setAttribute('aria-expanded', String(aperto));
  root.classList.toggle('menu-aperto', aperto);
  if (aperto) {
    menu.inert = false;
    menu.removeAttribute('aria-hidden');
    chiudiBtn.focus({ preventScroll: true });
    const header = menu.parentElement!;
    for (const el of [...document.body.children, ...header.children]) {
      if (!(el instanceof HTMLElement) || el === header || el === menu || el === overlay || el.contains(menu)) continue;
      sfondoMenu.set(el, el.inert);
      el.inert = true;
    }
  } else {
    sfondoMenu.forEach((inert, el) => (el.inert = inert));
    sfondoMenu.clear();
    menuBtn.focus({ preventScroll: true });
    menu.inert = true;
    menu.setAttribute('aria-hidden', 'true');
  }
}

menu.inert = true;
sezioni.forEach((s) => impostaSezione(s, false));

menuBtn.addEventListener('click', () => impostaMenu(!menu.classList.contains('active')));
chiudiBtn.addEventListener('click', () => impostaMenu(false));
menu.querySelector('[data-tema-interruttore]')?.addEventListener('click', () => impostaMenu(false));
overlay.addEventListener('click', () => impostaMenu(false));

for (const s of sezioni) {
  s.toggle.addEventListener('click', () => {
    const apri = !s.submenu.classList.contains('active');
    sezioni.forEach((altra) => impostaSezione(altra, altra === s && apri));
  });
}

menu.addEventListener('click', (e) => {
  if ((e.target as Element).closest('a')) impostaMenu(false);
});

document.addEventListener('keydown', (e) => {
  if (!menu.classList.contains('active')) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    impostaMenu(false);
  }
  if (e.key !== 'Tab') return;
  const elementi = [...menu.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])')].filter(
    (el) => !el.closest('[inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden',
  );
  const primo = elementi[0];
  const ultimo = elementi.at(-1);
  if (e.shiftKey && document.activeElement === primo && ultimo) {
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo && primo) {
    e.preventDefault();
    primo.focus();
  }
});

DESKTOP.addEventListener('change', (e) => {
  if (e.matches && menu.classList.contains('active')) impostaMenu(false);
  if (!e.matches) chiudiTutte();
});

const header = document.querySelector<HTMLElement>('.main-header');
const sentinella = () => {
  const scrollata = window.scrollY > 50;
  header?.classList.toggle('is-scrolled', scrollata);
  document.documentElement.classList.toggle('is-scrolled', scrollata);
};
window.addEventListener('scroll', sentinella, { passive: true });
sentinella();

document.querySelector('.skip-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  const main = document.getElementById('main-content');
  if (!main) return;
  main.setAttribute('tabindex', '-1');
  main.focus();
  main.scrollIntoView({ block: 'start' });
});

document.querySelectorAll<HTMLAnchorElement>('.nav-container a[href*="#"], .mobile-menu a[href*="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname.replace(/(.)\/$/, '$1') !== location.pathname.replace(/(.)\/$/, '$1')) return;
    const target = url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
    if (!target) return;
    e.preventDefault();
    chiudiTutte();
    if (menu.classList.contains('active')) impostaMenu(false);
    if (!target.matches('a[href], button, input, select, textarea, [tabindex]')) target.setAttribute('tabindex', '-1');
    history.pushState(null, '', url.hash);
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  });
});
