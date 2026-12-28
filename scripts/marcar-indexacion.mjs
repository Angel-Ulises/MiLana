// Último retoque a cada HTML de dist/ antes de los verificadores:
//  1. meta google-adsense-account en todas las páginas (Google la usa para comprobar el sitio; no carga anuncios);
//  2. robots noindex en las rutas de src/data/noindex.json;
//  3. meta milana-anuncios="si" solo en páginas indexables con contenido suficiente en el HTML del servidor.
//     Las compuertas (src/lib/adsenseGate.js y public/milana-adsense-guias.js) no cargan anuncios sin ella.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { contarPalabras, esNoindex, MIN_PALABRAS } from './lib/palabras.mjs';

const DIST = resolve('dist');
const CUENTA = readFileSync('src/lib/adsenseGate.js', 'utf8').match(/ADSENSE_CLIENT = '(ca-pub-\d+)'/)[1];
const noindex = JSON.parse(readFileSync('src/data/noindex.json', 'utf8')).rutas;
const pendientes = new Set(Object.keys(noindex));

function htmls(dir, salida = []) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) htmls(ruta, salida);
    else if (nombre.endsWith('.html')) salida.push(ruta);
  }
  return salida;
}

const enHead = (html, tag, archivo) => {
  if (!html.includes('</head>')) throw new Error(`HTML sin </head>: ${archivo}`);
  return html.replace('</head>', () => `    ${tag}\n  </head>`);
};

let cuenta = 0, conAnuncios = 0;
for (const archivo of htmls(DIST)) {
  const ruta = `/${relative(DIST, archivo).split(sep).join('/').replace(/(^|\/)index\.html$/, '')}`;
  let html = readFileSync(archivo, 'utf8').replace(/\s*<meta name="milana-anuncios"[^>]*>/g, '');
  if (!/<meta\s+name="google-adsense-account"/i.test(html)) { html = enHead(html, `<meta name="google-adsense-account" content="${CUENTA}" />`, archivo); cuenta += 1; }
  if (noindex[ruta]) {
    const robots = '<meta name="robots" content="noindex, follow" />';
    html = /<meta\s+name=["']robots["'][^>]*>/i.test(html) ? html.replace(/<meta\s+name=["']robots["'][^>]*>/i, robots) : enHead(html, robots, archivo);
    pendientes.delete(ruta);
  }
  if (!esNoindex(html) && contarPalabras(html) >= MIN_PALABRAS) { html = enHead(html, '<meta name="milana-anuncios" content="si" />', archivo); conAnuncios += 1; }
  writeFileSync(archivo, html, 'utf8');
}
if (pendientes.size) throw new Error(`noindex.json nombra páginas que no existen: ${[...pendientes].join(', ')}`);
console.log(`indexación: meta de AdSense agregada en ${cuenta} HTML, ${Object.keys(noindex).length} páginas noindex, ${conAnuncios} con contenido suficiente para anuncios`);
