import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contarPalabras, esNoindex, MIN_PALABRAS } from '../scripts/lib/palabras.mjs';
import { comprarCetes, conEditorial, editorialHTML, liquidarSaldo, mensualidad } from '../src/lib/editorial.js';
import { EDITORIAL_FINANZAS } from '../src/data/editorial/finanzas.js';
import { EDITORIAL_INVERTIR } from '../src/data/editorial/invertir.js';
import { EDITORIAL_INDICES } from '../src/data/editorial/indices.js';
import { editorialMatch } from '../src/data/editorial/match.js';
import { editorialCarreras, editorialProfesion } from '../src/data/editorial/carreras.js';
import { calcularRESICO, calcularVacaciones, semanasMinimasPension } from '../src/lib/calculos-directos.mjs';

const json = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const catalogo = json('match-catalogo.json'), profesiones = json('profesiones.json'), carreras = json('carreras.json');
const noindex = json('noindex.json').rutas;
const todos = [
  ...Object.entries({ ...EDITORIAL_FINANZAS, ...EDITORIAL_INVERTIR, ...EDITORIAL_INDICES }),
  ...['', ...catalogo.categorias.map((c) => `/${c.slug}`)].map((s) => [`/finanzas/match${s}`, editorialMatch(`/finanzas/match${s}`, catalogo)]),
  ...profesiones.profesiones.map((p) => [`/carreras/profesion/${p.slug}`, editorialProfesion(p, profesiones)]),
  ...['mejor-pagadas', 'mas-demandadas', 'menor-ingreso'].map((id) => [`/carreras/${id}`, editorialCarreras(id, carreras)]),
];

test('cada página editorial trae ejemplo con números, errores comunes y fuentes con fecha', () => {
  assert.equal(todos.length, 6 + 5 + 2 + 10 + 12 + 3);
  for (const [ruta, e] of todos) {
    const html = editorialHTML(e);
    assert.doesNotMatch(html, /NaN|undefined|Infinity|null/, ruta);
    assert.match(html, /\$[\d,]+|\d%/, `${ruta}: sin números`);
    assert.match(html, /<h2>(Errores comunes|Qué pedir)/, `${ruta}: sin errores comunes`);
    assert.ok(e.fuentes.length >= 1, `${ruta}: sin fuentes`);
    for (const f of e.fuentes) { assert.match(f.u, /^https:\/\//, ruta); assert.match(f.f, /20\d\d/, `${ruta}: fuente sin fecha (${f.t})`); }
  }
});

test('las cifras de los ejemplos cuadran con cuentas independientes', () => {
  // CETES 28 días al 6.20%: 10 / (1 + .062 × 28/360) = 9.95201; 1,004 títulos; retención 0.90% anual sobre capital.
  const c = comprarCetes({ monto: 10000, tasa: 6.2, dias: 28, retencion: 0.9 });
  assert.equal(c.titulos, 1004);
  assert.ok(Math.abs(c.interes - 48.18) < 0.01 && Math.abs(c.isr - 6.90) < 0.01);
  assert.ok(Math.abs(mensualidad({ monto: 1200000, tasaAnual: 11, meses: 240 }) - 12386.26) < 0.01);
  assert.equal(liquidarSaldo({ saldo: 1000, tasaAnual: 0, pago: 250 }).meses, 4);
  assert.equal(liquidarSaldo({ saldo: 20000, tasaAnual: 60, pago: 1160 }).meses, Infinity, 'pagar solo intereses no liquida');
});

test('los ejemplos de las guías usan las reglas del sitio', () => {
  const guia = (s) => readFileSync(new URL(`../public/aprende/${s}/index.html`, import.meta.url), 'utf8');
  assert.ok(Math.abs(calcularRESICO({ ingresoMensual: 40000 }).isr - 440) < 0.001);
  assert.match(guia('resico-ingresos-cobrados'), /\$440\.00/);
  assert.equal(semanasMinimasPension(2026), 875);
  assert.equal(semanasMinimasPension(2027), 900);
  assert.match(guia('pension-imss-ley-97'), /2027: 900 semanas/);
  assert.equal(typeof calcularVacaciones, 'function');
});

test('el conteo ignora navegación y scripts, y el contenido entra dentro de <main>', () => {
  assert.equal(contarPalabras('<nav>uno dos</nav><main><nav>tres</nav><p>hola mundo</p><script>x y z</script></main>'), 2);
  const html = conEditorial('<div id="root"><main><h1>A</h1></main></div>', EDITORIAL_FINANZAS['/finanzas']);
  assert.ok(html.endsWith('</section></main></div>') && contarPalabras(html) > MIN_PALABRAS);
  assert.ok(esNoindex('<meta name="robots" content="noindex, follow" />') && !esNoindex('<meta name="robots" content="index, follow" />'));
  assert.doesNotMatch(html.slice(html.indexOf('<section')), /<div/, 'sin <div> internos: los generadores reemplazan #root hasta el primer </div>');
});

test('la compuerta no permite anuncios en portada, índices, páginas legales ni sin permiso del build', () => {
  const gate = readFileSync(new URL('../src/lib/adsenseGate.js', import.meta.url), 'utf8');
  for (const r of ['/contacto', '/privacidad', '/terminos', '/sobre', '/metodo', '/financiamiento', '/widgets', '/404']) assert.ok(gate.includes(`'${r}'`), r);
  assert.match(gate, /ruta === '\/' \|\| ruta === '\/finanzas\/match'\) return false/);
  assert.match(gate, /milana-anuncios/);
  assert.match(gate, /pauseAdRequests/);
  assert.match(gate, new RegExp(`MIN_PALABRAS = ${MIN_PALABRAS}`));
  assert.ok(Object.keys(noindex).length > 0);
});

test('los gráficos automáticos no toman los ejemplos editoriales como datos', () => {
  const js = readFileSync(new URL('../public/orbita-v3-visuals.js', import.meta.url), 'utf8');
  assert.match(js, /filter\(\(n\) => !n\.closest\('\.ml-editorial'\)\)/);
});

test('el ejemplo de CETES usa los días reales de la colocación del 24-12-2026', () => {
  const html = editorialHTML(EDITORIAL_INVERTIR['/finanzas/inversion/cetes']);
  // Cuenta independiente: 28 días al 6.35% y 350 días al 7.03%, con la retención de 2027 (0.68%).
  for (const [tasa, dias] of [[0.0635, 28], [0.0703, 350]]) {
    const precio = 10 / (1 + tasa * dias / 360), titulos = Math.floor(10000 / precio), pagado = titulos * precio;
    const neto = titulos * 10 - pagado - pagado * 0.0068 * dias / 365;
    assert.ok(html.includes(`$${neto.toFixed(2)}`), `${dias} días: ${neto.toFixed(2)}`);
  }
  assert.match(html, /1 año \(350 días\)/);
});
