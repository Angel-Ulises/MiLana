// Alcances y fuentes: docs/revision-calculos/2026-09-14, PR #7.
export const ISR_MENSUAL_2026 = [
  [0.01,844.59,0,1.92],[844.60,7168.51,16.22,6.40],
  [7168.52,12598.02,420.95,10.88],[12598.03,14644.64,1011.68,16],
  [14644.65,17533.64,1339.14,17.92],[17533.65,35362.83,1856.84,21.36],
  [35362.84,55736.68,5665.16,23.52],[55736.69,106410.50,10457.09,30],
  [106410.51,141880.66,25659.23,32],[141880.67,425641.99,37009.69,34],
  [425642,Infinity,133488.54,35]
].map(([li,ls,cf,tasa])=>({li,ls,cf,tasa}));

// Anexo 8 de la RMF 2027, apartado B, fracción V (DOF 29-12-2026, nota 5809324): mismos valores que en 2026,
// cotejados renglón por renglón. Evidencia: data/fiscal/2027.json.
export const ISR_MENSUAL_2027 = ISR_MENSUAL_2026;

// Parámetros por periodo de pago. Un periodo solo se calcula con todos sus datos publicados en fuente oficial.
// Subsidio para el empleo: DOF 31-12-2025 (2026) y DOF 28-12-2026, nota 5809124 (2027).
export const PERIODOS_ISR = Object.freeze([
  Object.freeze({ desde: '2026-02', hasta: '2026-12', anio: 2026, tarifa: ISR_MENSUAL_2026, umaMensual: 3566.22, limiteSubsidio: 11492.66, tasaSubsidio: 0.1502 }),
  // Enero de 2027 usa 17.82 % de la UMA 2026, vigente hasta el 31 de enero (transitorio segundo del decreto).
  Object.freeze({ desde: '2027-01', hasta: '2027-01', anio: 2027, tarifa: ISR_MENSUAL_2027, umaMensual: 3566.22, limiteSubsidio: 12699.39, tasaSubsidio: 0.1782 }),
  // Desde febrero: 17.13 % de la UMA 2027. umaMensual queda en null hasta que INEGI la publique; no usar proyecciones.
  Object.freeze({ desde: '2027-02', hasta: '2027-12', anio: 2027, tarifa: ISR_MENSUAL_2027, umaMensual: null, limiteSubsidio: 12699.39, tasaSubsidio: 0.1713 }),
]);

export function parametrosISR(periodo) {
  const p = /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo) ? PERIODOS_ISR.find((x) => periodo >= x.desde && periodo <= x.hasta) : undefined;
  if (!p) throw new Error('Este modo cubre un mes completo de febrero de 2026 a enero de 2027, con un solo empleador.');
  if (p.umaMensual === null) throw new Error('Desde febrero de 2027 falta la UMA oficial del INEGI. Este mes se podrá calcular cuando se publique.');
  return p;
}

// Meses que se pueden calcular, en orden: ['2026-02', …, '2027-01'].
export const MESES_ISR = Object.freeze(PERIODOS_ISR.filter((p) => p.umaMensual !== null).flatMap((p) => {
  const mes = (iso) => Number(iso.slice(5));
  return Array.from({ length: mes(p.hasta) - mes(p.desde) + 1 }, (_, i) => `${p.anio}-${String(mes(p.desde) + i).padStart(2, '0')}`);
}));

// Mes que usan las calculadoras rápidas: el actual en el centro de México o, si aún no tiene datos oficiales,
// el último que sí los tiene. En ese caso pendiente=true y la pantalla lo avisa.
export function periodoISRVigente(hoy = new Date()) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit' }).formatToParts(hoy).map((x) => [x.type, x.value]));
  const actual = `${partes.year}-${partes.month}`;
  const periodo = MESES_ISR.filter((m) => m <= actual).at(-1) ?? MESES_ISR[0];
  return { periodo, actual, pendiente: periodo < actual };
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const nombreMes = (iso) => `${MESES[Number(iso.slice(5, 7)) - 1]} de ${iso.slice(0, 4)}`;

function money(value) {
  const text=String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text) || !Number.isFinite(Number(text)) || Number(text)<=0 || Number(text)>Number.MAX_SAFE_INTEGER/100)
    throw new Error('Captura un importe positivo con un máximo de dos decimales.');
  return Number(text);
}

