import { calcularISR } from './calculos-revisados.mjs';

export const UMA_DIARIA_2026 = 117.31;
export const UMA_MENSUAL_2026 = 3566.22;
export const ISSSTE_CUOTAS_TRABAJADOR_2026 = Object.freeze({
  retiroCesantiaVejez: 0.06125,
  saludActivo: 0.0275,
  saludPensionados: 0.00625,
  invalidezVida: 0.00625,
  serviciosSociales: 0.005,
  total: 0.10625,
});
export const SALARIOS_MINIMOS_2026 = Object.freeze({
  general: 315.04,
  frontera: 440.87,
});
// Vigentes desde el 1 de enero de 2027 (resolución del Consejo de Representantes de la CONASAMI, publicada en el DOF el 21 de diciembre de 2026).
export const SALARIOS_MINIMOS_2027 = Object.freeze({
  general: 348.12,
  frontera: 462.91,
});
// Salarios mínimos por año de salida (CONASAMI, publicados en el DOF). Para agregar un año: solo con el valor
// publicado en la fuente oficial. Mientras falte, se usa el último año conocido y el resultado lo avisa.
export const SALARIOS_MINIMOS_POR_ANIO = Object.freeze({ 2026: SALARIOS_MINIMOS_2026, 2027: SALARIOS_MINIMOS_2027 });
export function salariosMinimosDe(anio) {
  const conocidos = Object.keys(SALARIOS_MINIMOS_POR_ANIO).map(Number).sort((a, b) => a - b);
  const usado = conocidos.filter((a) => a <= anio).at(-1) ?? conocidos[0];
  return { anio: usado, valores: SALARIOS_MINIMOS_POR_ANIO[usado], pendiente: usado !== anio };
}
const diasDelAnio = (y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);

const DIA = 86_400_000;

// Los errores de captura llevan el campo y su rango para que la pantalla los marque junto al campo
// (sin borrar el último resultado válido) y diga qué valores se esperan.
export function errorDeCampo(mensaje, campo, rango = {}) {
  const error = new Error(mensaje);
  error.campo = campo;
  if (rango.min !== undefined) error.min = rango.min;
  if (rango.max !== undefined) error.max = rango.max;
  return error;
}

function numero(value, nombre, { min = 0, max = Number.MAX_SAFE_INTEGER, decimales = 2, permiteCero = false } = {}) {
  const texto = String(value ?? '').trim();
  const re = decimales === 0 ? /^\d+$/ : new RegExp(`^\\d+(?:\\.\\d{1,${decimales}})?$`);
  if (!re.test(texto)) throw errorDeCampo(`${nombre}: captura un número válido.`, nombre, { min, max });
  const n = Number(texto);
  if (!Number.isFinite(n) || n < min || n > max || (!permiteCero && n === 0)) {
    throw errorDeCampo(`${nombre}: revisa el valor capturado.`, nombre, { min, max });
  }
  return n;
}

function opcionalNoNegativo(value, nombre, max = 1_000_000) {
  if (value === '' || value == null) return 0;
  return numero(value, nombre, { min: 0, max, decimales: 2, permiteCero: true });
}

function fechaCivil(texto, nombre) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(texto || ''))) throw new Error(`${nombre}: captura una fecha válida.`);
  const [y, m, d] = texto.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const f = new Date(ms);
  if (f.getUTCFullYear() !== y || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) {
    throw new Error(`${nombre}: captura una fecha válida.`);
  }
  return { y, m, d, ms };
}

