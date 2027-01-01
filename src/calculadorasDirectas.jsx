import { useAvisarPeriodoISR } from './periodoISR.jsx';
import { useMemo, useState } from 'react';
import { calcularISR, nombreMes, periodoISRVigente } from './lib/calculos-revisados.mjs';
import { calcularFiniquito2026, calcularLiquidacion2026, calcularBrutoNeto2026, salariosMinimosDe, minimoVacacionesLey, errorDeCampo } from './lib/calculos-laborales-2026.mjs';
import { calcularRESICO, calcularPTUTotal, calcularVacaciones, calcularCredito, revisarPension, semanasMinimasPension, sbcEstimado, FACTOR_INTEGRACION_MINIMO } from './lib/calculos-directos.mjs';
import ResultadoClaro, { fmtMx, fmtFecha } from './resultadoClaro.jsx';
import {
  CampoDinero, CampoSueldo, useSueldo, CampoNumero, CampoFecha, Opciones, Casilla, MasOpciones, Formulario, MensajeError,
  useEventoResultado, hoyDesde2026, finDeAnioEnCurso, Contenedor, limpiarNumero, ACTUALIZADO_2026,
  intentarCalculo, useResultadoEstable, ResultadoEstable, BotonVerResultado, RestablecerLey,
} from './calcComun.jsx';

const ACT = fmtFecha(ACTUALIZADO_2026);
const intentar = intentarCalculo;

// Validación no destructiva (2026-12): cada error de captura se marca junto a su campo, con el rango
// esperado y, si aplica, el valor de ley a un toque. Lo que no es de un campo va al mensaje general.
function marcador(c, mapa) {
  const campos = {};
  let general = c.error || '';
  if (c.error) {
    const clave = Object.keys(mapa).find((k) => mapa[k].coincide(c));
    if (clave) { campos[clave] = mapa[clave].armar(c); general = ''; }
  }
  return { campo: (k) => campos[k] || {}, general };
}
const es = (...nombres) => (c) => nombres.includes(c.campo);

// Finiquito y liquidación comparten los campos de prestaciones.
function camposPrestaciones({ minimoLey, setPendientes, setVacPend, setDiasAg, setPrima, setVacAnuales }) {
  return {
    sueldo: { coincide: es('Salario mensual'), armar: () => ({ error: 'Escribe tu sueldo con números, por ejemplo 15,120.' }) },
    ingreso: { coincide: es('Fecha de ingreso'), armar: () => ({ error: 'Escribe una fecha válida de ingreso.' }) },
    salida: { coincide: (c) => c.campo === 'Fecha de salida' || /fecha de salida|salidas desde/i.test(c.error), armar: (c) => ({ error: c.campo === 'Fecha de salida' ? 'Escribe una fecha válida de salida.' : c.error }) },
    pendientes: { coincide: es('Días trabajados no pagados'), armar: () => ({ error: 'Escribe 0 o los días que no te han pagado, de 0 a 31.', accion: { texto: 'Usar 0 días', onClick: () => setPendientes('0') } }) },
    vacPend: { coincide: es('Vacaciones pendientes'), armar: () => ({ error: 'Escribe 0 o los días de vacaciones que te deben, de 0 a 365.', accion: { texto: 'Usar 0 días', onClick: () => setVacPend('0') } }) },
    diasAg: { coincide: es('Días de aguinaldo'), armar: () => ({ error: 'Escribe de 15 a 365 días. La ley pide al menos 15.', accion: { texto: 'Usar 15 días (ley)', onClick: () => setDiasAg('15') } }) },
    prima: { coincide: es('Prima vacacional'), armar: () => ({ error: 'Escribe de 25% a 500%. La ley pide al menos 25%.', accion: { texto: 'Usar 25% (ley)', onClick: () => setPrima('25') } }) },
    vacAnuales: { coincide: es('Días anuales de vacaciones'), armar: (c) => {
      const min = c.min ?? minimoLey ?? 12;
      return { error: `Escribe de ${min} a 365 días. Tu mínimo por ley es ${min}; si te dan lo de ley, deja el campo vacío.`, accion: { texto: `Usar ${min} días (ley)`, onClick: () => setVacAnuales(String(min)) } };
    } },
  };
}

function ayudaVacacionesContrato(minimoLey) {
  return minimoLey
    ? `Tu mínimo por ley es ${minimoLey} días. Déjalo vacío si te dan lo de ley; cámbialo solo si tu contrato da más.`
    : 'Tu mínimo por ley depende de tu antigüedad (12 días el primer año). Déjalo vacío si te dan lo de ley; cámbialo solo si tu contrato da más.';
}
const dias = (n) => `${Number(n.toFixed(2))} ${Math.abs(n - 1) < 1e-9 ? 'día' : 'días'}`;

function AvisoGobierno({ children, onVolver }) {
  return <div className="cc-panel" role="note">
    <p><strong>Si trabajas en gobierno o en la SEP</strong></p>
    <p>{children}</p>
    <p className="cc-mas"><button type="button" className="cc-enlace" onClick={onVolver}>← Volver al cálculo para empresa privada</button></p>
  </div>;
}