export function calcularISR({ingreso, soloMinimo, periodo='2026-09', empleadorUnico=true}) {
  const bruto=money(ingreso);
  const p=parametrosISR(periodo);
  if (empleadorUnico!==true) throw new Error('Este modo cubre un mes completo con un solo empleador.');
  if (typeof soloMinimo!=='boolean') throw new Error('Indica si percibiste únicamente el salario mínimo general de tu zona.');
  const rango=p.tarifa.find(r=>bruto>=r.li&&bruto<=r.ls);
  if (!rango) throw new Error('Revisa el importe capturado.');
  const causado=soloMinimo?0:(bruto-rango.li)*rango.tasa/100+rango.cf;
  const subsidio=soloMinimo?0:Math.min(causado,bruto<=p.limiteSubsidio?p.umaMensual*p.tasaSubsidio:0);
  const retenido=Math.max(0,causado-subsidio);
  return {bruto,causado,subsidio,retenido,despuesISR:bruto-retenido,soloMinimo,periodo,limiteSubsidio:p.limiteSubsidio,subsidioMaximo:p.umaMensual*p.tasaSubsidio,tasaSubsidio:p.tasaSubsidio};
}

function fechaCivil(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error('Captura una fecha válida.');
  const [y,m,d]=text.split('-').map(Number);
  const date=new Date(0); date.setUTCFullYear(y,m-1,d); date.setUTCHours(0,0,0,0);
  if (y<1900 || date.getUTCFullYear()!==y || date.getUTCMonth()!==m-1 || date.getUTCDate()!==d)
    throw new Error('Captura una fecha válida a partir de 1900.');
  return date.getTime();
}

export function calcularAguinaldo({salario,dias='15',ingreso='',anioCompleto=false,ejercicio=2026}) {
  const sm=money(salario);
  const da=money(dias);
  if (da<15) throw new Error('La prestación debe ser de al menos 15 días.');
  if (![2026, 2027].includes(ejercicio)) throw new Error('Elige 2026 o 2027.');
  const end=Date.UTC(ejercicio,11,31),start=Date.UTC(ejercicio,0,1);
  if (!ingreso && !anioCompleto) throw new Error('Captura tu fecha de ingreso o confirma el año completo.');
  const entry=ingreso?fechaCivil(ingreso):start;
  if (entry>end) throw new Error(`La fecha de ingreso debe ser anterior al 1 de enero de ${ejercicio+1}.`);
  const diasPeriodo=Math.floor((end-Math.max(entry,start))/86400000)+1;
  const bruto=sm/30*da*diasPeriodo/365;
  if (!Number.isFinite(bruto)) throw new Error('Revisa los importes capturados.');
  return {salarioDiario:sm/30,diasPrestacion:da,diasPeriodo,bruto};
}

// Manual de Normas para la Administración de Recursos Humanos en la SEP 2025, 11.4.3.8.
// Educación Media Superior: 6 meses o más = 40 días; más de 3 y menos de 6 = 20 días;
// hasta 3 meses = 40/365 por cada día laborado. Este modo supone servicio continuo hasta 31/12/2026.
export function calcularAguinaldoSEPEMS2026({salarioConvencional,ingreso='',anioCompleto=false}) {
  const sm=money(salarioConvencional);
  const end=Date.UTC(2026,11,31),start=Date.UTC(2026,0,1);
  if (!ingreso && !anioCompleto) throw new Error('Captura tu fecha de ingreso o confirma el año completo.');
  const rawEntry=ingreso?fechaCivil(ingreso):start;
  if (rawEntry>end) throw new Error('La fecha de ingreso debe ser anterior al 1 de enero de 2027.');
  const entry=Math.max(rawEntry,start);
  const diasPeriodo=Math.floor((end-entry)/86400000)+1;
  const seisMeses=Date.UTC(2026,6,1);
  const tresMeses=Date.UTC(2026,9,1);
  const salarioDiario=sm/30;
  let diasPrestacion,bruto,reglaSEP;
  if (entry<=seisMeses) {
    diasPrestacion=40;
    bruto=salarioDiario*40;
    reglaSEP='6 meses o más: 40 días de salario';
  } else if (entry<tresMeses) {
    diasPrestacion=20;
    bruto=salarioDiario*20;
    reglaSEP='Más de 3 y menos de 6 meses: 20 días de salario';
  } else {
    diasPrestacion=40;
    bruto=salarioDiario*40*diasPeriodo/365;
    reglaSEP='Hasta 3 meses: parte proporcional sobre base de 40 días';
  }
  if (!Number.isFinite(bruto)) throw new Error('Revisa los importes capturados.');
  return {salarioDiario,diasPrestacion,diasPeriodo,bruto,reglaSEP};
}

