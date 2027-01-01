// Contenido propio de /invertir y /finanzas/inversion/*. Las tasas salen del corte de CETES del sitio.
import { CETES_REFERENCE } from '../cetes-reference.js';
import { CNBV_FUND_SAMPLE } from '../cnbv-fund-sample.js';
import { compararComision } from '../../lib/investmentProjection.js';
import { comprarCetes, entero, pct, pesos } from '../../lib/editorial.js';
import { F } from './finanzas.js';

const C = 'consultado el 28 de diciembre de 2026';
export const LIF = {
  2026: { t: 'Ley de Ingresos de la Federación 2026, art. 24: retención anual de 0.90% sobre el capital', u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIF_2026.pdf', f: `DOF del 7 de noviembre de 2025, ${C}` },
  2027: { t: 'Ley de Ingresos de la Federación 2027, art. 24: retención anual de 0.68% sobre el capital', u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIF_2027.pdf', f: `DOF del 13 de noviembre de 2026, ${C}` },
};
const fecha = (iso) => { const [a, m, d] = iso.split('-').map(Number); return `${d} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1]} de ${a}`; };
const FCETES = { t: CETES_REFERENCE.sourceLabel, u: CETES_REFERENCE.sourceUrl, f: `tabla del ${fecha(CETES_REFERENCE.sourceDate)}` };
const FBANXICO = { t: CETES_REFERENCE.placementLabel, u: CETES_REFERENCE.placementUrl, f: `colocación del ${fecha(CETES_REFERENCE.products[0].placementDate)}, consultado el 29 de diciembre de 2026` };
const FCNBV = { t: CNBV_FUND_SAMPLE.sourceLabel, u: CNBV_FUND_SAMPLE.sourceUrl, f: `corte del ${fecha(CNBV_FUND_SAMPLE.sourcePeriod)}, revisado el ${fecha(CNBV_FUND_SAMPLE.checkedAt)}` };
const INFLACION = 3.88;
const cete = (d) => CETES_REFERENCE.products.find((p) => p.days === d);
const c28 = cete(28), c364 = cete(364);
const k28 = comprarCetes({ monto: 10000, tasa: c28.grossAnnualRatePct, dias: c28.placementDays, retencion: 0.9 });
const k27 = comprarCetes({ monto: 10000, tasa: c28.grossAnnualRatePct, dias: c28.placementDays, retencion: 0.68 });
const k364 = comprarCetes({ monto: 10000, tasa: c364.grossAnnualRatePct, dias: c364.placementDays, retencion: 0.68 });
const com1 = compararComision({ inicial: '50000', mensual: '0', anos: '10', tasa: '7', comision: '0.5' });
const com2 = compararComision({ inicial: '50000', mensual: '0', anos: '10', tasa: '7', comision: '2' });
const real364 = ((1 + c364.grossAnnualRatePct / 100) / (1 + INFLACION / 100) - 1) * 100;
const deuda = 10000 * 0.6 / 12 * 1.16;
const cuenta = (tipo) => CNBV_FUND_SAMPLE.records.filter((r) => r.fundType === tipo);
const mayor = [...CNBV_FUND_SAMPLE.records].sort((a, b) => b.netAssets - a.netAssets)[0];
const menor = [...CNBV_FUND_SAMPLE.records].sort((a, b) => a.netAssets - b.netAssets)[0];

export const EDITORIAL_INVERTIR = {
  '/invertir': { secciones: [
    { h: 'Qué resuelve esta página', b: ['Explica qué compras en cada instrumento y deja probar números antes de poner dinero. Invertir es aceptar que el resultado puede variar a cambio de una posible ganancia; ahorrar es guardar dinero que necesitas tener completo.'] },
    { h: 'Cómo se calcula un rendimiento', b: [[
      '<strong>Nominal:</strong> lo que crece tu saldo en pesos.',
      '<strong>Después de costos:</strong> lo que queda al restar comisiones y la retención de impuestos.',
      '<strong>Real:</strong> lo que creció tu poder de compra, después de la inflación. Fórmula: (1 + rendimiento) ÷ (1 + inflación) − 1.',
    ]] },
    { h: 'Ejemplo con una tasa publicada', b: [
      `La tabla de cetesdirecto del ${fecha(CETES_REFERENCE.sourceDate)} muestra ${pct(c364.grossAnnualRatePct, 2)} anual bruto para CETES a un año. Con la inflación anual de noviembre de 2026, ${pct(INFLACION, 2)}, el rendimiento real antes de impuestos sería de ${pct(real364, 2)}, no de ${pct(c364.grossAnnualRatePct, 2)}. Es una comparación de hoy: nadie conoce la inflación de los próximos doce meses.`,
      `Las comisiones también pesan. ${pesos(50000)} durante 10 años a un 7% supuesto terminan en ${pesos(com1.conComision)} con un costo de 0.5% anual y en ${pesos(com2.conComision)} con uno de 2%: ${pesos(com1.conComision - com2.conComision)} menos por la diferencia de costos.`,
    ] },
    { h: 'Errores comunes', b: [[
      'Invertir el dinero de la renta o del <a href="/finanzas/fondo-emergencia">fondo de emergencia</a>.',
      'Creer que un rendimiento pasado se va a repetir.',
      'Entrar porque alguien promete ganancias fijas y altas. Comprueba primero que la entidad esté autorizada ante la CNBV o CONDUSEF.',
      'Tener varios productos que contienen lo mismo y pensar que eso es diversificar.',
    ]] },
  ], fuentes: [FCETES, F.inpc, LIF[2027]] },

  '/finanzas/inversion': { secciones: [
    { h: 'Qué resuelve este mapa', b: ['Ordena cuatro comprobaciones previas, para no elegir un producto antes de saber qué dinero está disponible y por cuánto tiempo.'] },
    { h: 'Cómo se revisa cada factor', b: [{ pasos: [
      '<strong>Flujo:</strong> ingreso neto menos gastos y deuda. Si sale negativo, cualquier inversión se va a retirar pronto.',
      '<strong>Respaldo:</strong> ahorro disponible entre gastos esenciales del mes. El resultado son los meses que aguantarías.',
      '<strong>Deuda:</strong> compara la tasa que pagas con el rendimiento que esperas.',
      '<strong>Horizonte:</strong> la fecha en que necesitarás el dinero. Descarta lo que no puedas vender sin pérdida antes de ese día.',
    ] }] },
    { h: 'Ejemplo: pagar la tarjeta o invertir', b: [
      `Tienes ${pesos(10000)} y debes lo mismo en una tarjeta con tasa hipotética de 60% anual. Cada mes que conservas la deuda pagas alrededor de ${pesos(deuda)} de intereses con IVA. Esos ${pesos(10000)} en CETES a 28 días, con la tasa de ${pct(c28.grossAnnualRatePct, 2)} del corte del sitio, dejarían cerca de ${pesos(k28.neto)} después de la retención.`,
      `La diferencia es clara: en este caso liquidar la deuda evita ${pesos(deuda)} al mes, sin riesgo. El resultado puede cambiar con una deuda barata, como algunos créditos de vivienda.`,
    ] },
    { h: 'Errores comunes', b: [[
      'Invertir mientras solo pagas el mínimo de la tarjeta.',
      'Elegir por la tasa sin revisar cuándo puedes retirar.',
      'Confundir tolerancia al riesgo con optimismo. Pregúntate qué harías si tu saldo baja 20% y necesitas el dinero ese mes.',
      'Dejar de lado los costos de comprar, vender y administrar.',
    ]] },
  ], fuentes: [F.fondo, F.tarjeta, FCETES, LIF[2026]] },

  '/finanzas/inversion/comparar': { secciones: [
    { h: 'Qué resuelve este comparador', b: ['Pone cuatro familias de instrumentos frente a las mismas preguntas. Así se ve que no compiten por ser “el mejor”: resuelven necesidades distintas.'] },
    { h: 'La comparación en una tabla', b: [
      { titulo: 'Diferencias generales entre familias', cab: ['Familia', 'Qué compras', 'Cuándo recuperas el dinero', 'De dónde puede venir la pérdida'], filas: [
        ['CETES', 'Deuda del Gobierno de México', 'Al vencimiento del plazo', 'Vender antes del plazo; inflación mayor que la tasa'],
        ['Fondos de deuda', 'Parte de una cartera de bonos', 'Según el horario y plazo del prospecto', 'Subida de tasas, impagos, comisiones'],
        ['Acciones', 'Parte de una empresa', 'Al vender en bolsa', 'Caída del precio; no hay fecha de recuperación'],
        ['ETF', 'Canasta que sigue un índice', 'Al vender en bolsa', 'Caída del índice; tipo de cambio si es extranjero'],
      ] },
    ] },
    { h: 'Ejemplo: por qué una caída tarda en recuperarse', b: [
      `Si inviertes ${pesos(10000)} y el precio cae 20%, quedan ${pesos(8000)}. Para volver a ${pesos(10000)} no basta subir 20%, porque eso da ${pesos(9600)}: hace falta un 25%. Con una caída de 50% habría que duplicar lo que queda. Por eso las acciones y los ETF piden más tiempo que un CETE que vence en una fecha conocida.`,
    ] },
    { h: 'Errores comunes', b: [[
      'Comparar la tasa de un CETE con lo que ganó una acción el año pasado: una es conocida al comprar y la otra ya ocurrió.',
      'Suponer que todos los fondos son conservadores. La clasificación y el prospecto dicen qué pueden comprar.',
      'Olvidar que un ETF en pesos puede invertir en activos en dólares.',
      'Elegir la familia antes de definir el <a href="/finanzas/inversion">horizonte</a>.',
    ]] },
  ], fuentes: [FCETES, FCNBV] },

  '/finanzas/inversion/cetes': { secciones: [
    { h: 'Qué resuelve esta página', b: ['Muestra las tasas por plazo con su fecha y traduce el porcentaje anual a los pesos que recibirías. Un CETE se compra por debajo de $10 y paga $10 al vencer; la diferencia es el interés.'] },
    { h: 'Cómo se calcula', b: [[
      '<strong>Precio</strong> = 10 ÷ (1 + tasa anual × días ÷ 360).',
      '<strong>Interés</strong> = títulos × 10 − lo que pagaste.',
      '<strong>Retención de ISR</strong> = capital × tasa de retención × días ÷ 365. En 2026 la tasa es 0.90% anual y en 2027 baja a 0.68%. Se aplica sobre el capital, no sobre la ganancia.',
    ]] },
    { h: `Ejemplo con ${pesos(10000)}`, b: [
      { titulo: `Tasas de la tabla del ${fecha(CETES_REFERENCE.sourceDate)}`, cab: ['Concepto', `1 mes (${c28.placementDays} días)`, `1 año (${c364.placementDays} días)`], filas: [
        ['Tasa bruta anual', pct(c28.grossAnnualRatePct, 2), pct(c364.grossAnnualRatePct, 2)],
        ['Títulos completos', entero(k27.titulos), entero(k364.titulos)],
        ['Interés bruto', pesos(k27.interes, 2), pesos(k364.interes, 2)],
        ['Retención con la tasa de 2027', pesos(k27.isr, 2), pesos(k364.isr, 2)],
        ['Interés después de retención', pesos(k27.neto, 2), pesos(k364.neto, 2)],
      ] },
      `Con la retención de 2026, el CETE a 28 días dejaría ${pesos(k28.neto, 2)}. El interés de 28 días no es ${pct(c28.grossAnnualRatePct, 2)} de tu dinero: es la parte proporcional a ese plazo. El precio calculado puede diferir por centavos del publicado, por redondeo.`,
      `El plazo real cambia en cada colocación: el CETE a un año colocado el ${fecha(c364.placementDate)} vence a los ${c364.placementDays} días, no a los 364. Por eso el ejemplo usa ${c364.placementDays}.`,
    ] },
    { h: 'Errores comunes', b: [[
      'Multiplicar el monto por la tasa anual en un plazo de un mes.',
      'Suponer que al renovar tendrás la misma tasa: cada subasta fija la suya.',
      'Comprar a un año dinero que puedes necesitar antes. Vender antes del vencimiento depende del precio de ese día.',
      'Olvidar los intereses en tu declaración anual cuando te corresponda presentarla.',
    ]] },
  ], fuentes: [FCETES, FBANXICO, LIF[2026], LIF[2027], { t: 'Ley del Impuesto sobre la Renta, arts. 133 a 135', u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf', f: `última reforma DOF del 13 de noviembre de 2026, ${C}` }] },

  '/finanzas/inversion/fondos': { secciones: [
    { h: 'Qué resuelve esta página', b: [`Enseña a leer el registro que las operadoras entregan a la CNBV. La muestra tiene ${CNBV_FUND_SAMPLE.records.length} fondos: ${cuenta('Deuda').length} de deuda y ${cuenta('Renta Variable').length} de renta variable.`] },
    { h: 'Cómo leer cada columna', b: [[
      '<strong>Tipo:</strong> un fondo de deuda compra bonos; uno de renta variable puede comprar acciones.',
      '<strong>Clasificación:</strong> el plazo o el mercado en que se concentra. “Corto plazo gubernamental” y “especializada en acciones” implican riesgos muy distintos.',
      '<strong>Activo neto:</strong> valor de lo que tiene el fondo menos lo que debe. Mide tamaño, no calidad.',
    ]] },
    { h: 'Ejemplo con la muestra', b: [
      `Al corte, ${mayor.fundCode} reportó ${pesos(mayor.netAssets / 1e6)} millones de activo neto y ${menor.fundCode}, ${pesos(menor.netAssets / 1e6)} millones. El primero es unas ${entero(mayor.netAssets / menor.netAssets)} veces más grande, y eso no dice cuál rindió más ni cuál cobra menos.`,
      `El costo sí se puede estimar. ${pesos(50000)} durante 10 años, con 7% anual supuesto, acaban en ${pesos(com1.conComision)} si el fondo cuesta 0.5% al año y en ${pesos(com2.conComision)} si cuesta 2%.`,
    ] },
    { h: 'Qué pedir antes de contratar', b: [[
      'El documento con información clave para la inversión y el prospecto de tu serie: dos series del mismo fondo pueden cobrar distinto.',
      'El horario y el plazo de recompra, es decir, cuándo recibes el dinero al vender.',
      'La comisión total anual y si hay otra por la distribución.',
    ]] },
    { h: 'Errores comunes', b: [[
      'Elegir el fondo más grande o el que más ganó el último año.',
      'Comparar rendimientos de periodos diferentes.',
      'Creer que un fondo de deuda nunca baja: su precio cambia todos los días.',
      'Tomar esta muestra como lista completa del mercado.',
    ]] },
  ], fuentes: [FCNBV] },
};