// ─── Finiquito ───────────────────────────────────────────────────────────────
export function CalcFiniquitoDirecta() {
  const sueldo = useSueldo();
  const [ingreso, setIngreso] = useState('');
  const [salida, setSalida] = useState(hoyDesde2026);
  const [causa, setCausa] = useState('renuncia');
  const [pendientes, setPendientes] = useState('0');
  const [vacPend, setVacPend] = useState('0');
  const [diasAg, setDiasAg] = useState('15');
  const [prima, setPrima] = useState('25');
  const [vacAnuales, setVacAnuales] = useState('');
  const [frontera, setFrontera] = useState(false);
  const [gobierno, setGobierno] = useState(false);
  const minimoLey = useMemo(() => minimoVacacionesLey({ fechaIngreso: ingreso, fechaSalida: salida }), [ingreso, salida]);
  const c = useResultadoEstable(useMemo(() => {
    if (!sueldo.mensual || !ingreso || !salida) return { r: null, error: '' };
    return intentar(() => calcularFiniquito2026({
      salarioMensual: sueldo.mensual, fechaIngreso: ingreso, fechaSalida: salida,
      diasTrabajadosNoPagados: pendientes || '0', vacacionesPendientes: vacPend || '0', causa,
      zona: frontera ? 'frontera' : 'general', diasAguinaldo: diasAg || '15', primaVacacionalPct: prima || '25', diasVacacionesAnuales: vacAnuales,
    }));
  }, [sueldo.mensual, ingreso, salida, causa, pendientes, vacPend, diasAg, prima, vacAnuales, frontera]));
  const { r } = c;
  const m = marcador(c, camposPrestaciones({ minimoLey, setPendientes, setVacPend, setDiasAg, setPrima, setVacAnuales }));
  const restablecer = () => { setDiasAg('15'); setPrima('25'); setVacAnuales(''); };
  useEventoResultado('finiquito', Boolean(c.fresco), causa === 'renuncia' ? 'renuncia' : 'despido');
  if (gobierno) return <Contenedor><AvisoGobierno onVolver={() => setGobierno(false)}>
    Esta calculadora usa la Ley Federal del Trabajo. En una plaza de gobierno federal o de la SEP (Ley Federal de los Trabajadores al Servicio del Estado), la baja depende de tu nombramiento y de las reglas de tu dependencia, así que no te daremos una cifra que podría estar mal. Pide tu cálculo a Recursos Humanos de tu dependencia.
  </AvisoGobierno></Contenedor>;
  return <Contenedor>
    <Formulario>
      <CampoSueldo sueldo={sueldo} placeholder="18,000" error={m.campo('sueldo').error} />
      <CampoFecha name="ingreso" label="¿Qué día entraste a trabajar?" value={ingreso} onChange={setIngreso} max={finDeAnioEnCurso()} error={m.campo('ingreso').error} />
      <CampoFecha name="salida" label="Tu último día de trabajo" value={salida} onChange={setSalida} min="2026-01-01" max={finDeAnioEnCurso()} error={m.campo('salida').error} />
      <Opciones name="causa" legend="¿Cómo terminó?" value={causa} onChange={setCausa} opciones={[['renuncia', 'Renuncié'], ['separacion-patron', 'Me despidieron']]} />
      <MensajeError error={m.general} />
      <MasOpciones texto="¿Te deben días de sueldo o vacaciones? Más opciones">
        <CampoNumero label="Días trabajados que no te han pagado" value={pendientes} onChange={setPendientes} {...m.campo('pendientes')} />
        <CampoNumero label="Días de vacaciones que te deben (pendientes)" value={vacPend} onChange={setVacPend} ayuda="Las de años anteriores que no tomaste: 0 o cualquier número de días. Las de este año se calculan solas con tus fechas." {...m.campo('vacPend')} />
        <CampoNumero label="Días de aguinaldo que te da tu empresa" value={diasAg} onChange={setDiasAg} ayuda="La ley pide al menos 15." {...m.campo('diasAg')} />
        <CampoNumero label="Prima vacacional" sufijo="%" value={prima} onChange={setPrima} ayuda="La ley pide al menos 25%." {...m.campo('prima')} />
        <CampoNumero label="Días de vacaciones al año por contrato" value={vacAnuales} onChange={setVacAnuales} placeholder={minimoLey ? `Ley: ${minimoLey} días` : 'Déjalo vacío si no sabes'} ayuda={ayudaVacacionesContrato(minimoLey)} {...m.campo('vacAnuales')} />
        <Casilla checked={frontera} onChange={setFrontera}>Trabajo en la zona libre de la frontera norte</Casilla>
        <RestablecerLey onClick={restablecer} />
      </MasOpciones>
      <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setGobierno(true)}>¿Trabajas en gobierno o SEP?</button></p>
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="finiquito"
      etiqueta="Te deben aproximadamente"
      monto={fmtMx(r.totalBruto)}
      linea="Es el total antes de impuestos. Tu empresa puede retener ISR de una parte."
      secundarios={[
        ...(r.pagoSalarioPendiente > 0 ? [['Sueldo pendiente', fmtMx(r.pagoSalarioPendiente)]] : []),
        ['Aguinaldo de este año', fmtMx(r.aguinaldoProporcional)],
        ['Vacaciones', fmtMx(r.salarioDiario * (r.vacacionesProporcionalesDias + r.vacacionesPendientesDias))],
        ['Prima vacacional', fmtMx(r.primaVacacional)],
        ...(r.aplicaPrimaAntiguedad ? [['Prima de antigüedad', fmtMx(r.primaAntiguedad)]] : []),
      ]}
      detalle={<ul>
        <li>Sueldo diario: {fmtMx(r.salarioDiario)}.</li>
        <li>Aguinaldo: {r.diasAguinaldo} días trabajados en {r.salida.y} de {r.diasAnioSalida}.</li>
        <li>Vacaciones de este año: {dias(r.vacacionesProporcionalesDias)}{r.vacacionesPendientesDias > 0 ? `, más ${dias(r.vacacionesPendientesDias)} pendientes` : ''}; prima de {r.primaPct}%.</li>
        <li>{r.aplicaPrimaAntiguedad ? 'Incluye prima de antigüedad: 12 días por año, con tope de dos salarios mínimos diarios.' : 'Sin prima de antigüedad: al renunciar solo aplica con 15 años o más.'}</li>
        {r.aplicaPrimaAntiguedad && r.salariosMinimosPendientes && <li>Tu salida es en {r.salida.y}: el tope de la prima de antigüedad se calculó con el salario mínimo de {r.anioSalariosMinimos}, porque el de {r.salida.y} todavía no está en MiLana. Solo cambia el resultado si ganas más de dos salarios mínimos.</li>}
      </ul>}
      siguiente={causa === 'renuncia'
        ? { texto: 'Calcula cuántos meses te alcanza este dinero', href: '/finanzas/fondo-emergencia' }
        : { texto: 'Si te despidieron sin causa, calcula tu liquidación', href: '/calculadoras/liquidacion' }}
      compartir={`Según MiLana, mi finiquito sale en unos ${fmtMx(r.totalBruto)} antes de impuestos.`}
      reclamo={causa === 'renuncia' ? 'general' : 'despido'}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}

