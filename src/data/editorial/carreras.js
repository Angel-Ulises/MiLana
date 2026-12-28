// Contenido propio de los perfiles y listados de /carreras. Todo sale de los datos ENOE ya publicados en el sitio
// y del motor de sueldo neto: cada perfil recibe sus propias cifras.
import { calcularBrutoNeto2026 } from '../../lib/calculos-laborales-2026.mjs';
import { entero, pct, pesos } from '../../lib/editorial.js';

const OLA = (u) => ({ t: 'Observatorio Laboral (STPS), con cifras de la ENOE de INEGI', u, f: 'segundo trimestre de 2026' });
const ISR = { t: 'Tarifa mensual de ISR 2026, Anexo 8 de la Resolución Miscelánea Fiscal', u: 'https://www.dof.gob.mx/', f: 'DOF del 28 de diciembre de 2025' };
const GENERAL = OLA('https://www.observatoriolaboral.gob.mx/');

export function netoEstimado(bruto) {
  const r = calcularBrutoNeto2026({ brutoMensual: String(bruto), ingresoGravableISR: String(bruto), seguridadSocial: 'imss', sbcDiario: ((bruto / 30) * 1.0493).toFixed(2), diasCotizados: '30', periodo: '2026-09', empleadorUnico: true, soloMinimo: false });
  return { isr: r.retenido, imss: r.cuotaSeguridadSocial, neto: r.netoDespuesISRSeguridadSocial };
}

export function editorialProfesion(p, datos) {
  const orden = [...datos.profesiones].sort((a, b) => b.ingreso - a.ingreso);
  const lugar = orden.findIndex((x) => x.slug === p.slug) + 1;
  const n = netoEstimado(p.ingreso);
  const dif = p.ingreso - datos.promedioNacional;
  const cerca = orden.filter((x) => x.slug !== p.slug).sort((a, b) => Math.abs(a.ingreso - p.ingreso) - Math.abs(b.ingreso - p.ingreso))[0];
  const grande = [...datos.profesiones].sort((a, b) => b.ocupados - a.ocupados);
  const tam = grande.findIndex((x) => x.slug === p.slug) + 1;
  const mujeres = Math.round(p.ocupados * p.mujeres / 100), hombres = p.ocupados - mujeres;
  const extra = [
    p.afinidad && `El ${p.afinidad}% trabaja en algo afín a lo que estudió: en esta carrera el título y el empleo casi siempre coinciden.`,
    p.subordinados && `El ${p.subordinados}% tiene un trabajo subordinado y remunerado, así que la mayoría recibe sueldo y no honorarios.`,
    p.cuentaPropia && `El ${p.cuentaPropia}% trabaja por cuenta propia. En ese caso el ingreso varía por mes y los impuestos no se retienen como en una nómina.`,
  ].filter(Boolean);
  return { secciones: [
    { h: `Qué dice el dato de ${p.nombre}`, b: [
      `Entre los ${datos.profesiones.length} perfiles que publica MiLana, ocupa el lugar ${lugar} por ingreso promedio y el ${tam} por número de personas ocupadas. Son ${pesos(Math.abs(dif))} ${dif >= 0 ? 'más' : 'menos'} al mes que el promedio de todos los profesionistas, ${pesos(datos.promedioNacional)}. El perfil con ingreso más cercano es <a href="/carreras/profesion/${cerca.slug}">${cerca.nombre}</a>, con ${pesos(cerca.ingreso)}.`,
      `Por personas, el porcentaje de hombres y mujeres equivale a unos ${entero(hombres)} hombres y ${entero(mujeres)} mujeres.${extra.length ? ` ${extra.join(' ')}` : ''}`,
    ] },
    { h: `Ejemplo: una oferta de ${pesos(p.ingreso)} brutos`, b: [
      { titulo: 'Estimación mensual para un empleado con IMSS en 2026', cab: ['Concepto', 'Monto'], filas: [
        ['Sueldo bruto', pesos(p.ingreso)], ['Retención de ISR', pesos(n.isr)], ['Cuota obrera del IMSS', pesos(n.imss)], ['Sueldo neto', pesos(n.neto)],
      ] },
      `Supone 30 días cotizados y prestaciones mínimas de ley, sin otros descuentos. Llegarían a la cuenta unos ${pesos(n.neto / 2)} por quincena. Es un ejercicio con una oferta de ese monto: la encuesta no publica el dato como sueldo bruto.`,
    ] },
    { h: 'Errores comunes al usar esta cifra', b: [[
      'Pedir el promedio como primer sueldo: incluye a personas de todas las edades y años de experiencia.',
      'Comparar una oferta neta con otra bruta.',
      'Leer el número de ocupados como vacantes. Cuenta a quien ya trabaja, no los puestos abiertos.',
    ]] },
  ], fuentes: [p.fuenteUrl ? OLA(p.fuenteUrl) : GENERAL, ISR] };
}

