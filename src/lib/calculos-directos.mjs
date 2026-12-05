// Fórmulas que antes vivían dentro de los componentes de App.jsx, movidas sin cambios a funciones puras
// para poder probarlas (mejora 2026-11). Valores verificados el 2026-11-09 (docs/mejora-2026-11/00-auditoria.md).
import { UMA_DIARIA_2026, errorDeCampo } from './calculos-laborales-2026.mjs';

// LISR art. 113-E, tabla mensual RESICO (Cámara de Diputados, última reforma DOF 01-04-2024).
export const RESICO_TASAS_2026 = [
  { li: 0.01, ls: 25000.00, tasa: 1.00 },
  { li: 25000.01, ls: 50000.00, tasa: 1.10 },
  { li: 50000.01, ls: 83333.33, tasa: 1.50 },
  { li: 83333.34, ls: 208333.33, tasa: 2.00 },
  { li: 208333.34, ls: 3500000.00, tasa: 2.50 },
];

function positivo(texto, nombre) {
  const n = Number(String(texto ?? '').replace(/[$,\s]/g, ''));
  if (!Number.isFinite(n) || n <= 0) throw errorDeCampo(`${nombre}: escribe una cantidad mayor que cero.`, nombre);
  return n;
}

export function calcularRESICO({ ingresoMensual }) {
  const ingreso = positivo(ingresoMensual, 'Ingresos del mes');
  const tramo = RESICO_TASAS_2026.find((r) => ingreso <= r.ls) || RESICO_TASAS_2026[RESICO_TASAS_2026.length - 1];
  const isr = ingreso * tramo.tasa / 100;
  return { ingreso, tasa: tramo.tasa, isr, neto: ingreso - isr };
}

// LFT art. 117 y resolución de la Comisión Nacional para la PTU: 10% de la renta gravable de la empresa.
export function calcularPTUTotal({ rentaGravable }) {
  const renta = positivo(rentaGravable, 'Renta gravable de la empresa');
  return { renta, repartoTotal: renta * 0.10 };
}

// LFT art. 76 (reforma DOF 27-12-2022): 12 días el primer año, +2 hasta 20; desde el 6.º, +2 cada 5 años. Art. 80: prima ≥ 25%.
export function diasVacacionesLFT2026(anios) {
  const a = Math.floor(anios);
  if (a < 1) return 0;
  if (a <= 5) return 10 + 2 * a;
  return 22 + 2 * Math.floor((a - 6) / 5);
}

export function calcularVacaciones({ anios, sueldoMensual = '', primaPct = '25' }) {
  // 0 es una respuesta válida: quien lleva menos de un año todavía no gana vacaciones (LFT art. 76).
  const texto = String(anios ?? '').replace(/[$,\s]/g, '');
  const n = Number(texto);
  if (!texto || !Number.isFinite(n) || n < 0) throw errorDeCampo('Años cumplidos: escribe un número. Si llevas menos de un año, escribe 0.', 'Años cumplidos');
  const a = Math.floor(n);
  const dias = diasVacacionesLFT2026(a);
  const prima = Number(primaPct) / 100;
  if (!(prima >= 0.25)) throw errorDeCampo('La prima vacacional es de al menos 25%.', 'Prima vacacional', { min: 25 });
  const sueldo = String(sueldoMensual).trim() ? positivo(sueldoMensual, 'Sueldo mensual') : 0;
  const diario = sueldo / 30;
  const pagoDias = diario * dias;
  const primaVacacional = pagoDias * prima;
  return { anios: a, dias, diario, pagoDias, primaVacacional, total: pagoDias + primaVacacional, prima };
}

// Amortización francesa: pago fijo de capital e intereses. No es un cálculo oficial de Infonavit.
export function calcularCredito({ monto, tasaAnual, plazoAnios }) {
  const m = positivo(monto, 'Monto del crédito');
  // Una tasa vacía no es 0%: sin tasa no hay mensualidad que calcular.
  const textoTasa = String(tasaAnual ?? '').trim();
  if (!textoTasa) throw errorDeCampo('Tasa anual: ingresa la tasa anual de interés (ej. 10.45%).', 'Tasa anual', { min: 0, max: 100 });
  const tasa = Number(textoTasa.replace(',', '.'));
  if (!Number.isFinite(tasa) || tasa < 0 || tasa > 100) throw errorDeCampo('Tasa anual: revisa el porcentaje.', 'Tasa anual', { min: 0, max: 100 });
  const plazo = Math.floor(positivo(plazoAnios, 'Plazo'));
  const i = tasa / 100 / 12;
  const n = plazo * 12;
  const pago = i === 0 ? m / n : m * (i * (1 + i) ** n) / ((1 + i) ** n - 1);
  const tablaMensual = [];
  let saldo = m;
  for (let mes = 1; mes <= n; mes++) {
    const interes = saldo * i;
    let capital = pago - interes;
    let pagoFila = pago;
    if (mes === n) { capital = saldo; pagoFila = capital + interes; }
    saldo = Math.max(saldo - capital, 0);
    tablaMensual.push({ mes, pago: pagoFila, interes, capital, saldo });
  }
  const totalPagado = tablaMensual.reduce((s, f) => s + f.pago, 0);
  const tablaAnual = [];
  for (let anio = 1; anio <= plazo; anio++) {
    const filas = tablaMensual.slice((anio - 1) * 12, anio * 12);
    tablaAnual.push({ anio, interes: filas.reduce((s, f) => s + f.interes, 0), capital: filas.reduce((s, f) => s + f.capital, 0), saldo: filas[filas.length - 1].saldo });
  }
  return { monto: m, tasa, plazo, pagoMensual: pago, totalPagado, totalIntereses: totalPagado - m, tablaAnual };
}