// ─── Liquidación ─────────────────────────────────────────────────────────────
export function CalcLiquidacionDirecta() {
  const sueldo = useSueldo();
  const [ingreso, setIngreso] = useState('');
  const [salida, setSalida] = useState(hoyDesde2026);
  const [indeterminada, setIndeterminada] = useState(true);
  const [veinte, setVeinte] = useState(false);
  const [pendientes, setPendientes] = useState('0');
  const [vacPend, setVacPend] = useState('0');
  const [diasAg, setDiasAg] = useState('15');
  const [prima, setPrima] = useState('25');
  const [vacAnuales, setVacAnuales] = useState('');
  const [frontera, setFrontera] = useState(false);
  const [gobierno, setGobierno] = useState(false);
  const minimoLey = useMemo(() => minimoVacacionesLey({ fechaIngreso: ingreso, fechaSalida: salida }), [ingreso, salida]);
  const c = useResultadoEstable(useMemo(() => {
    if (!sueldo.mensual || !ingreso || !salida) return { r: null, error: '' };
    return intentar(() => calcularLiquidacion2026({
      salarioMensual: sueldo.mensual, fechaIngreso: ingreso, fechaSalida: salida,
      diasTrabajadosNoPagados: pendientes || '0', vacacionesPendientes: vacPend || '0',
      zona: frontera ? 'frontera' : 'general', diasAguinaldo: diasAg || '15', primaVacacionalPct: prima || '25', diasVacacionesAnuales: vacAnuales,
      relacionIndeterminada: indeterminada, incluirVeinteDias: veinte,
    }));
  }, [sueldo.mensual, ingreso, salida, indeterminada, veinte, pendientes, vacPend, diasAg, prima, vacAnuales, frontera]));
  const { r } = c;
  const m = marcador(c, camposPrestaciones({ minimoLey, setPendientes, setVacPend, setDiasAg, setPrima, setVacAnuales }));
  const restablecer = () => { setDiasAg('15'); setPrima('25'); setVacAnuales(''); };
  useEventoResultado('liquidacion', Boolean(c.fresco), veinte ? 'con_20_dias' : 'tres_meses');
  if (gobierno) return <Contenedor><AvisoGobierno onVolver={() => setGobierno(false)}>
    La indemnización de 3 meses es de la Ley Federal del Trabajo. En gobierno federal o la SEP la terminación depende de tu nombramiento y de la Ley Federal de los Trabajadores al Servicio del Estado; no la calculamos para no darte una cifra equivocada.
  </AvisoGobierno></Contenedor>;
  return <Contenedor>
    <Formulario>
      <CampoSueldo sueldo={sueldo} placeholder="18,000" error={m.campo('sueldo').error} />
      <CampoFecha name="ingreso" label="¿Qué día entraste a trabajar?" value={ingreso} onChange={setIngreso} max={finDeAnioEnCurso()} error={m.campo('ingreso').error} />
      <CampoFecha name="salida" label="¿Qué día te despidieron?" value={salida} onChange={setSalida} min="2026-01-01" max={finDeAnioEnCurso()} error={m.campo('salida').error} />
      <MensajeError error={m.general} />
      <MasOpciones texto="¿Contrato temporal, 20 días por año o días pendientes? Más opciones">
        <Casilla checked={!indeterminada} onChange={(v) => setIndeterminada(!v)}>Mi contrato era temporal o por obra (no indefinido)</Casilla>
        <Casilla checked={veinte} onChange={setVeinte}>Sumar 20 días por año trabajado (solo procede en algunos casos; pregunta a un abogado)</Casilla>
        <CampoNumero label="Días trabajados que no te han pagado" value={pendientes} onChange={setPendientes} {...m.campo('pendientes')} />
        <CampoNumero label="Días de vacaciones que te deben (pendientes)" value={vacPend} onChange={setVacPend} ayuda="Las de años anteriores que no tomaste: 0 o cualquier número de días. Las de este año se calculan solas con tus fechas." {...m.campo('vacPend')} />
        <CampoNumero label="Días de aguinaldo que te da tu empresa" value={diasAg} onChange={setDiasAg} ayuda="La ley pide al menos 15." {...m.campo('diasAg')} />
        <CampoNumero label="Prima vacacional" sufijo="%" value={prima} onChange={setPrima} ayuda="La ley pide al menos 25%." {...m.campo('prima')} />
        <CampoNumero label="Días de vacaciones al año por contrato" value={vacAnuales} onChange={setVacAnuales} placeholder={minimoLey ? `Ley: ${minimoLey} días` : 'Déjalo vacío si no sabes'} ayuda={ayudaVacacionesContrato(minimoLey)} {...m.campo('vacAnuales')} />
        <Casilla checked={frontera} onChange={setFrontera}>Trabajo en la zona libre de la frontera norte</Casilla>
        <RestablecerLey onClick={restablecer} />
      </MasOpciones>
      <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setGobierno(true)}>¿Trabajas en gobierno o SEP?</button></p>
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="liquidacion"
      etiqueta="Te tocaría aproximadamente"
      monto={fmtMx(r.totalBruto)}
      linea="Si el despido fue sin causa justificada. Es el total antes de impuestos."
      secundarios={[
        ['Finiquito (lo que ya ganaste)', fmtMx(r.subtotalSinPrimaAntiguedad)],
        ['Indemnización de 3 meses', fmtMx(r.indemnizacionTresMeses)],
        ...(r.incluyeVeinteDias ? [['20 días por año', fmtMx(r.indemnizacionVeinteDias)]] : []),
        ['Prima de antigüedad', fmtMx(r.primaAntiguedad)],
      ]}
      detalle={<ul>
        <li>Los 3 meses se calculan con tu salario diario integrado: {fmtMx(r.salarioDiarioIntegrado)} por día (sueldo diario más la parte proporcional de aguinaldo y prima vacacional).</li>
        <li>Prima de antigüedad: 12 días por año, con tope de dos salarios mínimos diarios.</li>
        {r.salariosMinimosPendientes && <li>Tu salida es en {r.salida.y}: el tope de la prima de antigüedad se calculó con el salario mínimo de {r.anioSalariosMinimos}, porque el de {r.salida.y} todavía no está en MiLana. Solo cambia el resultado si ganas más de dos salarios mínimos.</li>}
        <li>No incluye salarios caídos, intereses ni impuestos. Si el despido llega a juicio, la cifra puede cambiar.</li>
      </ul>}
      siguiente={{ texto: 'Calcula cuántos meses te alcanza este dinero', href: '/finanzas/fondo-emergencia' }}
      compartir={`Según MiLana, mi liquidación sale en unos ${fmtMx(r.totalBruto)} antes de impuestos.`}
      reclamo="despido"
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}

