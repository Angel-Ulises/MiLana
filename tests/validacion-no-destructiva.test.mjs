import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcularFiniquito2026, minimoVacacionesLey } from '../src/lib/calculos-laborales-2026.mjs';
import { calcularCredito } from '../src/lib/calculos-directos.mjs';

// Bloque 1 (2026-12): los errores de captura dicen su campo y su rango; nada se convierte en 0 en silencio.
const base = { salarioMensual: '15120', fechaIngreso: '2024-03-07', fechaSalida: '2026-12-05', causa: 'renuncia', zona: 'general' };

test('El mínimo de vacaciones de ley sale de las fechas (caso de Ángel: 16 días en el tercer año)', () => {
  assert.equal(minimoVacacionesLey({ fechaIngreso: '2024-03-07', fechaSalida: '2026-12-05' }), 16);
  assert.equal(minimoVacacionesLey({ fechaIngreso: '2026-02-01', fechaSalida: '2026-12-05' }), 12);
  assert.equal(minimoVacacionesLey({ fechaIngreso: '', fechaSalida: '2026-12-05' }), null);
});

test('Vacaciones por contrato abajo del mínimo: el error dice campo y rango; vacío usa la ley', () => {
  assert.throws(() => calcularFiniquito2026({ ...base, diasVacacionesAnuales: '12' }), (e) => e.campo === 'Días anuales de vacaciones' && e.min === 16 && e.max === 365);
  const ley = calcularFiniquito2026({ ...base, diasVacacionesAnuales: '' });
  const dieciseis = calcularFiniquito2026({ ...base, diasVacacionesAnuales: '16' });
  assert.equal(ley.totalBruto, dieciseis.totalBruto);
  assert.equal(Math.round(ley.totalBruto * 100) / 100, 14588.38);
});

test('Infonavit: una tasa vacía no es 0% y su error señala el campo', () => {
  assert.throws(() => calcularCredito({ monto: '800000', tasaAnual: '', plazoAnios: '20' }), (e) => e.campo === 'Tasa anual' && /10\.45/.test(e.message));
  assert.throws(() => calcularCredito({ monto: '800000', tasaAnual: '10.45', plazoAnios: '' }), (e) => e.campo === 'Plazo');
  assert.ok(calcularCredito({ monto: '800000', tasaAnual: '10.45', plazoAnios: '20' }).pagoMensual > 7900);
});

test('Errores de captura en rojo accesible en todo el sitio, por encima del gris de Órbita', () => {
  const css = readFileSync('src/resultado-claro.css', 'utf8');
  assert.match(css, /html\.ml-orbita-enabled \.cc-error,html\.ml-orbita-enabled \.calc-error,html\.ml-orbita-enabled \.cc-campo-error p\{color:#B91C1C\}/);
  assert.match(css, /\.cc-resultado-atenuado\{opacity:\.65\}/);
});

test('Inicio V5: la regla heredada ya no oculta su hub ni su banda de fuentes', () => {
  const css = readFileSync('public/orbita-v3-prepaint.css', 'utf8');
  for (const id of ['calculadoras', 'fuentes', 'situaciones']) {
    assert.match(css, new RegExp(`html\\[data-orbita-section="inicio"\\] #${id}:not\\(\\[data-home-v5\\] \\*\\)`));
    assert.doesNotMatch(css, new RegExp(`html\\[data-orbita-section="inicio"\\] #${id},`));
  }
  const home = readFileSync('src/home/HomeV5.jsx', 'utf8');
  assert.match(home, /document\.querySelector\('\[data-orbita-search-open\]'\)/);
  assert.doesNotMatch(home, /data-orbita-open-search/);
});
