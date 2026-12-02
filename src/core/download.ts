import { MAX_PATCH, MAX_PARTS } from './patch';
const LIMITE = 'El parche supera el límite de 192 MiB.';
export async function downloadPatch(path: string, base: string, signal?: AbortSignal, progress: (n: number) => void = () => {}, parts?: number, expectedSize?: number) {
  if (!/^(patches\/[a-f0-9]{64}\.(bps|ups)|demo\/sample\.(bps|ups))$/.test(path)) throw new Error('Ruta de parche no permitida.');
  if (parts === undefined) return downloadOne(path, base, signal, progress, false);
  if (!Number.isInteger(parts) || parts < 2 || parts > MAX_PARTS) throw new Error('Número de trozos de parche no permitido.');
  // Trozos uno tras otro; al unirlos se suelta cada trozo.
  const pieces: Uint8Array[] = []; let total = 0;
  for (let i = 1; i <= parts; i++) {
    const piece = await downloadOne(`${path}.${i}`, base, signal, n => progress(Math.floor(((i - 1) * 100 + n) / parts)), true);
    total += piece.length; if (total > MAX_PATCH) throw new Error(LIMITE);
    pieces.push(piece);
  }
  if (expectedSize !== undefined && total !== expectedSize) throw new Error('El parche descargado está incompleto. Reintenta más tarde.');
  const bytes = new Uint8Array(total); let pos = 0;
  for (let i = 0; i < pieces.length; i++) { bytes.set(pieces[i], pos); pos += pieces[i].length; pieces[i] = new Uint8Array(0); }
  return bytes;
}
async function downloadOne(path: string, base: string, signal: AbortSignal | undefined, progress: (n: number) => void, part: boolean) {
  if (part ? !/^patches\/[a-f0-9]{64}\.(bps|ups)\.[1-9]$/.test(path) : !/^(patches\/[a-f0-9]{64}\.(bps|ups)|demo\/sample\.(bps|ups))$/.test(path)) throw new Error('Ruta de parche no permitida.');
  const url = new URL(path, base);
  if (url.origin !== new URL(base).origin) throw new Error('Origen de parche no permitido.');
  const response = await fetch(url, { signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`No se pudo descargar el parche (HTTP ${response.status}). Reintenta más tarde.`);
  const size = Number(response.headers.get('Content-Length'));
  if (size > MAX_PATCH) throw new Error(LIMITE);
  if (!response.body) throw new Error('Descarga vacía.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      total += value.length;
      if (total > MAX_PATCH) throw new Error(LIMITE);
      chunks.push(value); progress(size > 0 ? Math.min(100, Math.floor(total / size * 100)) : 0);
    }
  } catch (error) { await reader.cancel().catch(() => {}); throw error; }
  const bytes = new Uint8Array(total); let pos = 0;
  for (const chunk of chunks) { bytes.set(chunk, pos); pos += chunk.length; }
  return bytes;
}