// ─── ISR mensual ─────────────────────────────────────────────────────────────
export function CalcISRDirecta() {
  const sueldo = useSueldo();
  const [minimo, setMinimo] = useState(false);
  const { periodo, pendiente } = periodoISRVigente();
  useAvisarPeriodoISR(periodo);
  const minimos = salariosMinimosDe(Number(periodo.slice(0, 4))).valores;
  const c = useResultadoEstable(useMemo(() => {
    if (!sueldo.mensual) return { r: null, error: '' };
    return intentar(() => calcularISR({ ingreso: sueldo.mensual, soloMinimo: minimo, periodo }));
  }, [sueldo.mensual, minimo, periodo]));
  const { r } = c;
  const errorSueldo = c.error ? 'Escribe tu sueldo con números, por ejemplo 20,000.' : '';
  useEventoResultado('isr', Boolean(c.fresco), minimo ? 'salario_minimo' : 'mensual');
  return <Contenedor>
    <Formulario>
      <CampoSueldo sueldo={sueldo} opciones={['quincena', 'mes']} placeholder="20,000" ayuda="Si parte de tu sueldo no paga impuesto (vales, por ejemplo), escribe solo la parte que sí paga." error={errorSueldo} />
      <MasOpciones texto="¿Ganas el salario mínimo? Más opciones">
        <Casilla checked={minimo} onChange={setMinimo}>Solo gano el salario mínimo (${minimos.general.toFixed(2)} diarios; ${minimos.frontera.toFixed(2)} en la frontera norte)</Casilla>
      </MasOpciones>
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="isr" avisoValores={pendiente ? nombreMes(periodo) : null}
      etiqueta="Te retienen de ISR al mes"
      monto={fmtMx(r.retenido)}
      linea={`Te quedan ${fmtMx(r.despuesISR)} antes de IMSS y otros descuentos.`}
      secundarios={[['ISR según la tabla', fmtMx(r.causado)], ['Subsidio al empleo', r.subsidio > 0 ? `− ${fmtMx(r.subsidio)}` : fmtMx(0)], ['ISR que te retienen', fmtMx(r.retenido)]]}
      detalle={<ul>
        <li>Valores oficiales de {nombreMes(periodo)}: tabla mensual de ISR del SAT (Anexo 8 de la Resolución Miscelánea Fiscal {periodo.slice(0, 4)}).</li>
        <li>El subsidio al empleo baja tu ISR si ganas hasta {fmtMx(r.limiteSubsidio)} al mes: hasta {fmtMx(r.subsidioMaximo)} ({(r.tasaSubsidio * 100).toFixed(2)}% de la UMA mensual). Nunca es mayor que tu ISR ni se paga aparte.</li>
        {r.soloMinimo && <li>Si solo ganas el salario mínimo, no te retienen ISR (Ley del ISR, artículo 96).</li>}
        <li>Supone un mes completo con un solo empleador.</li>
      </ul>}
      siguiente={{ texto: 'Ve tu sueldo neto con IMSS incluido', href: '/calculadoras/bruto-a-neto' }}
      compartir={`Según MiLana, me retienen unos ${fmtMx(r.retenido)} de ISR al mes.`}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}