export function editorialCarreras(id, datos) {
  const M = datos.mejorPagadas, O = datos.masOcupadas, L = datos.menorIngreso;
  if (id === 'mejor-pagadas') {
    const a = netoEstimado(M[0].ingreso), b = netoEstimado(M.at(-1).ingreso);
    return { secciones: [
      { h: 'Qué cambia en tu bolsillo', b: [`Entre el primer y el décimo lugar hay ${pesos(M[0].ingreso - M.at(-1).ingreso)} de diferencia al mes. Si fueran ofertas en bruto para un empleado con IMSS, quedarían cerca de ${pesos(a.neto)} y ${pesos(b.neto)} netos: la distancia baja a ${pesos(a.neto - b.neto)}, porque a mayor sueldo la retención de ISR también sube.`] },
      { h: 'Cómo comparar dos carreras de la lista', b: [{ pasos: ['Compara ingreso y tamaño. Un grupo pequeño puede tener un promedio alto con pocos puestos disponibles.', `Fíjate en la escala: ${M[0].carrera} reúne a ${entero(M[0].ocupados)} personas y ${O[0].carrera}, a ${entero(O[0].ocupados)}.`, 'Revisa el promedio de tu estado en <a href="/carreras/por-estado">sueldos por entidad</a>.', 'Resta el costo de estudiar y los años que tardarías en terminar.'] }] },
      { h: 'Errores comunes', b: [['Tomar un lugar en la lista como garantía de ingreso.', 'Elegir por una diferencia de unos cientos de pesos, que puede cambiar al siguiente trimestre.', 'Ignorar si el trabajo suele ser asalariado o por cuenta propia.']] },
    ], fuentes: [GENERAL, ISR] };
  }
  if (id === 'mas-demandadas') {
    const total = O.reduce((s, x) => s + x.ocupados, 0);
    return { secciones: [
      { h: 'Ejemplo: tamaño e ingreso no van juntos', b: [`Las ${O.length} carreras de la lista suman ${entero(total)} personas ocupadas. ${O[0].carrera} tiene ${entero(O[0].ocupados)}, ${pct(O[0].ocupados / total * 100, 0)} de ese grupo, con un ingreso promedio de ${pesos(O[0].ingreso)}. ${O[1].carrera} tiene menos personas y un promedio mayor, ${pesos(O[1].ingreso)}. Un campo grande ofrece más lugares donde trabajar y también más gente compitiendo por ellos.`] },
      { h: 'Cómo acercarte a la demanda real', b: [{ pasos: ['Busca vacantes de tu ciudad durante dos semanas y cuenta cuántas piden esa carrera.', 'Anota el sueldo ofrecido, si es bruto o neto, y la experiencia que exigen.', 'Compáralo con el ingreso promedio de esta página.', 'Repite el conteo a los tres meses: el cambio dice más que un solo número.'] }] },
      { h: 'Errores comunes', b: [['Confundir “más ocupadas” con “más solicitadas por las empresas”.', 'Pensar que una carrera saturada no tiene especialidades con buen ingreso.']] },
    ], fuentes: [GENERAL] };
  }
  if (id === 'menor-ingreso') {
    const n = netoEstimado(L[0].ingreso);
    return { secciones: [
      { h: 'Ejemplo: del promedio al presupuesto', b: [`${L[0].carrera} registra ${pesos(L[0].ingreso)} al mes. Como oferta en bruto para un empleado con IMSS serían cerca de ${pesos(n.neto)} netos. Con gastos esenciales de ${pesos(8000)}, quedarían ${pesos(n.neto - 8000)} para todo lo demás. Haz la misma resta con tus gastos en <a href="/finanzas/presupuesto">presupuesto</a>: es más útil que el lugar en la lista.`] },
      { h: 'Qué muestra la lista', b: [`Seis de las diez carreras son de formación docente o educación. El promedio mensual no distingue una jornada completa de una parcial, así que dos personas con el mismo pago por hora pueden aparecer con ingresos muy distintos.`] },
      { h: 'Errores comunes', b: [['Descartar una carrera sin revisar prestaciones, vacaciones y estabilidad.', 'Comparar ingresos sin preguntar cuántas horas se trabajan.', 'Creer que el promedio es un tope.']] },
    ], fuentes: [GENERAL, ISR] };
  }
  return null;
}
