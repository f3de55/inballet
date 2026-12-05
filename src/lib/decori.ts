import { categorieCorsi } from '../data/scuola';

export type Decoro = 'incontro' | 'ritmo' | 'respiro' | 'crescita';

export const decoriPercorsi: Partial<Record<string, Decoro>> = {
  urban: 'ritmo',
  benessere: 'respiro',
  eta: 'crescita',
};

export function decoroCorso(slug: string): Decoro | undefined {
  if (slug === 'contact-improvisation') return 'incontro';
  if (slug === 'movimento-creativo' || slug === 'contemporanea-adulti') return 'respiro';
  const categoria = categorieCorsi.find((c) => c.corsi.some((corso) => corso.url === `/${slug}`));
  return decoriPercorsi[categoria?.id ?? ''];
}
