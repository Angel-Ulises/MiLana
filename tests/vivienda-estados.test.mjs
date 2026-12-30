import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const estados = JSON.parse(readFileSync('src/data/estados.json','utf8'));
const vivienda = JSON.parse(readFileSync('src/data/viviendaEstados.json','utf8'));
const pagina = readFileSync('src/stateHousing.jsx','utf8');
const main = readFileSync('src/main.jsx','utf8');
const generador = readFileSync('scripts/enlazar-vivienda-estados.mjs','utf8');
const pkg = JSON.parse(readFileSync('package.json','utf8'));

test('vivienda SHF cubre exactamente las mismas 32 entidades', () => {
  assert.equal(vivienda.actualizado, '2026-T3');
  assert.equal(vivienda.publicado, '2026-11-10');
  assert.equal(vivienda.estados.length, 32);
  assert.deepEqual(new Set(vivienda.estados.map((e) => e.slug)), new Set(estados.estados.map((e) => e.slug)));
  assert.match(vivienda.fuente, /Sociedad Hipotecaria Federal|SHF/i);
  assert.match(vivienda.url, /^https:\/\/www\.gob\.mx\/shf/);
  assert.match(vivienda.anexo, /^https:\/\/www\.gob\.mx\/cms\/uploads\/attachment/);
  assert.match(vivienda.datosAbiertos, /\.xlsx$/i);
});

test('fila nacional coincide con el anexo SHF 2026-T3', () => {
  assert.deepEqual(vivienda.nacional, {
    apreciacion: 7.0,
    promedio: 1977228,
    p25: 848562,
    mediana: 1302588,
    p75: 2235000,
  });
});

test('muestras estatales coinciden con la tabla oficial SHF', () => {
  const nl = vivienda.estados.find((e) => e.slug === 'nuevo-leon');
  const jal = vivienda.estados.find((e) => e.slug === 'jalisco');
  const cdmx = vivienda.estados.find((e) => e.slug === 'ciudad-de-mexico');
  const tamps = vivienda.estados.find((e) => e.slug === 'tamaulipas');
  assert.deepEqual({ apreciacion:nl.apreciacion, promedio:nl.promedio, mediana:nl.mediana, p25:nl.p25, p75:nl.p75 }, { apreciacion:6.8, promedio:2119481, mediana:1251298, p25:817628, p75:2363250 });
  assert.deepEqual({ apreciacion:jal.apreciacion, promedio:jal.promedio, mediana:jal.mediana }, { apreciacion:8.4, promedio:2064988, mediana:1151048 });
  assert.equal(cdmx.mediana, 3372996);
  assert.equal(cdmx.apreciacion, 3.7);
  assert.equal(tamps.apreciacion, 14.7);
});

test('distribuciones estatales son coherentes y no mezclan unidades', () => {
  for (const e of vivienda.estados) {
    assert.ok(e.promedio > 0, `${e.slug}.promedio`);
    assert.ok(e.p25 > 0 && e.p25 <= e.mediana, `${e.slug}.p25`);
    assert.ok(e.mediana <= e.p75, `${e.slug}.mediana`);
    assert.ok(e.apreciacion >= -100 && e.apreciacion <= 100, `${e.slug}.apreciacion`);
  }
  assert.match(vivienda.nota, /crédito hipotecario/i);
  assert.match(vivienda.nota, /no representan toda la oferta/i);
  assert.match(vivienda.nota, /rentas/i);
});

test('la UI separa precio, apreciación, renta, valuación y capacidad de pago', () => {
  assert.match(pagina, /no confundir “cuánto cuesta” con “cuánto subió”/i);
  assert.match(pagina, /No es una valuación individual/i);
  assert.match(pagina, /precio de anuncio ni referencia de renta/i);
  assert.match(pagina, /Tu presupuesto depende de ingreso, ahorro, deuda, tasa, plazo/i);
  assert.doesNotMatch(pagina, /mediana\s*\/\s*ingreso|ingreso\s*\/\s*mediana/i);
});

test('vivienda estatal se monta en React y también queda en HTML estático', () => {
  assert.match(main, /StateHousing/);
  assert.match(main, /state-housing\.css/);
  assert.match(generador, /data-static-vivienda="shf-\$\{vivienda\.actualizado/);
  assert.match(generador, /estados\/\$\{e\.slug\}/);
  assert.match(generador, /finanzas\/vivienda/);
  assert.match(pkg.scripts.build, /enlazar-vivienda-estados\.mjs/);
  assert.ok(pkg.scripts.build.indexOf('generar-estados.mjs') < pkg.scripts.build.indexOf('enlazar-vivienda-estados.mjs'));
});

test('los textos de vivienda toman el periodo de los datos y no quedan cortes viejos escritos a mano', () => {
  assert.equal(vivienda.periodoValores, 'enero-septiembre de 2026');
  assert.equal(vivienda.trimestreCorto, '2026-III');
  const comparador = readFileSync('src/stateComparePage.jsx','utf8');
  for (const texto of [pagina, generador, comparador]) assert.doesNotMatch(texto, /2026-II\b|enero-junio|segundo trimestre de 2026|10 de agosto/);
});
