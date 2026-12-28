// Bloque 2 (B2): las guías de /aprende/<guía> son HTML estáticos que no cargan src/main.jsx,
// así que la compuerta de AdSense no corre ahí. Este paso agrega su cargador solo a esas guías.
// Quedan fuera el índice /aprende, el 404, los widgets, las páginas institucionales y todo lo demás.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const DIST = resolve('dist');
const PUBLICO = resolve('public', 'aprende');
const SCRIPT = '<script defer src="/milana-adsense-guias.js" data-milana-adsense-guias></script>';

// Las guías salen de public/aprende/<guía>/index.html (lo que copia Vite); el índice no es una guía.
const guias = readdirSync(PUBLICO).filter((nombre) => statSync(join(PUBLICO, nombre)).isDirectory() && existsSync(join(PUBLICO, nombre, 'index.html'))).sort();
if (guias.length === 0) throw new Error('adsense guías: no encontré guías en public/aprende');

for (const guia of guias) {
  const ruta = join(DIST, 'aprende', guia, 'index.html');
  if (!existsSync(ruta)) throw new Error(`adsense guías: falta ${ruta}`);
  let html = readFileSync(ruta, 'utf8');
  if (html.includes('data-milana-adsense-guias')) continue;
  if (!html.includes('</body>')) throw new Error(`adsense guías: HTML sin </body>: ${ruta}`);
  html = html.replace('</body>', `${SCRIPT}</body>`);
  writeFileSync(ruta, html, 'utf8');
}

// Ningún otro HTML del sitio puede llevar este cargador.
const permitidos = new Set(guias.map((g) => join(DIST, 'aprende', g, 'index.html')));
const intrusos = [];
(function recorrer(dir) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) recorrer(ruta);
    else if (nombre.endsWith('.html') && !permitidos.has(ruta) && readFileSync(ruta, 'utf8').includes('milana-adsense-guias')) intrusos.push(ruta);
  }
})(DIST);
if (intrusos.length) throw new Error(`adsense guías: el cargador apareció fuera de las guías: ${intrusos.join(', ')}`);
console.log(`adsense guías: cargador en ${guias.length} guías de /aprende (${guias.join(', ')})`);