// Ley del Seguro Social, transitorio Cuarto del decreto DOF 16-12-2020 (vigente desde el 1-ene-2021): las semanas para
// cesantía (art. 154) y vejez (art. 162) son 750 en 2021 y suben 25 cada año hasta llegar a 1,000 en 2031.
export const SEMANAS_PENSION_FINAL = 1000;
export function semanasMinimasPension(anio) {
  const a = Math.floor(Number(anio));
  if (!Number.isFinite(a) || a < 2021) throw new Error('Año fuera del calendario de la reforma de 2020.');
  return Math.min(SEMANAS_PENSION_FINAL, 750 + 25 * (a - 2021));
}
export const SEMANAS_MINIMAS_2026 = semanasMinimasPension(2026);

// Lo que exige la ley se mide en el año en que la persona puede pedir la pensión: el de hoy si ya tiene 60 años,
// o el año en que cumpla 60. Comparar contra el requisito de hoy engaña a quien todavía no tiene la edad.
// La proyección supone que sigue cotizando sin pausas (unas 52 semanas al año); es aproximada.
const SEMANAS_POR_ANIO = 52;
export function revisarPension({ edad, semanas, anio = new Date().getFullYear() }) {
  const e = Math.floor(positivo(edad, 'Edad'));
  const s = String(semanas ?? '').trim() === '' ? 0 : Math.floor(Number(semanas));
  if (!Number.isFinite(s) || s < 0) throw errorDeCampo('Semanas cotizadas: revisa el número.', 'Semanas cotizadas');
  const hoy = Math.max(Math.floor(Number(anio)), 2021);
  const anioReclamo = hoy + Math.max(60 - e, 0);
  const minimo = semanasMinimasPension(anioReclamo);
  let anioSemanas = hoy;
  while (s + SEMANAS_POR_ANIO * (anioSemanas - hoy) < semanasMinimasPension(anioSemanas)) anioSemanas++;
  return {
    edad: e,
    semanas: s,
    anio: hoy,
    minimoHoy: semanasMinimasPension(hoy),
    anioReclamo,
    minimo,
    faltan: Math.max(minimo - s, 0),
    cumpleSemanas: s >= minimo,
    // Año aproximado en que tendría las semanas si sigue cotizando, y en que podría pedir la pensión (semanas y 60 años).
    anioSemanas,
    anioPosible: Math.max(anioSemanas, anioReclamo),
    tipo: e >= 65 ? 'vejez' : e >= 60 ? 'cesantia' : null,
    aniosParaSesenta: Math.max(60 - e, 0),
  };
}

// Bruto a neto: estimación del Salario Base de Cotización cuando la persona no lo conoce.
// Factor de integración mínimo de ley para el primer año: (365 + 15 días de aguinaldo + 12 días × 25% de prima) / 365.
export const FACTOR_INTEGRACION_MINIMO = (365 + 15 + 12 * 0.25) / 365;
export function sbcEstimado(sueldoMensual) {
  const sueldo = positivo(sueldoMensual, 'Sueldo');
  return Math.round((sueldo / 30) * FACTOR_INTEGRACION_MINIMO * 100) / 100;
}
export const TOPE_SBC_2026 = 25 * UMA_DIARIA_2026;

// «¿Me pagaron bien?» (aguinaldo): compara lo depositado con la estimación. No es un dictamen:
// la empresa puede usar el método opcional de retención (RLISR art. 174), dar más días o aplicar
// descuentos propios del recibo. Tolerancia: lo mayor entre $50 y 1% del aguinaldo bruto, redondeada
// a centavos; la comparación se hace en centavos enteros para que el límite sea exacto (inclusive).
// Veredictos: 'exacto' (sin diferencia), 'tolerancia' (diferencia distinta de cero dentro del margen),
// 'menos' y 'mas' (fuera del margen).
export function compararDeposito({ neto, bruto, deposito }) {
  const d = Number(String(deposito ?? '').replace(/[$,\s]/g, ''));
  if (!Number.isFinite(d) || d <= 0) return null;
  const margenCentavos = Math.round(Math.max(50, bruto * 0.01) * 100);
  const difCentavos = Math.round(d * 100) - Math.round(neto * 100);
  const abs = Math.abs(difCentavos);
  const veredicto = abs === 0 ? 'exacto' : abs <= margenCentavos ? 'tolerancia' : difCentavos < 0 ? 'menos' : 'mas';
  return {
    deposito: d, diferencia: difCentavos / 100, margen: margenCentavos / 100, veredicto,
    superaBruto: Math.round(d * 100) > Math.round(bruto * 100) + margenCentavos,
  };
}
