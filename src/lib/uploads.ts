import { readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { leggiEventi, srcImmagine, togliImmagine } from './eventi';
import { ensureDir, nuovoId, paths, scriviAtomico } from './storage';
import { romeIso } from './time';

export const PUBLIC_PREFIX = 'assets/images/eventi/';
const MAX_SIZE = 20 * 1024 * 1024;
const LATO = 1600;
const LATO_MINI = 480;

export const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
};

interface Immagine {
  nome: string;
  path: string;
  mini: string;
}

export function sniffMime(buf: Uint8Array): string | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...buf.subarray(start, end));
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 4) === 'GIF8') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export function safeName(name: string): string | null {
  const base = path.basename(name);
  if (!/^[\w.-]+$/.test(base)) return null;
  const ext = base.split('.').pop()?.toLowerCase() ?? '';
  return ext in MIME ? base : null;
}

export const filePath = (name: string) => path.join(paths.immaginiEventi, name);

export const isMini = (nome: string) => nome.endsWith('.mini.webp');
export const nomeMini = (nome: string) => nome.replace(/\.[^.]+$/, '') + '.mini.webp';

export function originaleDemo(nome: string): string | null {
  const m = /^(demo-\d{4}-\d{2}-\d{2}-[a-f0-9]{6})(?:\.jpg|\.mini\.webp)$/.exec(nome);
  return m ? `${m[1]}.jpg` : null;
}

export async function miniatura(immagine: string): Promise<string> {
  const src = srcImmagine(immagine);
  const cartella = `/${PUBLIC_PREFIX}`;
  if (!src.startsWith(cartella)) return src;
  const nome = src.slice(cartella.length);
  if (originaleDemo(nome)) return cartella + nomeMini(nome);
  return stat(filePath(nomeMini(nome))).then(
    () => cartella + nomeMini(nome),
    () => src,
  );
}

const sharp = async () => (await import('sharp')).default;

async function ottimizza(buf: Uint8Array, mime: string): Promise<Buffer> {
  const s = await sharp();
  const animata = mime === 'image/gif';
  const img = s(buf, { animated: animata });
  if (!animata) img.rotate();
  return img.resize(LATO, LATO, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

export async function creaMini(nome: string): Promise<void> {
  const s = await sharp();
  const buf = await s(filePath(nome)).rotate().resize(LATO_MINI, LATO_MINI, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
  await scriviAtomico(filePath(nomeMini(nome)), buf);
}

export async function elencaImmagini(): Promise<(Immagine & { size: number; data: string })[]> {
  await ensureDir(paths.immaginiEventi);
  const files = (await readdir(paths.immaginiEventi)).filter((f) => safeName(f));
  const mini = new Set(files.filter(isMini));
  const list = await Promise.all(
    files
      .filter((f) => !isMini(f))
      .map(async (nome) => {
        const st = await stat(filePath(nome));
        const m = nomeMini(nome);
        return {
          nome,
          path: PUBLIC_PREFIX + nome,
          mini: PUBLIC_PREFIX + (mini.has(m) ? m : nome),
          size: st.size,
          data: romeIso(st.mtimeMs),
          mtime: st.mtimeMs,
        };
      }),
  );
  const presenti = new Set(list.map((img) => img.nome));
  for (const evento of await leggiEventi()) {
    if (!evento.demo) continue;
    const nome = originaleDemo(path.basename(evento.immagine));
    if (!nome || presenti.has(nome) || srcImmagine(evento.immagine) !== `/${PUBLIC_PREFIX}${nome}`) continue;
    const data = evento.modificato || evento.creato;
    list.push({ nome, path: PUBLIC_PREFIX + nome, mini: PUBLIC_PREFIX + nomeMini(nome), size: 0, data, mtime: Date.parse(data) || 0 });
    presenti.add(nome);
  }
  return list.sort((a, b) => b.mtime - a.mtime).map(({ mtime: _, ...img }) => img);
}

export async function caricaImmagini(files: File[]): Promise<{ immagini: Immagine[]; errori: string[] }> {
  await ensureDir(paths.immaginiEventi);
  const immagini: Immagine[] = [];
  const errori: string[] = [];

  for (const file of files) {
    if (file.size > MAX_SIZE) {
      errori.push(`${file.name}: troppo grande (max 20MB)`);
      continue;
    }
    const buf = new Uint8Array(await file.arrayBuffer());
    const mime = sniffMime(buf);
    if (!mime) {
      errori.push(`${file.name}: tipo non supportato`);
      continue;
    }
    const nome = `${nuovoId('evt')}.webp`;
    try {
      await writeFile(filePath(nome), await ottimizza(buf, mime));
      await creaMini(nome);
      immagini.push({ nome, path: PUBLIC_PREFIX + nome, mini: PUBLIC_PREFIX + nomeMini(nome) });
    } catch {
      await Promise.all([unlink(filePath(nome)), unlink(filePath(nomeMini(nome)))].map((p) => p.catch(() => {})));
      errori.push(`${file.name}: immagine danneggiata o non leggibile`);
    }
  }
  return { immagini, errori };
}

export async function eliminaImmagine(nome: string): Promise<string | null> {
  if (!nome) return 'Nome file non specificato';
  const safe = safeName(nome);
  if (!safe || isMini(safe)) return 'File non trovato';
  try {
    await unlink(filePath(safe));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') return 'Errore durante eliminazione';
  }
  await unlink(filePath(nomeMini(safe))).catch(() => {});
  await togliImmagine(safe);
  return null;
}
