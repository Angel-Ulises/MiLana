import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcularRESICO, calcularPTUTotal, calcularVacaciones, diasVacacionesLFT2026, calcularCredito, revisarPension, semanasMinimasPension, sbcEstimado, FACTOR_INTEGRACION_MINIMO, SEMANAS_MINIMAS_2026 } from '../src/lib/calculos-directos.mjs';
import { calcularBrutoNeto2026 } from '../src/lib/calculos-laborales-2026.mjs';

const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg}: ${a} ≠ ${b}`);

test('RESICO usa la tabla del art. 113-E', () => {
  assert.equal(calcularRESICO({ ingresoMensual: '25000' }).tasa, 1);
  assert.equal(calcularRESICO({ ingresoMensual: '25000.01' }).tasa, 1.1);
  assert.equal(calcularRESICO({ ingresoMensual: '83333.33' }).tasa, 1.5);
  assert.equal(calcularRESICO({ ingresoMensual: '208333.34' }).tasa, 2.5);
  cerca(calcularRESICO({ ingresoMensual: '40000' }).isr, 440, 'ISR 40,000');
});

test('PTU total = 10% de la renta gravable', () => {
  cerca(calcularPTUTotal({ rentaGravable: '5000000' }).repartoTotal, 500000, 'PTU');
});

test('vacaciones: tabla del art. 76 LFT (reforma 2022) y prima mínima de 25%', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 10, 11, 16, 21].map(diasVacacionesLFT2026), [12, 14, 16, 18, 20, 22, 22, 24, 26, 28]);
  const r = calcularVacaciones({ anios: '3', sueldoMensual: '18000' });
  assert.equal(r.dias, 16); cerca(r.pagoDias, 9600, 'pago'); cerca(r.primaVacacional, 2400, 'prima');
  assert.throws(() => calcularVacaciones({ anios: '3', primaPct: '20' }), /25%/);
});

test('crédito: pago fijo y saldo final en cero', () => {
  const r = calcularCredito({ monto: '800000', tasaAnual: '10.45', plazoAnios: '20' });
  assert.ok(r.pagoMensual > 7900 && r.pagoMensual < 8000, String(r.pagoMensual));
  cerca(r.tablaAnual.at(-1).saldo, 0, 'saldo final');
});

test('pensión: 875 semanas en 2026 y tipo de retiro por edad', () => {
  assert.equal(SEMANAS_MINIMAS_2026, 875);
  const r = revisarPension({ edad: '62', semanas: '800', anio: 2026 });
  assert.equal(r.faltan, 75); assert.equal(r.tipo, 'cesantia');
  assert.equal(revisarPension({ edad: '66', semanas: '900', anio: 2026 }).cumpleSemanas, true);
});

test('H-1: las semanas de pensión siguen el calendario de la LSS (transitorio Cuarto, DOF 16-12-2020)', () => {
  const tabla = { 2021: 750, 2022: 775, 2023: 800, 2024: 825, 2025: 850, 2026: 875, 2027: 900, 2028: 925, 2029: 950, 2030: 975, 2031: 1000, 2032: 1000, 2050: 1000 };
  for (const [anio, semanas] of Object.entries(tabla)) assert.equal(semanasMinimasPension(Number(anio)), semanas, anio);
  assert.throws(() => semanasMinimasPension(2020));
});

test('H-1: el 1 de enero de 2027, 880 semanas ya no alcanzan (se piden 900)', () => {
  assert.equal(revisarPension({ edad: '62', semanas: '880', anio: 2026 }).cumpleSemanas, true);
  const enero = revisarPension({ edad: '62', semanas: '880', anio: 2027 });
  assert.equal(enero.cumpleSemanas, false); assert.equal(enero.minimo, 900); assert.equal(enero.faltan, 20);
});

test('H-1: a quien no tiene 60 años se le compara con lo que se pedirá cuando los cumpla', () => {
  const r = revisarPension({ edad: '45', semanas: '900', anio: 2026 });
  assert.equal(r.anioReclamo, 2041); assert.equal(r.minimo, 1000); assert.equal(r.faltan, 100); assert.equal(r.cumpleSemanas, false);
  assert.equal(r.anioPosible, 2041, 'si sigue cotizando junta las semanas antes; se pensiona al cumplir 60');
  const joven = revisarPension({ edad: '30', semanas: '0', anio: 2026 });
  assert.equal(joven.minimo, 1000); assert.equal(joven.anioPosible, 2056);
});

test('H-1: la proyección de quien ya tiene la edad considera que el requisito sube cada año', () => {
  // 800 semanas en 2026 con 62 años: 2027 → 852 < 900; 2028 → 904 < 925; 2029 → 956 ≥ 950.
  const r = revisarPension({ edad: '62', semanas: '800', anio: 2026 });
  assert.equal(r.anioSemanas, 2029); assert.equal(r.anioPosible, 2029);
  // Sin el año explícito usa el reloj: no truena y entrega un año válido.
  assert.ok(revisarPension({ edad: '62', semanas: '800' }).anio >= 2026);
});

test('bruto a neto con SBC estimado coincide con la hoja de verificación', () => {
  cerca(FACTOR_INTEGRACION_MINIMO, 383 / 365, 'factor');
  const sbc = sbcEstimado('20000');
  assert.equal(sbc, 699.54);
  const r = calcularBrutoNeto2026({ brutoMensual: '20000', ingresoGravableISR: '20000', seguridadSocial: 'imss', sbcDiario: String(sbc), diasCotizados: '30', soloMinimo: false, periodo: '2026-11' });
  cerca(r.retenido, 2383.65, 'ISR'); cerca(r.cuotaObrera, 540.14, 'IMSS'); cerca(r.netoDespuesISRSeguridadSocial, 17076.21, 'neto');
  const hoja = readFileSync('docs/mejora-2026-11/hojas/bruto-neto.md', 'utf8');
  assert.match(hoja, /\$17,076\.21/);
  assert.match(hoja, /No es una validación de contador/);
});

test('diagnóstico salario mínimo en bruto a neto: el motor ya aplica LISR 96 y LSS 36 solo con la casilla marcada', () => {
  // Documenta el comportamiento actual, sin cambiarlo: la detección automática por monto quedó descartada.
  const base = { brutoMensual: '9451.20', ingresoGravableISR: '9451.20', seguridadSocial: 'imss', sbcDiario: String(sbcEstimado('9451.20')), diasCotizados: '30', periodo: '2026-11' };
  const sinCasilla = calcularBrutoNeto2026({ ...base, soloMinimo: false });
  const conCasilla = calcularBrutoNeto2026({ ...base, soloMinimo: true });
  cerca(sinCasilla.retenido, 133.66, 'ISR sin casilla'); cerca(sinCasilla.cuotaObrera, 235.54, 'IMSS sin casilla'); cerca(sinCasilla.netoDespuesISRSeguridadSocial, 9082.00, 'neto sin casilla');
  assert.equal(conCasilla.retenido, 0); assert.equal(conCasilla.cuotaObrera, 0); cerca(conCasilla.netoDespuesISRSeguridadSocial, 9451.20, 'neto con casilla');
  const hoja = readFileSync('docs/mejora-2026-11/hojas/bruto-neto.md', 'utf8');
  for (const cifra of ['$9,082.00', '$9,451.20']) assert.ok(hoja.includes(cifra), cifra);
  const jsx = readFileSync('src/calculadorasDirectas.jsx', 'utf8');
  assert.doesNotMatch(jsx, /ganaSalarioMinimoGeneral/, 'sin detección automática por monto hasta tener validación');
});

test('las 10 calculadoras usan el resultado común con WhatsApp, siguiente paso y evento GA4', () => {
  const directas = readFileSync('src/calculadorasDirectas.jsx', 'utf8');
  const aguinaldo = readFileSync('src/calcAguinaldo.jsx', 'utf8');
  const jsx = directas + aguinaldo;
  for (const id of ['finiquito', 'liquidacion', 'aguinaldo', 'isr', 'resico', 'ptu', 'bruto-neto', 'vacaciones', 'infonavit', 'pension']) {
    assert.match(jsx, new RegExp(`calculadora="${id}"`), id);
  }
  // Una sugerencia por resultado. Aguinaldo tiene dos resultados que nunca se ven a la vez (neto 2026 y bruto 2027);
  // lo que aparece en cada ejercicio se comprueba en tests/aguinaldo-ejercicios-browser.test.mjs.
  const sugerencias = (texto) => texto.split('<ResultadoClaro').slice(1).map((x) => (x.match(/siguiente=\{/g) || []).length);
  assert.deepEqual(sugerencias(directas), Array(9).fill(1), 'una sola sugerencia en cada una de las otras nueve');
  assert.deepEqual(sugerencias(aguinaldo), [1, 1], 'una sola sugerencia en cada ejercicio de aguinaldo');
  assert.match(aguinaldo, /\{r && proyeccion && <ResultadoClaro/);
  assert.match(aguinaldo, /\{r && !proyeccion && \(\s*<ResultadoClaro/);
  const comun = readFileSync('src/resultadoClaro.jsx', 'utf8');
  assert.match(comun, /wa\.me\/\?text=/);
  assert.match(comun, /registrarEvento\('compartir_whatsapp'/);
  assert.match(comun, /registrarEvento\('clic_siguiente_paso'/);
  assert.match(comun, /Datos actualizados al/);
});

test('H-6: vacaciones acepta 0 años (menos de un año) sin error y no da días; vacío y negativos explican qué escribir', () => {
  const cero = calcularVacaciones({ anios: '0', sueldoMensual: '18000' });
  assert.equal(cero.dias, 0); assert.equal(cero.total, 0);
  assert.equal(calcularVacaciones({ anios: '0.5' }).dias, 0, 'una fracción menor a un año tampoco da días');
  assert.equal(calcularVacaciones({ anios: '1' }).dias, 12, 'al cumplir el año, 12 días (LFT art. 76)');
  assert.equal(calcularVacaciones({ anios: '1.9' }).dias, 12, 'solo cuentan los años cumplidos');
  for (const malo of ['', '-1', 'abc']) assert.throws(() => calcularVacaciones({ anios: malo }), /escribe un número\. Si llevas menos de un año, escribe 0/, `«${malo}»`);
});