// ─── Aguinaldo neto estimado (empresa privada, LFT) ───────────────────────────
// Verificado el 2026-11-09 contra fuentes oficiales (docs/mejora-2026-11/00-auditoria.md):
// - LFT art. 87: al menos 15 días; proporcional si no se completó el año.
// - LISR art. 93 fr. XIV: exentas las gratificaciones anuales hasta 30 días de salario mínimo,
//   que por el transitorio Tercero de la reforma constitucional (DOF 27-01-2016) se leen como 30 UMA.
// - UMA 2026 (INEGI): $117.31 diaria → exención $3,519.30.
// - LISR art. 96 + Anexo 8 RMF 2026 apartado V: la parte gravada se suma al sueldo del mes y se
//   retiene la diferencia de ISR (método general). El Reglamento (art. 174) permite otro método
//   opcional que puede retener menos; aquí no se usa.
// - Subsidio para el empleo 2026 (DOF 31-12-2025): 15.02 % de la UMA mensual si el ingreso
//   del mes no excede $11,492.66; se aplica contra el ISR del mes y nunca da saldo a favor.
export const UMA_DIARIA_2026_AGUINALDO = 117.31;
export const UMA_MENSUAL_2026_AGUINALDO = 3566.22;
export const EXENCION_AGUINALDO_2026 = Math.round(30 * UMA_DIARIA_2026_AGUINALDO * 100) / 100; // 3,519.30
export const LIMITE_SUBSIDIO_2026 = 11492.66;
export const SUBSIDIO_MAXIMO_2026 = UMA_MENSUAL_2026_AGUINALDO * 0.1502; // 535.646244
export const AGUINALDO_ACTUALIZADO = '2026-11-09';

function isrDelMes(ingresoMensual) {
  if (!(ingresoMensual > 0)) return { tramo: null, causado: 0, subsidio: 0, retenido: 0 };
  const tramo = ISR_MENSUAL_2026.find((r) => ingresoMensual >= r.li && ingresoMensual <= r.ls)
    || ISR_MENSUAL_2026.find((r, i, t) => i < t.length - 1 && ingresoMensual > r.ls && ingresoMensual < t[i + 1].li)
    || ISR_MENSUAL_2026[ISR_MENSUAL_2026.length - 1];
  const causado = (ingresoMensual - tramo.li) * tramo.tasa / 100 + tramo.cf;
  const subsidio = ingresoMensual <= LIMITE_SUBSIDIO_2026 ? Math.min(causado, SUBSIDIO_MAXIMO_2026) : 0;
  return { tramo, causado, subsidio, retenido: Math.max(0, causado - subsidio) };
}

export function calcularAguinaldoNeto({ sueldoMensual, fechaIngreso = '', dias = '15' }) {
  const sueldo = money(sueldoMensual);
  const base = calcularAguinaldo({ salario: String(sueldo), dias: String(dias), ingreso: fechaIngreso, anioCompleto: !fechaIngreso });
  const bruto = base.bruto;
  const exento = Math.min(bruto, EXENCION_AGUINALDO_2026);
  const gravado = Math.max(0, bruto - exento);
  const sinAguinaldo = isrDelMes(sueldo);
  const conAguinaldo = isrDelMes(sueldo + gravado);
  const isr = gravado > 0 ? Math.max(0, conAguinaldo.retenido - sinAguinaldo.retenido) : 0;
  return {
    ...base,
    sueldo,
    exento,
    gravado,
    isrSueldo: sinAguinaldo,
    isrSueldoMasAguinaldo: conAguinaldo,
    isr,
    neto: bruto - isr,
  };
}
