import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularAguinaldo, calcularISR } from '../src/lib/calculos-revisados.mjs';
import { calcularBrutoNeto2026, calcularFiniquito2026 } from '../src/lib/calculos-laborales-2026.mjs';

test('Enero 2027 aplica el subsidio transitorio hasta el límite inclusivo y no extrapola a febrero', () => {
  const mes = (ingreso, periodo='2027-01') => calcularISR({ ingreso, periodo, soloMinimo:false });
  assert.equal(mes('12699.39').subsidio.toFixed(2), '635.50');
  assert.equal(mes('12699.40').subsidio, 0);
  assert.equal(mes('12000','2026-12').subsidio, 0);
  assert.equal(mes('2000').retenido, 0);
  assert.throws(() => mes('12000','2027-02'));
  const neto = calcularBrutoNeto2026({brutoMensual:'12000', ingresoGravableISR:'12000',
    sbcDiario:'420', diasCotizados:'31', periodo:'2027-01', soloMinimo:false});
  assert.equal(neto.retenido, mes('12000').retenido);
  assert.ok(neto.netoDespuesISRIMSS < neto.despuesISR);
});

test('Aguinaldo de 2027 no cuenta días de 2026 ni acepta ingresos de 2028', () => {
  const calc = ingreso => calcularAguinaldo({ salario:'18000', ejercicio:2027, ingreso });
  assert.equal(calc('2026-12-20').bruto, 9000);
  assert.equal(calc('2027-12-31').diasPeriodo, 1);
  assert.throws(() => calc('2028-01-01'));
});

test('El finiquito usa el año de salida tanto para la proporción como para el tope por zona', () => {
  const calc = (fechaSalida, zona='general') => calcularFiniquito2026({
    salarioMensual:'42000', fechaIngreso:'2022-03-10', fechaSalida, causa:'separacion-patron', zona });
  assert.equal(calc('2026-12-31').topePrimaDiario, 630.08);
  assert.equal(calc('2027-01-01').diasAguinaldo, 1);
  assert.equal(calc('2027-01-01').topePrimaDiario, 696.24);
  assert.equal(calc('2027-01-01','frontera').topePrimaDiario, 925.82);
  assert.throws(() => calc('2028-01-01'));
});
