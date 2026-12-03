import { sfondo, type Fuoco, type Sorgenti } from './images';

const banner = {
  'chi-siamo': 'hero-pagine/chi-siamo',
  corsi: 'hero-pagine/corsi',
  contatti: 'hero-pagine/contatti',
  documenti: 'hero-pagine/documenti',
  privacy: 'hero-pagine/contatti',
  'formazione-insegnanti': 'hero-corsi/lezioni-individuali',
  'formazioni-personalizzate': 'hero-pagine/formazioni-personalizzate',
  'collaborazioni-scuole': 'hero-corsi/bambini',
  'classi-integrate': 'hero-pagine/classi-integrate',
  'progetto-noiconvoi': 'hero-corsi/prima-infanzia',
  sostenitori: 'hero-corsi/prima-infanzia',
  'sportello-psicologico': 'hero-pagine/sportello-psicologico',
  'spettacoli-eventi': 'hero-pagine/spettacoli-eventi',
} as const;

export async function heroDa(sorgenti: Sorgenti, fuoco: Fuoco = {}) {
  const hero = await sfondo(sorgenti, fuoco, '/assets/images/hero-mobile.webp');
  return {
    ...hero,
    preload: [
      { href: hero.preload[0].href, media: '(min-width: 1025px)' },
      { href: hero.preload[1].href, media: '(min-width: 769px) and (max-width: 1024px)' },
      { href: hero.preload[2].href, media: '(max-width: 768px)' },
    ],
  };
}

export function heroPagina(pagina: keyof typeof banner, fuoco: Fuoco = { desktop: '100% 50%', tablet: '100% 50%' }) {
  const base = banner[pagina];
  return heroDa({ desktop: `${base}-desktop.webp`, tablet: `${base}-tablet.webp` }, fuoco);
}
