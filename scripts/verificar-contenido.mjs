// Regla editorial (AdSense): ninguna página del sitemap se publica con menos de MIN_PALABRAS de contenido propio
// en el HTML del servidor, todas llevan la meta de la cuenta y solo las suficientes pueden mostrar anuncios.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { contarPalabras, esNoindex, MIN_PALABRAS } from './lib/palabras.mjs';

const DIST = resolve('dist');
const noindex = JSON.parse(readFileSync('src/data/noindex.json', 'utf8')).rutas;
const rutas = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const errores = [];
for (const ruta of rutas) {
  const n = contarPalabras(readFileSync(join(DIST, ruta, 'index.html'), 'utf8'));
  if (n < MIN_PALABRAS) errores.push(`${ruta}: ${n} palabras; el mínimo es ${MIN_PALABRAS}. Agrega contenido útil o pásala a src/data/noindex.json`);
  if (noindex[ruta]) errores.push(`${ruta}: está en noindex.json y en el sitemap`);
}
let total = 0;
(function recorrer(dir) {
  for (const nombre of readdirSync(dir)) {
    const archivo = join(dir, nombre);
    if (statSync(archivo).isDirectory()) { recorrer(archivo); continue; }
    if (!nombre.endsWith('.html')) continue;
    total += 1;
    const html = readFileSync(archivo, 'utf8');
    if ((html.match(/<meta\s+name="google-adsense-account"/gi) || []).length !== 1) errores.push(`${archivo}: debe tener exactamente 1 meta google-adsense-account`);
    if (html.includes('name="milana-anuncios"') && (esNoindex(html) || contarPalabras(html) < MIN_PALABRAS)) errores.push(`${archivo}: no puede habilitar anuncios`);
  }
})(DIST);
if (errores.length) { console.error(`Contenido: ${errores.length} problema(s)\n - ${errores.join('\n - ')}`); process.exit(1); }
console.log(`Contenido: ${rutas.length} páginas del sitemap con ${MIN_PALABRAS}+ palabras; meta de AdSense en ${total} HTML`);