function ultimoDiaMes(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function aniversario(fechaIngreso, y) {
  const d = Math.min(fechaIngreso.d, ultimoDiaMes(y, fechaIngreso.m));
  return Date.UTC(y, fechaIngreso.m - 1, d);
}

function datosServicio(fechaIngreso, fechaSalida) {
  const ingreso = fechaCivil(fechaIngreso, 'Fecha de ingreso');
  const salida = fechaCivil(fechaSalida, 'Fecha de salida');
  if (salida.ms < ingreso.ms) throw new Error('La fecha de salida no puede ser anterior a la fecha de ingreso.');
  if (salida.y < 2026) throw new Error('Este cálculo cubre salidas desde el 1 de enero de 2026.');

  let completos = salida.y - ingreso.y;
  if (aniversario(ingreso, ingreso.y + completos) > salida.ms) completos -= 1;
  completos = Math.max(0, completos);

  const ultimoAniversario = aniversario(ingreso, ingreso.y + completos);
  const siguienteAniversario = aniversario(ingreso, ingreso.y + completos + 1);
  const diasCiclo = Math.max(1, Math.round((siguienteAniversario - ultimoAniversario) / DIA));
  const diasTranscurridosCiclo = Math.max(0, Math.floor((salida.ms - ultimoAniversario) / DIA));
  // Para prestaciones proporcionales por días sí se cuenta el último día trabajado.
  // Para antigüedad, en cambio, el propio aniversario representa exactamente el
  // número de años completos: no se suma artificialmente un día de fracción.
  const diasCicloActual = diasTranscurridosCiclo + 1;
  const diasServicio = Math.floor((salida.ms - ingreso.ms) / DIA) + 1;
  const aniosEquivalentes = completos + (diasTranscurridosCiclo / diasCiclo);

  // El aguinaldo proporcional cuenta desde el 1 de enero del año de la salida (o desde el ingreso, si fue después).
  const inicioAguinaldo = Math.max(ingreso.ms, Date.UTC(salida.y, 0, 1));
  const diasAguinaldo = Math.floor((salida.ms - inicioAguinaldo) / DIA) + 1;
  const diasAnioSalida = diasDelAnio(salida.y);

  return {
    ingreso,
    salida,
    aniosCompletos: completos,
    aniosEquivalentes,
    diasServicio,
    diasCiclo,
    diasCicloActual,
    diasAguinaldo,
    diasAnioSalida,
  };
}

export function diasVacacionesLFT(anioPrestacion) {
  const a = Math.max(1, Math.floor(Number(anioPrestacion) || 1));
  if (a <= 5) return 10 + (2 * a);
  return 22 + (2 * Math.floor((a - 6) / 5));
}

// Mínimo de vacaciones de ley para el año de servicio en curso (LFT art. 76), según las fechas capturadas.
// Devuelve null mientras las fechas no estén completas o no sean válidas.
export function minimoVacacionesLey({ fechaIngreso, fechaSalida }) {
  try {
    const datos = datosServicio(fechaIngreso, fechaSalida);
    return diasVacacionesLFT(datos.aniosCompletos + 1);
  } catch {
    return null;
  }
}

function parametrosPrestaciones({ datos, diasAguinaldo = '15', primaVacacionalPct = '25', diasVacacionesAnuales = '' }) {
  const aguinaldo = numero(diasAguinaldo, 'Días de aguinaldo', { min: 15, max: 365, decimales: 2 });
  const primaPct = numero(primaVacacionalPct, 'Prima vacacional', { min: 25, max: 500, decimales: 2 });
  const minimoVac = diasVacacionesLFT(datos.aniosCompletos + 1);
  const vacAnuales = diasVacacionesAnuales === '' || diasVacacionesAnuales == null
    ? minimoVac
    : numero(diasVacacionesAnuales, 'Días anuales de vacaciones', { min: minimoVac, max: 365, decimales: 2 });
  return { aguinaldo, primaPct, minimoVac, vacAnuales };
}

function zonaValida(zona) {
  if (!Object.prototype.hasOwnProperty.call(SALARIOS_MINIMOS_2026, zona)) {
    throw new Error('Selecciona la zona de salario mínimo aplicable.');
  }
  return zona;
}

export function calcularFiniquito2026({
  salarioMensual,
  fechaIngreso,
  fechaSalida,
  diasTrabajadosNoPagados = '0',
  vacacionesPendientes = '0',
  causa = 'renuncia',
  zona = 'general',
  diasAguinaldo = '15',
  primaVacacionalPct = '25',
  diasVacacionesAnuales = '',
}) {
  const salario = numero(salarioMensual, 'Salario mensual', { min: 0.01, max: 100_000_000, decimales: 2 });
  const datos = datosServicio(fechaIngreso, fechaSalida);
  const zonaOk = zonaValida(zona);
  if (!['renuncia', 'separacion-patron'].includes(causa)) throw new Error('Selecciona cómo terminó la relación laboral.');

  const pendientesSalario = opcionalNoNegativo(diasTrabajadosNoPagados, 'Días trabajados no pagados', 31);
  const vacPendientes = opcionalNoNegativo(vacacionesPendientes, 'Vacaciones pendientes', 365);
  const prestaciones = parametrosPrestaciones({ datos, diasAguinaldo, primaVacacionalPct, diasVacacionesAnuales });
  const salarioDiario = salario / 30;

  const pagoSalarioPendiente = salarioDiario * pendientesSalario;
  const aguinaldoProporcional = salarioDiario * prestaciones.aguinaldo * (datos.diasAguinaldo / datos.diasAnioSalida);
  const vacacionesProporcionalesDias = prestaciones.vacAnuales * (datos.diasCicloActual / datos.diasCiclo);
  const vacacionesTotalesDias = vacacionesProporcionalesDias + vacPendientes;
  const pagoVacaciones = salarioDiario * vacacionesTotalesDias;
  const primaVacacional = pagoVacaciones * (prestaciones.primaPct / 100);

  const aplicaPrimaAntiguedad = causa === 'separacion-patron' || (causa === 'renuncia' && datos.aniosCompletos >= 15);
  // Tope de la prima de antigüedad: dos salarios mínimos del año de la salida (LFT arts. 162 y 486).
  const minimos = salariosMinimosDe(datos.salida.y);
  const topePrimaDiario = minimos.valores[zonaOk] * 2;
  const primaAntiguedad = aplicaPrimaAntiguedad
    ? 12 * Math.min(salarioDiario, topePrimaDiario) * datos.aniosEquivalentes
    : 0;

  const subtotalSinPrimaAntiguedad = pagoSalarioPendiente + aguinaldoProporcional + pagoVacaciones + primaVacacional;
  const totalBruto = subtotalSinPrimaAntiguedad + primaAntiguedad;

  return {
    salarioDiario,
    ...datos,
    ...prestaciones,
    pagoSalarioPendiente,
    aguinaldoProporcional,
    vacacionesProporcionalesDias,
    vacacionesPendientesDias: vacPendientes,
    vacacionesTotalesDias,
    pagoVacaciones,
    primaVacacional,
    aplicaPrimaAntiguedad,
    topePrimaDiario,
    anioSalariosMinimos: minimos.anio,
    salariosMinimosPendientes: minimos.pendiente,
    primaAntiguedad,
    subtotalSinPrimaAntiguedad,
    totalBruto,
  };
}

export function calcularLiquidacion2026({
  salarioMensual,
  fechaIngreso,
  fechaSalida,
  diasTrabajadosNoPagados = '0',
  vacacionesPendientes = '0',
  zona = 'general',
  diasAguinaldo = '15',
  primaVacacionalPct = '25',
  diasVacacionesAnuales = '',
  relacionIndeterminada = false,
  incluirVeinteDias = false,
}) {
  if (relacionIndeterminada !== true) {
    throw new Error('Este modo cubre una relación por tiempo indeterminado. Confirma ese supuesto para continuar.');
  }

  const finiquito = calcularFiniquito2026({
    salarioMensual,
    fechaIngreso,
    fechaSalida,
    diasTrabajadosNoPagados,
    vacacionesPendientes,
    causa: 'separacion-patron',
    zona,
    diasAguinaldo,
    primaVacacionalPct,
    diasVacacionesAnuales,
  });

  const factorIntegracion = 1 + (finiquito.aguinaldo / 365) + ((finiquito.vacAnuales * finiquito.primaPct / 100) / 365);
  const salarioDiarioIntegrado = finiquito.salarioDiario * factorIntegracion;
  const indemnizacionTresMeses = salarioDiarioIntegrado * 90;
  const indemnizacionVeinteDias = incluirVeinteDias
    ? salarioDiarioIntegrado * 20 * finiquito.aniosEquivalentes
    : 0;
  const subtotalIndemnizacion = indemnizacionTresMeses + indemnizacionVeinteDias + finiquito.primaAntiguedad;
  const totalBruto = finiquito.subtotalSinPrimaAntiguedad + subtotalIndemnizacion;

  return {
    ...finiquito,
    factorIntegracion,
    salarioDiarioIntegrado,
    indemnizacionTresMeses,
    incluyeVeinteDias: Boolean(incluirVeinteDias),
    indemnizacionVeinteDias,
    subtotalIndemnizacion,
    totalBruto,
  };
}

export function calcularCuotaObreraIMSS2026({ sbcDiario, diasCotizados, soloMinimo = false }) {
  const dias = numero(diasCotizados, 'Días cotizados', { min: 1, max: 31, decimales: 0 });
  if (soloMinimo === true) {
    return { diasCotizados: dias, sbcCapturado: Number(sbcDiario || 0), sbcAplicado: Number(sbcDiario || 0), cuotaObrera: 0, topeSbc: 25 * UMA_DIARIA_2026 };
  }
  const sbc = numero(sbcDiario, 'SBC diario', { min: 0.01, max: 1_000_000, decimales: 2 });
  const topeSbc = 25 * UMA_DIARIA_2026;
  const sbcAplicado = Math.min(sbc, topeSbc);
  const fija = sbcAplicado * dias * 0.02375;
  const excedenteTresUma = Math.max(sbcAplicado - (3 * UMA_DIARIA_2026), 0) * dias * 0.004;
  return { diasCotizados: dias, sbcCapturado: sbc, sbcAplicado, topeSbc, cuotaObrera: fija + excedenteTresUma };
}

export function calcularCuotaTrabajadorISSSTE2026({ sueldoBasicoMensual }) {
  const sueldo = numero(sueldoBasicoMensual, 'Sueldo Básico mensual ISSSTE', { min: 0.01, max: 100_000_000, decimales: 2 });
  const topeSueldoBasico = 10 * UMA_MENSUAL_2026;
  const sueldoBasicoAplicado = Math.min(sueldo, topeSueldoBasico);
  const retiroCesantiaVejez = sueldoBasicoAplicado * ISSSTE_CUOTAS_TRABAJADOR_2026.retiroCesantiaVejez;
  const saludActivo = sueldoBasicoAplicado * ISSSTE_CUOTAS_TRABAJADOR_2026.saludActivo;
  const saludPensionados = sueldoBasicoAplicado * ISSSTE_CUOTAS_TRABAJADOR_2026.saludPensionados;
  const invalidezVida = sueldoBasicoAplicado * ISSSTE_CUOTAS_TRABAJADOR_2026.invalidezVida;
  const serviciosSociales = sueldoBasicoAplicado * ISSSTE_CUOTAS_TRABAJADOR_2026.serviciosSociales;
  const cuotaISSSTE = retiroCesantiaVejez + saludActivo + saludPensionados + invalidezVida + serviciosSociales;
  return {
    sueldoBasicoCapturado: sueldo,
    sueldoBasicoAplicado,
    topeSueldoBasico,
    retiroCesantiaVejez,
    saludActivo,
    saludPensionados,
    invalidezVida,
    serviciosSociales,
    cuotaISSSTE,
  };
}

export function calcularBrutoNeto2026({
  brutoMensual,
  ingresoGravableISR,
  sbcDiario,
  diasCotizados,
  sueldoBasicoISSSTE,
  seguridadSocial = 'imss',
  soloMinimo,
  periodo = '2026-09',
  empleadorUnico = true,
}) {
  const bruto = numero(brutoMensual, 'Percepciones brutas del mes', { min: 0.01, max: 100_000_000, decimales: 2 });
  const gravable = numero(ingresoGravableISR, 'Ingreso gravable para ISR', { min: 0.01, max: 100_000_000, decimales: 2 });
  if (gravable > bruto) throw new Error('El ingreso gravable para ISR no puede superar las percepciones brutas capturadas en este modo.');
  if (typeof soloMinimo !== 'boolean') throw new Error('Indica si percibiste únicamente el salario mínimo general de tu zona.');
  if (empleadorUnico !== true) throw new Error('Este modo cubre un mes completo ordinario con un solo empleador.');
  if (!['imss', 'issste'].includes(seguridadSocial)) throw new Error('Selecciona si cotizas al IMSS o al ISSSTE.');

  const isr = calcularISR({ ingreso: gravable, soloMinimo, periodo, empleadorUnico: true });
  const seguridad = seguridadSocial === 'issste'
    ? calcularCuotaTrabajadorISSSTE2026({ sueldoBasicoMensual: sueldoBasicoISSSTE })
    : calcularCuotaObreraIMSS2026({ sbcDiario, diasCotizados, soloMinimo });
  const cuotaSeguridadSocial = seguridadSocial === 'issste' ? seguridad.cuotaISSSTE : seguridad.cuotaObrera;
  const netoDespuesISRSeguridadSocial = bruto - isr.retenido - cuotaSeguridadSocial;
  if (netoDespuesISRSeguridadSocial < 0) throw new Error('Las bases capturadas producen deducciones superiores al bruto. Revisa los datos.');

  return {
    ...isr,
    ...seguridad,
    bruto,
    gravable,
    seguridadSocial,
    cuotaSeguridadSocial,
    netoDespuesISRSeguridadSocial,
    // Compatibilidad con consumidores anteriores del modo IMSS.
    netoDespuesISRIMSS: seguridadSocial === 'imss' ? netoDespuesISRSeguridadSocial : null,
    otrasDeduccionesIncluidas: false,
  };
}