// ─── Bruto a neto ────────────────────────────────────────────────────────────
export function CalcBrutoNetoDirecta({ modoDetallado: ModoDetallado }) {
  const sueldo = useSueldo();
  const [sbc, setSbc] = useState('');
  const [minimo, setMinimo] = useState(false);
  const [fronteraSbc, setFronteraSbc] = useState(false);
  const [detallado, setDetallado] = useState(false);
  const { periodo, pendiente } = periodoISRVigente();
  useAvisarPeriodoISR(periodo);
  const minimos = salariosMinimosDe(Number(periodo.slice(0, 4))).valores;
  // Bloque 2 (B4): el SBC no puede ser menor al salario mínimo diario de la zona.
  const minimoDiario = fronteraSbc ? minimos.frontera : minimos.general;
  const c = useResultadoEstable(useMemo(() => {
    const bruto = sueldo.mensual;
    if (!bruto) return { r: null, error: '' };
    return intentar(() => {
      const sbcEscrito = limpiarNumero(sbc);
      if (sbcEscrito && !minimo && Number.isFinite(Number(sbcEscrito)) && Number(sbcEscrito) > 0 && Number(sbcEscrito) < minimoDiario) {
        throw errorDeCampo(`SBC diario: es menor al salario mínimo diario (${fmtMx(minimoDiario)}).`, 'SBC bajo el mínimo', { min: minimoDiario });
      }
      const sbcUsado = sbcEscrito || String(sbcEstimado(bruto));
      return { ...calcularBrutoNeto2026({
        brutoMensual: bruto, ingresoGravableISR: bruto, seguridadSocial: 'imss', sbcDiario: sbcUsado, diasCotizados: '30',
        soloMinimo: minimo, periodo, empleadorUnico: true,
      }), sbcUsado };
    });
  }, [sueldo.mensual, sbc, minimo, minimoDiario, periodo]));
  const { r } = c;
  const sbcUsado = r?.sbcUsado || '';
  const m = marcador(c, {
    sbcMinimo: { coincide: es('SBC bajo el mínimo'), armar: () => ({ error: `Tu SBC no puede ser menor al salario mínimo diario: ${fmtMx(minimoDiario)}${fronteraSbc ? ' en la frontera norte' : ` (${fmtMx(minimos.frontera)} en la frontera norte)`}. Revisa tu recibo.`, accion: { texto: 'Ajustar al mínimo legal', onClick: () => setSbc(minimoDiario.toFixed(2)) } }) },
    sbc: { coincide: es('SBC diario'), armar: () => ({ error: 'Escribe tu SBC diario con números (por ejemplo 700.50) o déjalo vacío para estimarlo.', accion: { texto: 'Estimarlo por mí', onClick: () => setSbc('') } }) },
    sueldo: { coincide: es('Percepciones brutas del mes', 'Ingreso gravable para ISR', 'Sueldo'), armar: () => ({ error: 'Escribe tu sueldo con números, por ejemplo 20,000.' }) },
  });
  useEventoResultado('bruto_neto', Boolean(c.fresco), limpiarNumero(sbc) ? 'sbc_propio' : 'sbc_estimado');
  if (detallado && ModoDetallado) return <Contenedor>
    <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setDetallado(false)}>← Volver al cálculo rápido</button></p>
    <ModoDetallado />
  </Contenedor>;
  return <Contenedor>
    <Formulario>
      <CampoSueldo sueldo={sueldo} opciones={['quincena', 'mes']} placeholder="20,000" error={m.campo('sueldo').error} />
      <MensajeError error={m.general} />
      <MasOpciones texto="¿Conoces tu salario base de cotización (SBC)? Más opciones">
        <CampoDinero label="Salario base de cotización diario (viene en tu recibo o en tu alta del IMSS)" placeholder={sueldo.mensual ? String(sbcEstimadoSeguro(sueldo.mensual)) : '700'} value={sbc} onChange={setSbc} ayuda="Si lo dejas vacío, lo estimamos con las prestaciones mínimas de ley." {...(m.campo('sbcMinimo').error ? m.campo('sbcMinimo') : m.campo('sbc'))} />
        <Casilla checked={fronteraSbc} onChange={setFronteraSbc}>Trabajo en la zona libre de la frontera norte</Casilla>
        <Casilla checked={minimo} onChange={setMinimo}>Solo gano el salario mínimo</Casilla>
      </MasOpciones>
      {ModoDetallado && <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setDetallado(true)}>¿Trabajas en gobierno o SEP (ISSSTE)?</button></p>}
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="bruto-neto" avisoValores={pendiente ? nombreMes(periodo) : null}
      etiqueta="Te llegan al mes aproximadamente"
      monto={fmtMx(r.netoDespuesISRSeguridadSocial)}
      linea={`De ${fmtMx(r.bruto)} se descuentan ${fmtMx(r.retenido)} de ISR y ${fmtMx(r.cuotaObrera)} de IMSS.`}
      secundarios={[['Sueldo bruto', fmtMx(r.bruto)], ['ISR', `− ${fmtMx(r.retenido)}`], ['IMSS', `− ${fmtMx(r.cuotaObrera)}`], ['Te llega (neto)', fmtMx(r.netoDespuesISRSeguridadSocial)]]}
      detalle={<ul>
        <li>ISR con la tabla mensual del SAT y el subsidio al empleo de {nombreMes(periodo)}, cuando aplica.</li>
        <li>IMSS: 2.375% de tu salario base de cotización por 30 días, más 0.40% de lo que pase de 3 UMA diarias.</li>
        <li>Salario base de cotización {limpiarNumero(sbc) ? 'que escribiste' : `estimado: sueldo diario × ${FACTOR_INTEGRACION_MINIMO.toFixed(4)} (aguinaldo de 15 días y prima vacacional de ley)`}: {fmtMx(Number(sbcUsado))} diarios.</li>
        <li>No incluye Infonavit, Fonacot, préstamos ni otros descuentos de tu recibo.</li>
      </ul>}
      siguiente={{ texto: 'Haz tu presupuesto con este sueldo neto', href: '/finanzas/presupuesto' }}
      compartir={`Según MiLana, de mi sueldo me llegan unos ${fmtMx(r.netoDespuesISRSeguridadSocial)} al mes después de ISR e IMSS.`}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}
