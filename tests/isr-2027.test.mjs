import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcularISR, ISR_MENSUAL_2027, MESES_ISR, parametrosISR, periodoISRVigente } from '../src/lib/calculos-revisados.mjs';
import { calcularBrutoNeto2026 } from '../src/lib/calculos-laborales-2026.mjs';

const ev = JSON.parse(readFileSync(new URL('../data/fiscal/2027.json', import.meta.url), 'utf8'));
const isr = (ingreso, periodo, soloMinimo = false) => calcularISR({ ingreso, periodo, soloMinimo });
const peso = (n) => n.toFixed(2);

test('la tarifa mensual 2027 es la del Anexo 8 publicado en el DOF', () => {
  assert.deepEqual(ISR_MENSUAL_2027.map((r) => [r.li, r.ls === Infinity ? null : r.ls, r.cf, r.tasa]), ev.tarifaISR.renglones);
});

test('enero de 2027: subsidio de $635.50 hasta $12,699.39 inclusive y nada un centavo arriba', () => {
  // Causado a mano: 420.95 + (12,000 − 7,168.52) × 10.88% = 946.62; 1,011.68 + (12,699.39 − 12,598.03) × 16% = 1,027.90.
  for (const [ingreso, causado, subsidio, retenido] of [['12000', '946.62', '635.50', '311.11'], ['12699.39', '1027.90', '635.50', '392.40'], ['12699.40', '1027.90', '0.00', '1027.90']]) {
    const r = isr(ingreso, '2027-01');
    assert.deepEqual([peso(r.causado), peso(r.subsidio), peso(r.retenido)], [causado, subsidio, retenido], ingreso);
  }
  assert.equal(peso(parametrosISR('2027-01').umaMensual * parametrosISR('2027-01').tasaSubsidio), peso(ev.subsidioEmpleo.maximoEnero));
});

test('enero de 2027: el subsidio no pasa del ISR causado ni se entrega en efectivo', () => {
  const r = isr('5000', '2027-01');
  // 16.22 + (5,000 − 844.60) × 6.4% = 282.17
  assert.equal(peso(r.causado), '282.17');
  assert.equal(r.subsidio, r.causado); assert.equal(r.retenido, 0); assert.equal(r.despuesISR, 5000);
});

test('quien solo gana el salario mínimo no tiene retención', () => {
  assert.equal(isr('10443.60', '2027-01', true).retenido, 0);
});

test('diciembre de 2026 conserva sus reglas: $11,492.66 y 15.02%', () => {
  assert.equal(isr('12000', '2026-12').subsidio, 0);
  assert.equal(peso(isr('11492.66', '2026-12').subsidio), '535.65');
  assert.equal(isr('11492.67', '2026-12').subsidio, 0);
});

test('sin la UMA 2027 de INEGI, febrero en adelante no se calcula; fuera de rango tampoco', () => {
  for (const p of ['2027-02', '2027-12']) assert.throws(() => isr('12000', p), /falta la UMA oficial/, p);
  for (const p of ['2026-01', '2028-01', '2027-13', '2027-1', '']) assert.throws(() => isr('12000', p), /febrero de 2026 a enero de 2027/, p);
  assert.equal(ev.uma2027.estado, 'pendiente');
  assert.deepEqual([MESES_ISR.length, MESES_ISR[0], MESES_ISR.at(-1)], [12, '2026-02', '2027-01']);
});

test('bruto a neto comparte la misma regla de enero de 2027', () => {
  const base = { brutoMensual: '12000', ingresoGravableISR: '12000', sbcDiario: '419.73', diasCotizados: '30', soloMinimo: false };
  const enero = calcularBrutoNeto2026({ ...base, periodo: '2027-01' }), dic = calcularBrutoNeto2026({ ...base, periodo: '2026-12' });
  assert.equal(peso(enero.netoDespuesISRSeguridadSocial - dic.netoDespuesISRSeguridadSocial), '635.50');
  assert.throws(() => calcularBrutoNeto2026({ ...base, periodo: '2027-02' }), /falta la UMA oficial/);
});

test('el mes vigente cambia a medianoche del centro de México y avisa cuando faltan datos', () => {
  assert.deepEqual(periodoISRVigente(new Date('2027-01-01T05:59:00Z')), { periodo: '2026-12', actual: '2026-12', pendiente: false });
  assert.deepEqual(periodoISRVigente(new Date('2027-01-01T06:00:00Z')), { periodo: '2027-01', actual: '2027-01', pendiente: false });
  assert.deepEqual(periodoISRVigente(new Date('2027-02-01T06:00:00Z')), { periodo: '2027-01', actual: '2027-02', pendiente: true });
});
