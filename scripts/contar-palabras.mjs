// Lista las páginas del sitemap con sus palabras de contenido en el HTML del servidor.
// Uso: node scripts/contar-palabras.mjs [carpeta-dist] [--json]
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { contarPalabras, MIN_PALABRAS } from './lib/palabras.mjs';

const DIST = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || 'dist');
const locs = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const filas = locs.map((ruta) => {
  const archivo = [join(DIST, ruta, 'index.html'), join(DIST, `${ruta}.html`)].find(existsSync);
  if (!archivo) throw new Error(`sin HTML: ${ruta}`);
  return [ruta, contarPalabras(readFileSync(archivo, 'utf8'))];
}).sort((a, b) => a[1] - b[1]);
if (process.argv.includes('--json')) console.log(JSON.stringify(Object.fromEntries(filas)));
else {
  const cortas = filas.filter(([, n]) => n < MIN_PALABRAS);
  for (const [ruta, n] of filas) console.log(`${String(n).padStart(5)} ${n < MIN_PALABRAS ? '<' : ' '} ${ruta}`);
  console.log(`${cortas.length} de ${filas.length} páginas con menos de ${MIN_PALABRAS} palabras`);
}