function sbcEstimadoSeguro(sueldo) { try { return sbcEstimado(sueldo.mensual); } catch { return ''; } }

// ─── RESICO ──────────────────────────────────────────────────────────────────
export function CalcRESICODirecta() {
  const [ingreso, setIngreso] = useState('');
  const c = useResultadoEstable(useMemo(() => limpiarNumero(ingreso) ? intentar(() => calcularRESICO({ ingresoMensual: limpiarNumero(ingreso) })) : { r: null, error: '' }, [ingreso]));
  const { r } = c;
  useEventoResultado('resico', Boolean(c.fresco), 'mensual');
  return <Contenedor>
    <Formulario>
      <CampoDinero name="ingreso" label="Lo que cobraste este mes, sin IVA" placeholder="40,000" value={ingreso} onChange={setIngreso} ayuda="Solo lo que ya te pagaron y facturaste."
        error={c.error ? 'Escribe lo que cobraste con números, por ejemplo 40,000.' : ''} />
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="resico"
      etiqueta="Pagas de ISR este mes"
      monto={fmtMx(r.isr)}
      linea={`Es el ${r.tasa.toFixed(2)}% de lo que cobraste. Te quedan ${fmtMx(r.neto)} antes de IVA y retenciones.`}
      detalle={<ul>
        <li>Tabla mensual del RESICO (Ley del ISR, artículo 113-E): 1% hasta $25,000; 1.10% hasta $50,000; 1.50% hasta $83,333.33; 2% hasta $208,333.33 y 2.50% arriba de eso.</li>
        <li>Si le facturas a una empresa (persona moral), te retiene 1.25% de ISR y lo restas de este pago (artículo 113-J).</li>
        <li>Solo para personas que ganan hasta $3.5 millones al año. El IVA se calcula aparte.</li>
      </ul>}
      siguiente={{ texto: 'Aparta cada mes para tus impuestos y tu presupuesto', href: '/finanzas/presupuesto' }}
      compartir={`Según MiLana, en RESICO pago unos ${fmtMx(r.isr)} de ISR este mes.`}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}

// ─── PTU ─────────────────────────────────────────────────────────────────────
export function CalcPTUDirecta() {
  const [renta, setRenta] = useState('');
  const c = useResultadoEstable(useMemo(() => limpiarNumero(renta) ? intentar(() => calcularPTUTotal({ rentaGravable: limpiarNumero(renta) })) : { r: null, error: '' }, [renta]));
  const { r } = c;
  useEventoResultado('ptu', Boolean(c.fresco), 'total_empresa');
  return <Contenedor>
    <Formulario>
      <CampoDinero name="renta" label="Utilidad de la empresa para PTU (renta gravable del año)" placeholder="5,000,000" value={renta} onChange={setRenta} ayuda="Viene en la declaración anual de la empresa. Tu área de nómina te la puede dar."
        error={c.error ? 'Escribe la utilidad con números, por ejemplo 5,000,000.' : ''} />
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="ptu"
      etiqueta="La empresa reparte entre todos"
      monto={fmtMx(r.repartoTotal)}
      linea="Es el 10% de la utilidad. Tu parte depende de tus días trabajados y tu sueldo, comparados con los de toda la plantilla."
      detalle={<ul>
        <li>La mitad se reparte por días trabajados y la otra mitad según el sueldo de cada persona (artículo 123).</li>
        <li>Tu parte tiene un tope: 3 meses de sueldo o el promedio de lo que recibiste en los últimos 3 años, lo que te convenga más (artículo 127).</li>
        <li>Se paga dentro de los 60 días después de la fecha en que la empresa debe pagar su impuesto anual (Ley Federal del Trabajo, artículo 122).</li>
      </ul>}
      siguiente={{ texto: 'Decide qué harás con tu PTU antes de recibirla', href: '/finanzas/ahorro' }}
      compartir={`Según MiLana, la PTU total a repartir en mi empresa sería de ${fmtMx(r.repartoTotal)}.`}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}

