import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profundizarGuia } from '../scripts/guias-profundidad.mjs';
import { calcularAguinaldoNeto } from '../src/lib/calculos-revisados.mjs';
import { calcularBrutoNeto2026, UMA_DIARIA_2026 } from '../src/lib/calculos-laborales-2026.mjs';

const guia = (slug) => readFileSync(`public/aprende/${slug}/index.html`, 'utf8');
const mx = (n) => n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

test('Aguinaldo proporcional: las cifras del ejemplo salen del mismo motor que la calculadora', () => {
  const html = guia('aguinaldo-bruto-neto');
  const r = calcularAguinaldoNeto({ sueldoMensual: '18000', fechaIngreso: '2026-07-01', dias: '15' });
  assert.equal(r.diasPeriodo, 184);
  for (const cifra of [mx(r.bruto), mx(r.exento), mx(r.gravado)]) assert.ok(html.includes(`$${cifra}`), cifra);
  assert.match(html, /Ejemplo con números: aguinaldo proporcional/);
  assert.match(html, /<details class="guide-example-mas"><summary>Ver supuestos del ejemplo<\/summary>/);
  assert.match(html, /href="\/calculadoras\/aguinaldo">Calcula tu aguinaldo con tus fechas →/);
  // Va justo después del caso de año completo.
  assert.ok(html.indexOf('el bruto estimado es de $9,000') < html.indexOf('Ejemplo con números: aguinaldo proporcional'));
});

test('Recibo de $30,000: las cifras del ejemplo salen del mismo motor que bruto a neto', () => {
  const html = guia('leer-recibo-nomina');
  const r = calcularBrutoNeto2026({ brutoMensual: '30000', ingresoGravableISR: '30000', seguridadSocial: 'imss', sbcDiario: '1000', diasCotizados: '30', periodo: '2026-09', empleadorUnico: true, soloMinimo: false });
  assert.ok(html.includes(`−$${mx(r.retenido)}`));
  assert.ok(html.includes(`−$${mx(r.cuotaObrera)}`));
  assert.ok(html.includes(`$${mx(r.netoDespuesISRSeguridadSocial)}`));
  assert.ok(html.includes(`$${mx(25 * UMA_DIARIA_2026)}`) && html.includes(`$${mx(3 * UMA_DIARIA_2026)}`));
  assert.match(html, /<summary>Ver fórmula de cuota obrera IMSS y regla de salario mínimo<\/summary>/);
  assert.match(html, /artículo 36 de la Ley del Seguro Social/);
  assert.match(html, /href="\/calculadoras\/bruto-a-neto">Calcula tu recibo con tu sueldo →/);
});

test('La profundidad a demanda deja los ejemplos con números a la vista, fuera de los pliegues', () => {
  for (const slug of ['aguinaldo-bruto-neto', 'leer-recibo-nomina']) {
    const html = profundizarGuia(guia(slug), ['punto']);
    const ejemplo = html.indexOf('<section class="guide-example"');
    assert.ok(ejemplo > 0, slug);
    const abiertos = (html.slice(0, ejemplo).match(/<details class="guide-more">/g) || []).length;
    const cerrados = (html.slice(0, ejemplo).match(/<\/div><\/details>/g) || []).length;
    assert.equal(abiertos, cerrados, `${slug}: el ejemplo no debe quedar dentro de un pliegue`);
  }
});
