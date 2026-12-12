import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELECTURA_CAT, aplicarRelecturaCat } from '../scripts/match/actualizaciones-verificadas.mjs';
import { estadoEfectivo } from '../src/lib/matchCatalog.js';

const catalogo = JSON.parse(readFileSync('src/data/match-catalogo.json', 'utf8'));
const base = JSON.parse(readFileSync('data/match/orion-v2/credito/base-v1/catalogo_credito.json', 'utf8'));
const producto = (id) => catalogo.productos.find((p) => p.id === id);
const cat = (id) => producto(id).datos.find((d) => d.clave === 'cat');
const fuentes = (d) => d.fuentes.map((f) => ({ ...catalogo.fuentes[f.f], ...f }));
const HOY = '2026-12-11';

test('la relectura guarda URL, fecha de copia, extractos y alcance por ficha', () => {
  assert.equal(RELECTURA_CAT.fechaRegistro, HOY);
  assert.match(RELECTURA_CAT.alcance, /Stori.*conflicto/);
  assert.match(RELECTURA_CAT.alcance, /Nu no se toca/);
  for (const [id, f] of Object.entries(RELECTURA_CAT.fichas)) {
    assert.match(f.url, /^https:\/\//, id);
    assert.match(f.consulta, /^2026-1[12]-\d{2}$/, id);
    assert.ok(f.extracto.length >= 1, id);
  }
});

test('HSBC Zero pasa a 95.6 % con cálculo del 09-10-2026 y el 95.5 % queda en el historial', () => {
  const d = cat('hsbc_zero');
  assert.equal(d.numero, 95.6);
  assert.deepEqual(fuentes(d).map((f) => [f.consulta, f.calculo, f.hasta]), [['2026-12-10', '2026-10-09', '2027-04-09']]);
  assert.equal(estadoEfectivo(d, HOY, 'tarjetas').tipo, 'verificado');
  assert.ok(producto('hsbc_zero').historial.some((h) => /CAT 95\.5 %/.test(h.texto)));
});

test('Klar conserva 187 % con la vigencia nueva del 01-12-2026 al 01-06-2027', () => {
  const d = cat('klar_tarjeta_credito');
  assert.equal(d.numero, 187);
  assert.deepEqual(fuentes(d).map((f) => [f.desde, f.hasta, f.calculo]), [['2026-12-01', '2027-06-01', '2026-12-01']]);
  assert.equal(estadoEfectivo(d, HOY, 'tarjetas').tipo, 'verificado');
});

test('las fichas confirmadas quedan vigentes al 11-12-2026 sin cambiar su valor', () => {
  for (const [id, n] of [['bbva_azul', 89.4], ['santander_likeu_mastercard', 89.1], ['uala_tarjeta_credito_clasica_mx', 172.1], ['banregio_win', 40.3], ['mx-hipoteca-bbva-fija', 13.3]]) {
    assert.equal(cat(id).numero, n, id);
    assert.equal(estadoEfectivo(cat(id), HOY, producto(id).categoria).tipo, 'verificado', id);
  }
  assert.equal(estadoEfectivo(cat('mx-hipoteca-santander-adquisicion'), HOY, 'hipotecas').tipo, 'verificado');
});

test('Stori sigue en conflicto, Nu y Banorte no se tocan', () => {
  assert.equal(cat('stori_green_clasica_mx').estado.tipo, 'conflicto');
  assert.equal(cat('nu_tarjeta_credito').numero, 150.1);
  assert.equal(cat('nu_tarjeta_credito').estado.codigo, 'vigencia_inconsistente');
  assert.ok(fuentes(cat('mx-hipoteca-banorte-fuerte-adquisicion')).every((f) => f.consulta === '2026-10-12'));
});

test('si el corte previo no coincide, la relectura detiene la normalización', () => {
  const original = base.productos.find((p) => p.id === 'hsbc_zero');
  const alterado = structuredClone(original);
  alterado.campos.cat.fecha_calculo = '2026-07-01';
  assert.throws(() => aplicarRelecturaCat(alterado), /corte previo inesperado/);
  const otraFuente = structuredClone(original);
  otraFuente.campos.cat.fuente_url = 'https://ejemplo.invalid/';
  assert.throws(() => aplicarRelecturaCat(otraFuente), /otra fuente/);
});