// ─── Vacaciones ──────────────────────────────────────────────────────────────
export function CalcVacacionesDirecta({ modoGobierno: ModoGobierno }) {
  const [anios, setAnios] = useState('');
  const sueldo = useSueldo();
  const [prima, setPrima] = useState('25');
  const [gobierno, setGobierno] = useState(false);
  const c = useResultadoEstable(useMemo(() => String(anios).trim()
    ? intentar(() => calcularVacaciones({ anios: limpiarNumero(anios), sueldoMensual: sueldo.mensual, primaPct: prima || '25' }))
    : { r: null, error: '' }, [anios, sueldo, prima]));
  const { r } = c;
  const m = marcador(c, {
    anios: { coincide: es('Años cumplidos'), armar: () => ({ error: 'Escribe tus años cumplidos con números. Si llevas menos de un año, escribe 0.' }) },
    prima: { coincide: es('Prima vacacional'), armar: () => ({ error: 'Escribe 25% o más. La ley pide al menos 25%.', accion: { texto: 'Usar 25% (ley)', onClick: () => setPrima('25') } }) },
    sueldo: { coincide: es('Sueldo mensual'), armar: () => ({ error: 'Escribe tu sueldo con números, por ejemplo 18,000, o déjalo vacío.' }) },
  });
  useEventoResultado('vacaciones', Boolean(c.fresco), c.fresco?.dias === 0 ? 'menos_de_un_anio' : c.fresco?.total > 0 ? 'con_sueldo' : 'solo_dias');
  if (gobierno && ModoGobierno) return <Contenedor>
    <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setGobierno(false)}>← Volver al cálculo para empresa privada</button></p>
    <ModoGobierno />
  </Contenedor>;
  return <Contenedor>
    <Formulario>
      <CampoNumero name="anios" label="¿Cuántos años cumplidos llevas en tu trabajo?" placeholder="3" value={anios} onChange={setAnios} ayuda="Si llevas menos de un año, escribe 0." {...m.campo('anios')} />
      <CampoSueldo sueldo={sueldo} label="Lo que te pagan (opcional, para saber cuánto te toca)" placeholder="18,000" error={m.campo('sueldo').error} />
      <MensajeError error={m.general} />
      <MasOpciones texto="¿Tu prima vacacional es mayor a 25%?">
        <CampoNumero label="Prima vacacional" sufijo="%" value={prima} onChange={setPrima} ayuda="La ley pide al menos 25%." {...m.campo('prima')} />
        <RestablecerLey onClick={() => setPrima('25')} />
      </MasOpciones>
      {ModoGobierno && <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setGobierno(true)}>¿Trabajas en gobierno o SEP?</button></p>}
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && (r.dias === 0
      ? <div className="rc-veredicto rc-veredicto-bien" data-menos-de-un-anio>
        <p><strong>Todavía no te tocan vacaciones.</strong> Se ganan al cumplir el primer año de trabajo: ese día te tocan 12 días de descanso pagados, más la prima vacacional de por lo menos 25% (artículos 76 y 80 de la Ley Federal del Trabajo).</p>
        <p>Si dejas el trabajo antes de cumplir el año, tienes derecho a una parte proporcional por el tiempo que trabajaste (artículo 79). <a href="/calculadoras/finiquito">Calcúlala en Finiquito</a>.</p>
      </div>
      : <ResultadoClaro calculadora="vacaciones"
        etiqueta="Te tocan al año"
        monto={`${r.dias} días`}
        linea={r.total > 0 ? `Te pagan ${fmtMx(r.pagoDias)} por esos días más ${fmtMx(r.primaVacacional)} de prima vacacional: ${fmtMx(r.total)} en total.` : 'Escribe tu sueldo para ver cuánto te pagan con la prima vacacional.'}
        detalle={<ul>
          <li>Ley Federal del Trabajo, artículo 76 (reforma de 2023): 12 días el primer año y 2 más cada año hasta 20; desde el sexto año, 2 más cada 5 años.</li>
          <li>Prima vacacional: al menos 25% de lo que te pagan por esos días (artículo 80).</li>
          <li>Año 1: 12 · Año 2: 14 · Año 3: 16 · Año 4: 18 · Año 5: 20 · Años 6–10: 22 · Años 11–15: 24 · Años 16–20: 26.</li>
        </ul>}
        siguiente={{ texto: 'Si vas a dejar tu trabajo, calcula tu finiquito', href: '/calculadoras/finiquito' }}
        compartir={`Según MiLana, me tocan ${r.dias} días de vacaciones al año.`}
        reclamo="general"
        actualizado={ACT} />)}</ResultadoEstable>
  </Contenedor>;
}

// ─── Crédito Infonavit ───────────────────────────────────────────────────────
const TASA_REFERENCIA_INFONAVIT = '10.45';
export function CalcInfonavitDirecta() {
  const [monto, setMonto] = useState('');
  const [tasa, setTasa] = useState(TASA_REFERENCIA_INFONAVIT);
  const [plazo, setPlazo] = useState('20');
  const c = useResultadoEstable(useMemo(() => limpiarNumero(monto) ? intentar(() => calcularCredito({ monto: limpiarNumero(monto), tasaAnual: tasa, plazoAnios: plazo })) : { r: null, error: '' }, [monto, tasa, plazo]));
  const { r } = c;
  const m = marcador(c, {
    monto: { coincide: es('Monto del crédito'), armar: () => ({ error: 'Escribe cuánto te prestan con números, por ejemplo 800,000.' }) },
    tasa: { coincide: es('Tasa anual'), armar: () => ({
      error: String(tasa).trim() ? 'Escribe una tasa anual de 0% a 100%, por ejemplo 10.45.' : 'Ingresa la tasa anual de interés (ej. 10.45%).',
      accion: { texto: `Usar ${TASA_REFERENCIA_INFONAVIT}% (referencia)`, onClick: () => setTasa(TASA_REFERENCIA_INFONAVIT) },
    }) },
    plazo: { coincide: es('Plazo'), armar: () => ({ error: 'Escribe el plazo en años, por ejemplo 20.', accion: { texto: 'Usar 20 años', onClick: () => setPlazo('20') } }) },
  });
  useEventoResultado('infonavit', Boolean(c.fresco), `plazo_${Math.floor(Number(plazo) || 0)}`);
  return <Contenedor>
    <Formulario>
      <CampoDinero name="monto" label="¿Cuánto te prestan?" placeholder="800,000" value={monto} onChange={setMonto} {...m.campo('monto')} />
      <MensajeError error={m.general} />
      <MasOpciones texto="Cambiar tasa (10.45%) o plazo (20 años)">
        <CampoNumero label="Tasa de interés anual" sufijo="%" value={tasa} onChange={setTasa} ayuda="Revisa la tuya en tu contrato o en Mi Cuenta Infonavit." {...m.campo('tasa')} />
        <CampoNumero label="Plazo" sufijo="años" value={plazo} onChange={setPlazo} {...m.campo('plazo')} />
      </MasOpciones>
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="infonavit"
      etiqueta="Pagarías al mes aproximadamente"
      monto={fmtMx(r.pagoMensual)}
      linea={`En ${r.plazo} años pagarías ${fmtMx(r.totalPagado)}: ${fmtMx(r.totalIntereses)} son intereses.`}
      detalle={<>
        <p>Pago fijo de capital e intereses con tasa de {r.tasa}% anual. No incluye seguros ni cuotas de administración, y no es un cálculo oficial de Infonavit.</p>
        <div className="cc-tabla-caja"><table className="cc-tabla"><thead><tr><th>Año</th><th>Intereses</th><th>Capital</th><th>Debes</th></tr></thead>
          <tbody>{r.tablaAnual.map((f) => <tr key={f.anio}><td>{f.anio}</td><td>{fmtMx(f.interes)}</td><td>{fmtMx(f.capital)}</td><td>{fmtMx(f.saldo)}</td></tr>)}</tbody></table></div>
      </>}
      siguiente={{ texto: 'Revisa si esta mensualidad cabe en tu presupuesto', href: '/finanzas/presupuesto' }}
      compartir={`Según MiLana, un crédito de ${fmtMx(r.monto)} me saldría en unos ${fmtMx(r.pagoMensual)} al mes.`}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}

