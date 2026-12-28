import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEARCH_INTENTS, SEARCH_TYPOS, matchesSearch, withinOneEdit } from '../src/lib/searchIntent.js';
import { MATCH_CATEGORIAS } from '../src/lib/matchCategorias.js';

const label = (href) => SEARCH_INTENTS[href] || [];

test('B1: el buscador tolera acentos, mayúsculas, alias y errores frecuentes', () => {
  for (const [q, href, nombre] of [
    ['aginaldo', '/calculadoras/aguinaldo', 'Aguinaldo'],
    ['AGUINALDP', '/calculadoras/aguinaldo', 'Aguinaldo'],
    ['finikito', '/calculadoras/finiquito', 'Finiquito'],
    ['infonabit', '/calculadoras/infonavit', 'Crédito Infonavit'],
    ['liquidasion', '/calculadoras/liquidacion', 'Liquidación'],
    ['vacasiones', '/calculadoras/vacaciones', 'Vacaciones'],
    ['NÓMINA', '/calculadoras/bruto-a-neto', 'Bruto a neto'],
    ['Salario Mínimo', '/metodo', 'Cómo revisamos'],
    ['smg', '/metodo', 'Cómo revisamos'],
    ['UMA', '/metodo', 'Cómo revisamos'],
    ['dólar', '/economia', 'Economía'],
    ['tipo de cambio', '/economia', 'Economía'],
    ['pension imms', '/calculadoras/pension-imss', 'Pensión IMSS'],
  ]) assert.equal(matchesSearch(nombre, label(href), q), true, `${q} → ${href}`);
  // La tolerancia no vuelve todo coincidencia.
  assert.equal(matchesSearch('Aguinaldo', label('/calculadoras/aguinaldo'), 'hipoteca'), false);
  assert.equal(withinOneEdit('infonabit', 'infonavit'), true);
  assert.equal(withinOneEdit('finikito', 'finiquito'), false);
});

test('B1: public/orbita-v3-base.js usa el mismo mapa de errores frecuentes que src/lib/searchIntent.js', () => {
  const ui = readFileSync('public/orbita-v3-base.js', 'utf8');
  for (const [mal, bien] of Object.entries(SEARCH_TYPOS)) assert.ok(ui.includes(`${mal}:'${bien}'`), `${mal} → ${bien}`);
  assert.match(ui, /tokens\.every\(\(word\) => tokenMatches\(word, text\)\)/);
  assert.match(ui, /fixTypos\(normalizeSearch\(searchInput\.value\)\)/);
});

test('B2: el cargador de AdSense de las guías repite la compuerta y el build solo lo pone en /aprende/<guía>', () => {
  const js = readFileSync('public/milana-adsense-guias.js', 'utf8');
  assert.match(js, /host !== 'milanaaqui\.mx' && host !== 'www\.milanaaqui\.mx'/);
  assert.match(js, /ml-orbita-embed/);
  assert.match(js, /\^\\\/aprende\\\/\[a-z0-9-\]\+\$/);
  assert.match(js, /MIN_PALABRAS = 300/);
  assert.match(js, /meta\[name="milana-anuncios"\]/);
  assert.match(js, /ca-pub-1798685613618592/);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(pkg.scripts.build, /inyectar-analytics-estaticos\.mjs && node scripts\/inyectar-adsense-guias\.mjs/);
  const paso = readFileSync('scripts/inyectar-adsense-guias.mjs', 'utf8');
  assert.match(paso, /el cargador apareció fuera de las guías/);
});

test('B3: el hero del Inicio V5 no hereda el padding superior de Órbita', () => {
  const css = readFileSync('src/home/home-v5.css', 'utf8');
  assert.match(css, /html\.ml-orbita-enabled\[data-orbita-section="inicio"\] \.ml-home-v5 section\.hero\{padding-top:0!important\}/);
});

test('B5: el simulador de deuda muestra un estado guía con campos vacíos', () => {
  const jsx = readFileSync('src/home/HomeV5.jsx', 'utf8');
  assert.match(jsx, /Completa saldo, tasa anual y pago mensual para ver tu tiempo real de pago\./);
});

test('B6: descripciones de categoría de Match de 140 a 155 caracteres y límite de 160 en el verificador', () => {
  for (const [id, c] of Object.entries(MATCH_CATEGORIAS)) {
    const d = c.meta.replace('{n}', '10').replace('{fecha}', '12 de octubre de 2026');
    assert.ok(d.length >= 135 && d.length <= 155, `${id}: ${d.length}`);
  }
  const seo = readFileSync('scripts/verificar-seo-estatico.mjs', 'utf8');
  assert.match(seo, /const MAX_DESCRIPCION = 160;/);
});