// ─── Pensión IMSS (requisitos) ───────────────────────────────────────────────
export function CalcPensionDirecta() {
  const [edad, setEdad] = useState('');
  const [semanas, setSemanas] = useState('');
  const c = useResultadoEstable(useMemo(() => String(edad).trim() ? intentar(() => revisarPension({ edad: limpiarNumero(edad), semanas: limpiarNumero(semanas) })) : { r: null, error: '' }, [edad, semanas]));
  const { r } = c;
  const m = marcador(c, {
    edad: { coincide: es('Edad'), armar: () => ({ error: 'Escribe tu edad en años con números, por ejemplo 45.' }) },
    semanas: { coincide: es('Semanas cotizadas'), armar: () => ({ error: 'Escribe tus semanas cotizadas con números, por ejemplo 520, o déjalo vacío.' }) },
  });
  useEventoResultado('pension', Boolean(c.fresco), c.fresco ? (c.fresco.cumpleSemanas ? 'cumple_semanas' : 'faltan_semanas') : 'sin_resultado');
  return <Contenedor>
    <Formulario>
      <CampoNumero name="edad" label="¿Cuántos años tienes?" placeholder="45" value={edad} onChange={setEdad} {...m.campo('edad')} />
      <CampoNumero name="semanas" label="Semanas cotizadas en el IMSS" placeholder="520" value={semanas} onChange={setSemanas} ayuda="Vienen en tu constancia de semanas cotizadas (se descarga gratis en el sitio del IMSS)." {...m.campo('semanas')} />
      <MensajeError error={m.general} />
      <BotonVerResultado />
    </Formulario>
    <ResultadoEstable desactualizado={c.desactualizado}>{r && <ResultadoClaro calculadora="pension"
      etiqueta={r.cumpleSemanas ? 'Semanas cotizadas' : r.faltan === 1 ? 'Te falta' : 'Te faltan'}
      monto={r.cumpleSemanas ? 'Ya cumples' : r.faltan === 1 ? '1 semana' : `${r.faltan.toLocaleString('es-MX')} semanas`}
      linea={r.tipo === 'vejez' ? `Por edad ya puedes pedir pensión por vejez (65 años o más). En ${r.anio} se piden ${r.minimo.toLocaleString('es-MX')} semanas.`
        : r.tipo === 'cesantia' ? `Por edad ya puedes pedir pensión por cesantía (de 60 a 64 años). En ${r.anio} se piden ${r.minimo.toLocaleString('es-MX')} semanas.`
        : `Cumples 60 años en ${r.anioReclamo}; ese año se pedirán ${r.minimo.toLocaleString('es-MX')} semanas.`}
      detalle={<ul>
        <li>Las semanas que pide la ley suben cada año: {Array.from({ length: Math.max(0, 2031 - r.anio) }, (_, i) => r.anio + i).map((a) => `${a}: ${semanasMinimasPension(a).toLocaleString('es-MX')}`).concat('2031 en adelante: 1,000').join(' · ')}. Cuenta el año en que pides la pensión, no el de hoy.</li>
        {!r.cumpleSemanas && <li>Si sigues cotizando sin pausas (unas 52 semanas al año), podrías pensionarte hacia {r.anioPosible}. Es aproximado: una pausa sin cotizar lo retrasa.</li>}
        <li>Fuente: Ley del Seguro Social, artículos 154 y 162, y artículo Cuarto transitorio del decreto publicado en el Diario Oficial el 16 de diciembre de 2020.</li>
        <li>Esta revisión no calcula el monto de tu pensión: depende del saldo de tu AFORE y de tu sueldo promedio.</li>
        <li>Aplica a quienes empezaron a cotizar al IMSS desde julio de 1997. No aplica a ISSSTE.</li>
      </ul>}
      siguiente={{ texto: 'Mira cómo ahorrar más para tu retiro', href: '/finanzas/ahorro' }}
      compartir={r.cumpleSemanas ? 'Según MiLana, ya cumplo las semanas para pensionarme en el IMSS.' : `Según MiLana, me ${r.faltan === 1 ? 'falta 1 semana' : `faltan ${r.faltan} semanas`} para pensionarme en el IMSS.`}
      actualizado={ACT} />}</ResultadoEstable>
  </Contenedor>;
}
