import { useMemo, useState } from 'react';
import { calcularBrutoNeto2026, salariosMinimosDe } from '../lib/calculos-laborales-2026.mjs';
import { nombreMes, periodoISRVigente } from '../lib/calculos-revisados.mjs';
import { sbcEstimado, FACTOR_INTEGRACION_MINIMO } from '../lib/calculos-directos.mjs';
import { guardarIngresoTemporal } from '../lib/netIncomeHandoff.js';
import { CETES_REFERENCE } from '../data/cetes-reference.js';
import regulatoryData from '../data/regulatory-data.json';
import { SituationCard } from '../homeRoutes.jsx';
import './home-v5.css';

const fmtMXN = (n) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);

const fmtMXNExact = (n) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);

const PARAMS = regulatoryData.parametrosCompartidos?.valores || {};
// El salario mínimo de la portada cambia solo el 1 de enero, según el año del reloj (ver salariosMinimosDe).
const ANIO_HOY = new Date().getFullYear();
const MINIMOS_HOY = salariosMinimosDe(ANIO_HOY);
const SMG_2026 = MINIMOS_HOY.valores.general;
const ZFN_2026 = MINIMOS_HOY.valores.frontera;
const MINIMOS_AVISO = MINIMOS_HOY.anio === 2026 ? null : MINIMOS_HOY;
const MINIMOS_PROXIMO = salariosMinimosDe(ANIO_HOY + 1);
const SMG_ENERO = MINIMOS_PROXIMO.pendiente ? SMG_2026 : MINIMOS_PROXIMO.valores.general;
const ZFN_ENERO = MINIMOS_PROXIMO.pendiente ? ZFN_2026 : MINIMOS_PROXIMO.valores.frontera;
// Mes con el que calcula la vista rápida: el actual o, si faltan datos oficiales, el último completo.
const PERIODO_HOY = periodoISRVigente();
const MINIMOS_CALCULO = salariosMinimosDe(Number(PERIODO_HOY.periodo.slice(0, 4)));
const UMA_2026 = PARAMS.UMA_DIARIA?.valor ?? 117.31;
const CETES_28 = CETES_REFERENCE.products.find((p) => p.id === 'cetes-28') || CETES_REFERENCE.products[0];
const CETES_364 = CETES_REFERENCE.products.find((p) => p.id === 'cetes-364') || CETES_REFERENCE.products[3];

const INDICADORES_HOY = [
  {
    id: 'smg',
    etiqueta: 'Salario mínimo',
    valor: `$${SMG_2026.toFixed(2)}/día`,
    fuente: `CONASAMI / DOF ${MINIMOS_HOY.anio}`,
    url: MINIMOS_AVISO ? '/economia' : (PARAMS.SALARIO_MINIMO_GENERAL?.sources?.[0]?.url || '/economia'),
    fecha: MINIMOS_AVISO ? `${MINIMOS_HOY.anio}-01-01` : (PARAMS.SALARIO_MINIMO_GENERAL?.verifiedAt || '2026-09-14'),
    explicacion: 'Base mínima legal en la Zona General. Sirve para revisar nómina, aguinaldo y topes exentos.',
  },
  {
    id: 'zfn',
    etiqueta: 'Frontera Norte',
    valor: `$${ZFN_2026.toFixed(2)}/día`,
    fuente: `CONASAMI / DOF ${MINIMOS_HOY.anio}`,
    url: MINIMOS_AVISO ? '/economia' : (PARAMS.SALARIO_MINIMO_FRONTERA?.sources?.[0]?.url || '/economia'),
    fecha: MINIMOS_AVISO ? `${MINIMOS_HOY.anio}-01-01` : (PARAMS.SALARIO_MINIMO_FRONTERA?.verifiedAt || '2026-09-14'),
    explicacion: 'Salario mínimo vigente en municipios de la Zona Libre de la Frontera Norte.',
  },
  {
    id: 'uma',
    etiqueta: 'UMA 2026',
    valor: `$${UMA_2026.toFixed(2)}`,
    fuente: 'INEGI (vigente 01/02/2026)',
    url: PARAMS.UMA_DIARIA?.sources?.[0]?.url || '/economia',
    fecha: PARAMS.UMA_DIARIA?.verifiedAt || '2026-09-14',
    explicacion: 'Define montos exentos de aguinaldo (30 UMAs), prima vacacional (15 UMAs), PTU y tope IMSS.',
  },
  {
    id: 'cetes28',
    etiqueta: 'CETES 28 días',
    valor: `${CETES_28.grossAnnualRatePct.toFixed(2)}%`,
    fuente: CETES_REFERENCE.sourceLabel,
    url: CETES_REFERENCE.sourceUrl,
    fecha: CETES_REFERENCE.checkedAt,
    explicacion: 'Tasa bruta anual indicativa a 1 mes publicada por cetesdirecto (antes de ISR).',
  },
  {
    id: 'cetes364',
    etiqueta: 'CETES 1 año',
    valor: `${CETES_364.grossAnnualRatePct.toFixed(2)}%`,
    fuente: CETES_REFERENCE.sourceLabel,
    url: CETES_REFERENCE.sourceUrl,
    fecha: CETES_REFERENCE.checkedAt,
    explicacion: 'Referencia de tasa fija anual gubernamental para comparar contra bancos y SOFIPOS.',
  },
];

const ACCESOS_URGENTES = [
  { titulo: 'Voy a cobrar aguinaldo', sub: 'Cuánto te toca y qué parte no paga ISR', href: '/calculadoras/aguinaldo', calcId: 'aguinaldo', temporada: true },
  { titulo: 'Me despidieron', sub: 'Liquidación: 3 meses, prima y proporcionales', href: '/calculadoras/liquidacion', calcId: 'liquidacion' },
  { titulo: 'Renuncié o terminó mi trabajo', sub: 'Finiquito exacto antes de firmar', href: '/calculadoras/finiquito', calcId: 'finiquito' },
  { titulo: '¿Cuánto me llega de sueldo?', sub: 'Bruto a neto con IMSS o ISSSTE 2026', href: '/calculadoras/bruto-a-neto', calcId: 'bruto-neto' },
  { titulo: 'Vacaciones y prima vacacional', sub: 'Días por ley (Vacaciones Dignas) y pago', href: '/calculadoras/vacaciones', calcId: 'vacaciones' },
  { titulo: 'Trabajo por mi cuenta (RESICO)', sub: 'Cálculo mensual de ISR del 1% al 2.5%', href: '/calculadoras/resico', calcId: 'resico' },
];

const CALENDARIO_2026 = [
  { fecha: '1 Ene', titulo: 'Nuevo Salario Mínimo', desc: `Aplica SMG $${SMG_ENERO.toFixed(2)} y ZFN $${ZFN_ENERO.toFixed(2)} diarios.`, href: '/calculadoras/bruto-a-neto', cta: 'Revisar sueldo' },
  { fecha: '1 Feb', titulo: 'Actualización de UMA', desc: `Entra en vigor UMA $${UMA_2026.toFixed(2)} para topes exentos de ISR e IMSS.`, href: '/calculadoras/isr', cta: 'Calcular ISR' },
  { fecha: 'Abril', titulo: 'Declaración Anual SAT', desc: 'Personas físicas revisan saldo a favor y deducciones personales.', href: '/calculadoras/resico', cta: 'Ver impuestos' },
  { fecha: 'May–Jun', titulo: 'Reparto de utilidades (PTU)', desc: 'Límite 30 de mayo (empresas) y 29 de junio (patrón persona física).', href: '/calculadoras/ptu', cta: 'Estimar PTU' },
  { fecha: 'Antes 20 Dic', titulo: 'Pago de aguinaldo', desc: 'Mínimo 15 días de salario por año trabajado (Art. 87 LFT).', href: '/calculadoras/aguinaldo', cta: 'Calcular aguinaldo' },
];

const GLOSARIO_HUMANO = [
  {
    termino: 'ISR',
    corto: 'Impuesto federal que se descuenta de tu sueldo según una tabla progresiva por rangos.',
    profundo: 'En nómina se calcula con la tarifa mensual del Art. 96 de la LISR (Anexo 8 RMF 2026). Si ganas el salario mínimo, la ley impide retener ISR sobre ese mínimo.',
  },
  {
    termino: 'UMA',
    corto: `Unidad de referencia ($${UMA_2026.toFixed(2)} diarios en 2026) que define cuánto de tus prestaciones queda libre de impuestos.`,
    profundo: 'Por ejemplo, el aguinaldo está exento de ISR hasta 30 UMAs y la prima vacacional hasta 15 UMAs. La publica el INEGI cada enero y entra en vigor el 1 de febrero.',
  },
  {
    termino: 'RESICO',
    corto: 'Régimen fiscal para quienes trabajan por su cuenta y facturan hasta $3.5 millones al año, con tasas de 1% a 2.5%.',
    profundo: 'Aplica sobre ingresos efectivamente cobrados (sin deducciones para ISR). Conviene compararlo con Actividad Empresarial cuando tienes gastos deducibles altos.',
  },
  {
    termino: 'PTU',
    corto: 'Reparto del 10% de las utilidades fiscales de tu empresa entre quienes trabajaron al menos 60 días en el año.',
    profundo: 'Tiene tope legal de 3 meses de salario o el promedio de la PTU recibida en los últimos 3 años (lo que más beneficie al trabajador, Art. 127 LFT).',
  },
];

function abrirBuscadorOrbita() {
  if (typeof document === 'undefined') return;
  // Mismo disparador real que la lupa del encabezado Órbita; bajar al hub solo es el respaldo.
  const trigger = document.querySelector('[data-orbita-search-open]');
  if (trigger) {
    trigger.click();
    return;
  }
  const el = document.getElementById('calculadoras');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

export function SiteFooterV5({ anioTarifaISR = null }) {
  return (
    <footer className="site-footer ml-footer-v5">
      <div className="ml-v5-wrap footer-inner">
        <div className="ml-footer-top">
          <div>
            <h3>MiLana</h3>
            <p style={{ margin: '0 0 10px', color: '#CBD5E1', lineHeight: 1.5 }}>
              Dinero claro para decidir mejor. Calculadoras laborales, fiscales y de finanzas personales para México con alcance y fuentes oficiales visibles.
            </p>
            <p className="ml-v5-num" style={{ margin: 0, fontSize: '12px', color: '#94A3B8' }}>
              Parámetros: SMG {MINIMOS_HOY.anio} ${SMG_2026.toFixed(2)} · ZFN ${ZFN_2026.toFixed(2)} · UMA ${UMA_2026.toFixed(2)} · CETES 28d {CETES_28.grossAnnualRatePct.toFixed(2)}%
            </p>
          </div>
          <div>
            <h3>Herramientas</h3>
            <ul className="ml-footer-links">
              <li><a href="/calculadoras/bruto-a-neto">Sueldo bruto a neto</a></li>
              <li><a href="/calculadoras/aguinaldo">Aguinaldo 2026</a></li>
              <li><a href="/calculadoras/finiquito">Finiquito y liquidación</a></li>
              <li><a href="/invertir">Invertir y CETES</a></li>
              <li><a href="/carreras">Carreras y sueldos</a></li>
              <li><a href="/estados">Vivienda y empleo por estado</a></li>
            </ul>
          </div>
          <div>
            <h3>Transparencia</h3>
            <ul className="ml-footer-links" data-footer-links="1">
              <li><a href="/sobre">Sobre MiLana</a></li>
              <li><a href="/metodo">Método editorial y fuentes</a></li>
              <li><a href="/aprende">Guías y explicaciones</a></li>
              <li><a href="/financiamiento">Cómo nos financiamos</a></li>
              <li><a href="/contacto">Contacto</a></li>
              <li><a href="/privacidad">Política de privacidad</a></li>
            </ul>
          </div>
        </div>
        <div className="ml-footer-bottom">
          <span>Los cálculos son estimaciones informativas basadas en {anioTarifaISR ? `Anexo 8 RMF ${anioTarifaISR}` : 'tarifas del SAT'}, LFT, CONASAMI e INEGI. No sustituyen asesoría fiscal o laboral.</span>
          <span>MiLana © 2026 · Hecho en México</span>
        </div>
      </div>
    </footer>
  );
}

export default function HomeV5({
  calculadoras = [],
  calcMeta = {},
  situaciones = [],
  lecturas = [],
  onSelectCalculadora,
  onSelectSituacion,
}) {
  const [indicadorActivo, setIndicadorActivo] = useState(null);
  const [modoExpress, setModoExpress] = useState('neto'); // 'neto' | 'recibo'
  const [brutoTexto, setBrutoTexto] = useState('18000');
  const [regimen, setRegimen] = useState('imss');
  const [soloMinimo, setSoloMinimo] = useState(false);
  const [notaMinimo, setNotaMinimo] = useState('');
  const [hubTab, setHubTab] = useState('calculadoras'); // 'calculadoras' | 'momentos' | 'ecosistema'

  // Simulador rápido Sal de tu deuda
  const [deudaSaldo, setDeudaSaldo] = useState('25000');
  const [deudaTasa, setDeudaTasa] = useState('45');
  const [deudaPago, setDeudaPago] = useState('1800');

  const indicadorSeleccionado = INDICADORES_HOY.find((i) => i.id === indicadorActivo) || null;

  // M3 (2026-12): «salario mínimo» fija el sueldo al mínimo mensual vigente (general × 30 días) y se
  // desmarca sola si se escribe un sueldo mayor. El SBC exprés usa el factor de integración mínimo de ley,
  // igual que /calculadoras/bruto-a-neto, para que ambos den el mismo neto al centavo.
  const minimoMensual = Math.round(MINIMOS_CALCULO.valores.general * 30 * 100) / 100;
  const cambiarBruto = (texto) => {
    setBrutoTexto(texto);
    const valor = Number(String(texto).replace(/[^0-9.]/g, ''));
    if (soloMinimo && Number.isFinite(valor) && valor > minimoMensual + 0.005) {
      setSoloMinimo(false);
      setNotaMinimo(`Desmarcamos «salario mínimo» porque ${fmtMXNExact(valor)} es mayor que el mínimo mensual (${fmtMXNExact(minimoMensual)}).`);
    }
  };
  const cambiarMinimo = (marcado) => {
    setSoloMinimo(marcado);
    if (marcado) {
      setBrutoTexto(minimoMensual.toFixed(2));
      setNotaMinimo(`Usamos el salario mínimo general ${MINIMOS_CALCULO.anio}: ${fmtMXNExact(MINIMOS_CALCULO.valores.general)} diarios × 30 = ${fmtMXNExact(minimoMensual)} al mes.`);
    } else {
      setNotaMinimo('');
    }
  };

  const resultadoExpress = useMemo(() => {
    const bruto = Number(String(brutoTexto).replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(bruto) || bruto < 100 || bruto > 100000000) {
      return { error: 'Ingresa un sueldo mensual entre $100 y $100,000,000.' };
    }
    try {
      const data = calcularBrutoNeto2026({
        brutoMensual: Number(bruto.toFixed(2)),
        ingresoGravableISR: Number(bruto.toFixed(2)),
        sbcDiario: sbcEstimado(bruto),
        diasCotizados: 30,
        sueldoBasicoISSSTE: Number(bruto.toFixed(2)),
        seguridadSocial: regimen,
        soloMinimo: Boolean(soloMinimo),
        periodo: PERIODO_HOY.periodo,
        empleadorUnico: true,
      });
      return { data, error: null };
    } catch (err) {
      return { error: err?.message || 'Revisa el monto ingresado para calcular tu neto.' };
    }
  }, [brutoTexto, regimen, soloMinimo]);

  const resultadoDeuda = useMemo(() => {
    const saldo = Number(deudaSaldo);
    const tasaAnual = Number(deudaTasa);
    const pago = Number(deudaPago);
    // Bloque 2 (B5): con algún campo vacío o inválido se muestra un estado guía, nunca un hueco.
    const vacio = [deudaSaldo, deudaTasa, deudaPago].some((v) => String(v ?? '').trim() === '');
    if (vacio || !(saldo > 0) || !(pago > 0) || !(tasaAnual >= 0)) {
      return { guia: 'Completa saldo, tasa anual y pago mensual para ver tu tiempo real de pago.' };
    }
    const r = tasaAnual / 100 / 12;
    const interesMes1 = saldo * r;
    // Pago que liquida la deuda en 30 años (360 meses): el mínimo que se le pide a la persona.
    const MESES_MAXIMOS = 360;
    const pagoMinimo = Math.ceil(r === 0 ? saldo / MESES_MAXIMOS : (saldo * r) / (1 - (1 + r) ** -MESES_MAXIMOS));
    // +0.01 por redondeo: un pago igual al interés (p. ej. 60% anual sobre $30,000 = $1,500) nunca baja el capital.
    if (pago <= interesMes1 + 0.01) {
      return { alerta: `Con ${fmtMXNExact(pago)} al mes no cubres ni el interés del primer mes (${fmtMXNExact(interesMes1)}): con este pago la deuda no se liquida. Necesitas pagar al menos ${fmtMXNExact(pagoMinimo)} al mes.` };
    }
    const simular = (abono) => {
      let restante = saldo;
      let meses = 0;
      let intereses = 0;
      while (restante > 0.01 && meses < MESES_MAXIMOS) {
        const intMes = restante * r;
        const cap = Math.min(restante, abono - intMes);
        restante -= cap;
        intereses += intMes;
        meses += 1;
      }
      return { meses, intereses, total: saldo + intereses, liquidada: restante <= 0.01 };
    };
    const base = simular(pago);
    // Si a los 360 meses aún queda saldo, no es un resultado válido: se avisa en lugar de imprimir cifras truncas.
    if (!base.liquidada) {
      return { alerta: `Con este pago la deuda supera 30 años sin liquidarse. Necesitas pagar al menos ${fmtMXNExact(pagoMinimo)} al mes.` };
    }
    const acelerado = simular(pago + 500);
    return {
      alerta: null,
      base,
      ahorroExtra: Math.max(0, base.intereses - acelerado.intereses),
      mesesMenos: Math.max(0, base.meses - acelerado.meses),
    };
  }, [deudaSaldo, deudaTasa, deudaPago]);

  const navegarCalculadora = (e, id) => {
    if (typeof onSelectCalculadora === 'function') {
      e.preventDefault();
      onSelectCalculadora(id);
    }
  };

  const navegarSituacion = (e, slug) => {
    if (typeof onSelectSituacion === 'function') {
      e.preventDefault();
      onSelectSituacion(slug);
    }
  };

  const transferirNeto = (destino) => {
    const neto = resultadoExpress.data?.netoDespuesISRSeguridadSocial;
    if (neto) guardarIngresoTemporal(neto, destino);
    if (typeof window !== 'undefined') window.location.assign(destino);
  };

  return (
    <div className="ml-home-v5" data-home-v5="1">
      <main id="contenido-principal">
        {/* IMPORTANTE: <section className="hero"> sin atributos extra para compatibilidad exacta con scripts/prerender-home.mjs */}
        <section className="hero">
          <div className="ml-ticker" aria-label="Tu dinero hoy: indicadores oficiales 2026">
            <div className="ml-v5-wrap ml-ticker-inner">
              <span className="ml-ticker-label">
                <span className="ml-ticker-dot" aria-hidden="true" />
                Tu dinero hoy
              </span>
              {INDICADORES_HOY.map((ind) => (
                <button
                  key={ind.id}
                  type="button"
                  className="ml-ticker-chip ml-v5-num"
                  aria-expanded={indicadorActivo === ind.id}
                  onClick={() => setIndicadorActivo((prev) => (prev === ind.id ? null : ind.id))}
                >
                  <span>{ind.etiqueta}:</span>
                  <strong>{ind.valor}</strong>
                </button>
              ))}
            </div>
            {indicadorSeleccionado && (
              <div className="ml-ticker-detail">
                <div className="ml-v5-wrap ml-ticker-detail-row">
                  <span>
                    <strong>{indicadorSeleccionado.etiqueta} ({indicadorSeleccionado.valor}):</strong>{' '}
                    {indicadorSeleccionado.explicacion}
                  </span>
                  <span>
                    Verificado {indicadorSeleccionado.fecha} ·{' '}
                    <a href={indicadorSeleccionado.url} target="_blank" rel="noopener noreferrer">
                      {indicadorSeleccionado.fuente}
                    </a>
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="ml-v5-wrap ml-hero-body">
            <div>
              <span className="ml-kicker">Gratis · Sin registro · Datos oficiales 2026</span>
              <h1>Calcula y entiende tu lana con cifras oficiales de México</h1>
              <p className="ml-hero-sub">
                Elige tu situación laboral o prueba tu sueldo neto en segundos. Cada resultado explica qué significa y de qué ley salió.
              </p>

              <button
                type="button"
                className="ml-search-trigger orb-home-search"
                onClick={abrirBuscadorOrbita}
              >
                <span>Buscar: aguinaldo, despido, CETES, sueldo en tu estado...</span>
                <span className="ml-search-badge">Buscar</span>
              </button>

              <p className="ml-quick-title">¿Qué estás viviendo hoy?</p>
              <div className="ml-quick-grid">
                {ACCESOS_URGENTES.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="ml-quick-card"
                    onClick={(e) => navegarCalculadora(e, item.calcId)}
                  >
                    <span className="ml-quick-card-top">
                      <strong>{item.titulo}</strong>
                      {item.temporada && <span className="ml-tag-season">Temporada</span>}
                    </span>
                    <span>{item.sub}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="ml-express" aria-label="Calculadora rápida de sueldo neto y recibo de nómina">
              <div className="ml-express-tabs" role="tablist" aria-label="Modo de cálculo rápido">
                <button
                  type="button"
                  role="tab"
                  className="ml-express-tab"
                  aria-selected={modoExpress === 'neto'}
                  onClick={() => setModoExpress('neto')}
                >
                  Sueldo bruto a neto
                </button>
                <button
                  type="button"
                  role="tab"
                  className="ml-express-tab"
                  aria-selected={modoExpress === 'recibo'}
                  onClick={() => setModoExpress('recibo')}
                >
                  Explícame mi recibo
                </button>
              </div>

              <div className="ml-express-controls">
                <div className="ml-field">
                  <label htmlFor="ml-bruto-express">Sueldo mensual bruto (antes de descuentos)</label>
                  <div className="ml-input-money">
                    <span>$</span>
                    <input
                      id="ml-bruto-express"
                      type="text"
                      inputMode="decimal"
                      value={brutoTexto}
                      onChange={(e) => cambiarBruto(e.target.value)}
                      placeholder="18000"
                    />
                  </div>
                </div>
                <div className="ml-field">
                  <label>Seguridad social</label>
                  <div className="ml-seg-toggle" role="group" aria-label="Régimen de seguridad social">
                    <button
                      type="button"
                      aria-pressed={regimen === 'imss'}
                      onClick={() => setRegimen('imss')}
                    >
                      IMSS
                    </button>
                    <button
                      type="button"
                      aria-pressed={regimen === 'issste'}
                      onClick={() => setRegimen('issste')}
                    >
                      ISSSTE
                    </button>
                  </div>
                </div>
              </div>

              <label className="ml-min-check">
                <input
                  type="checkbox"
                  checked={soloMinimo}
                  onChange={(e) => cambiarMinimo(e.target.checked)}
                />
                <span>Gano únicamente el salario mínimo general</span>
              </label>
              {notaMinimo && <p className="ml-min-nota" role="status">{notaMinimo}</p>}

              <div className="ml-express-result">
                {resultadoExpress.error ? (
                  <p style={{ margin: 0, fontSize: '13.5px', color: '#991B1B' }}>{resultadoExpress.error}</p>
                ) : modoExpress === 'neto' ? (
                  <>
                    <div className="ml-result-top">
                      <span className="ml-result-label">Te llegarían libres al mes (estimado)</span>
                      <span className="ml-result-big ml-v5-num">
                        {fmtMXNExact(resultadoExpress.data.netoDespuesISRSeguridadSocial)}
                      </span>
                    </div>
                    <div className="ml-result-pills ml-v5-num">
                      <div className="ml-result-pill">
                        <small>ISR retenido</small>
                        <strong>-{fmtMXNExact(resultadoExpress.data.retenido)}</strong>
                      </div>
                      <div className="ml-result-pill">
                        <small>Cuota {regimen.toUpperCase()}</small>
                        <strong>-{fmtMXNExact(resultadoExpress.data.cuotaSeguridadSocial)}</strong>
                      </div>
                      <div className="ml-result-pill">
                        <small>Quincena aprox.</small>
                        <strong>{fmtMXNExact(resultadoExpress.data.netoDespuesISRSeguridadSocial / 2)}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="ml-result-label">Así se lee tu recibo mensual línea por línea</span>
                    <ul className="ml-receipt-list ml-v5-num">
                      <li className="ml-receipt-row">
                        <div>
                          <strong>Sueldo bruto</strong>
                          <small>Lo pactado en tu contrato antes de retenciones.</small>
                        </div>
                        <strong>{fmtMXNExact(resultadoExpress.data.bruto)}</strong>
                      </li>
                      <li className="ml-receipt-row">
                        <div>
                          <strong>ISR retenido {resultadoExpress.data.subsidio > 0 ? '(con subsidio)' : ''}</strong>
                          <small>Impuesto federal con la tabla mensual de {nombreMes(PERIODO_HOY.periodo)} (Art. 96 LISR){PERIODO_HOY.pendiente ? ', el último mes con datos oficiales completos' : ''}.</small>
                        </div>
                        <strong>-{fmtMXNExact(resultadoExpress.data.retenido)}</strong>
                      </li>
                      <li className="ml-receipt-row">
                        <div>
                          <strong>Cuota obrera {regimen.toUpperCase()}</strong>
                          <small>Tu aportación obligatoria a salud, cesantía y prestaciones.</small>
                        </div>
                        <strong>-{fmtMXNExact(resultadoExpress.data.cuotaSeguridadSocial)}</strong>
                      </li>
                      <li className="ml-receipt-row">
                        <div>
                          <strong>Neto estimado a depositar</strong>
                          <small>No incluye Infonavit, Fonacot, caja de ahorro ni vales.</small>
                        </div>
                        <strong>{fmtMXNExact(resultadoExpress.data.netoDespuesISRSeguridadSocial)}</strong>
                      </li>
                    </ul>
                  </>
                )}

                <div className="ml-express-actions">
                  <button
                    type="button"
                    className="ml-btn ml-btn-primary"
                    onClick={() => transferirNeto('/finanzas/presupuesto')}
                  >
                    Armar presupuesto con este neto →
                  </button>
                  <a
                    href="/calculadoras/bruto-a-neto"
                    className="ml-btn ml-btn-ghost"
                    onClick={(e) => navegarCalculadora(e, 'bruto-neto')}
                  >
                    Ajustar SBC y detalle legal
                  </a>
                </div>

                <p className="ml-assumption">
                  Supuesto exprés: empleador único, 30 días cotizados y SBC estimado con el factor de integración mínimo de ley ({FACTOR_INTEGRACION_MINIMO.toFixed(4)}: aguinaldo de 15 días y prima vacacional de 25%). Para prestaciones superiores a la ley usa la calculadora completa.
                </p>
              </div>
            </div>
          </div>
        </section>

        <SituationCard />

        {/* HUB UNIFICADO SIN REPETICIONES (conserva id="calculadoras" e id="situaciones") */}
        <section className="ml-band" id="calculadoras">
          <div className="ml-v5-wrap">
            <div className="ml-band-head">
              <div>
                <h2>Todas las herramientas y rutas en un solo lugar</h2>
                <p>Cambia de vista sin desplazarte por secciones repetidas.</p>
              </div>
              <div className="ml-hub-tabs" role="tablist" aria-label="Explorar MiLana">
                <button
                  type="button"
                  role="tab"
                  className="ml-hub-tab"
                  aria-selected={hubTab === 'calculadoras'}
                  onClick={() => setHubTab('calculadoras')}
                >
                  Las 10 calculadoras
                </button>
                <button
                  type="button"
                  role="tab"
                  className="ml-hub-tab"
                  aria-selected={hubTab === 'momentos'}
                  onClick={() => setHubTab('momentos')}
                >
                  Rutas por momento de vida
                </button>
                <button
                  type="button"
                  role="tab"
                  className="ml-hub-tab"
                  aria-selected={hubTab === 'ecosistema'}
                  onClick={() => setHubTab('ecosistema')}
                >
                  Inversión, carreras y estados
                </button>
              </div>
            </div>

            <div className="ml-grid-3" role="tabpanel" hidden={hubTab !== 'calculadoras'}>
              {calculadoras.map((calc) => {
                const meta = calcMeta[calc.id] || {};
                const slug = calc.slug || (calc.id === 'bruto-neto' ? 'bruto-a-neto' : calc.id === 'pension' ? 'pension-imss' : calc.id);
                return (
                  <a
                    key={calc.id}
                    href={`/calculadoras/${slug}`}
                    className="ml-card"
                    data-home-calc={calc.id}
                    onClick={(e) => navegarCalculadora(e, calc.id)}
                  >
                    <span className="ml-card-meta">{meta.tag || 'Calculadora 2026'}</span>
                    <h3>{calc.nombre}</h3>
                    <p>{calc.desc}</p>
                    <span className="ml-card-link">Abrir calculadora →</span>
                  </a>
                );
              })}
            </div>

            <div id="situaciones" className="ml-grid-3" role="tabpanel" hidden={hubTab !== 'momentos'}>
              {situaciones.map((sit, idx) => (
                <a
                  key={sit.slug}
                  href={`/situaciones/${sit.slug}`}
                  className="ml-card"
                  onClick={(e) => navegarSituacion(e, sit.slug)}
                >
                  <span className="ml-card-meta">Ruta 0{idx + 1}</span>
                  <h3>{sit.titulo}</h3>
                  <p>{sit.resumen || sit.descripcion}</p>
                  <span className="ml-card-link">Seguir ruta paso a paso →</span>
                </a>
              ))}
              <a href="/finanzas/mi-situacion" className="ml-card">
                <span className="ml-card-meta">Diagnóstico guiado</span>
                <h3>Revisar mi situación financiera completa</h3>
                <p>Cruza tus ingresos, gastos, fondo de emergencia y deudas con reglas visibles.</p>
                <span className="ml-card-link">Ir a Mi situación →</span>
              </a>
            </div>

            <div className="ml-grid-3" role="tabpanel" hidden={hubTab !== 'ecosistema'}>
              <a href="/invertir" className="ml-card">
                <span className="ml-card-meta">Inversión · CETES {CETES_28.grossAnnualRatePct.toFixed(2)}%</span>
                <h3>Invertir y comparar instrumentos</h3>
                <p>Tabla oficial de CETES, fondos CNBV, riesgos reales y escenarios de ahorro.</p>
                <span className="ml-card-link">Explorar inversión →</span>
              </a>
              <a href="/finanzas" className="ml-card">
                <span className="ml-card-meta">Finanzas personales</span>
                <h3>Presupuesto, ahorro y vivienda</h3>
                <p>Organiza lo que te queda libre después de impuestos y planea metas concretas.</p>
                <span className="ml-card-link">Ir a Finanzas →</span>
              </a>
              <a href="/carreras" className="ml-card">
                <span className="ml-card-meta">Mercado laboral</span>
                <h3>Carreras y ocupaciones</h3>
                <p>Cuánto gana cada profesión en México y cómo se compara antes de elegir o cambiar.</p>
                <span className="ml-card-link">Comparar carreras →</span>
              </a>
              <a href="/estados" className="ml-card">
                <span className="ml-card-meta">32 entidades</span>
                <h3>Sueldos y vivienda por estado</h3>
                <p>Revisa ingresos, costo de vivienda y empleo formal en cada estado del país.</p>
                <span className="ml-card-link">Ver estados →</span>
              </a>
              <a href="/economia" className="ml-card">
                <span className="ml-card-meta">Datos oficiales</span>
                <h3>Economía en español claro</h3>
                <p>Inflación, tasas de referencia e indicadores explicados por cómo cambian tu bolsillo.</p>
                <span className="ml-card-link">Ver indicadores →</span>
              </a>
              <a href="/calculadoras/pension-imss" className="ml-card" onClick={(e) => navegarCalculadora(e, 'pension')}>
                <span className="ml-card-meta">Retiro y Afore</span>
                <h3>Pensión IMSS Ley 97 y retiro</h3>
                <p>Semanas cotizadas 2026, requisitos vigentes y proyección de ahorro para el retiro.</p>
                <span className="ml-card-link">Revisar pensión →</span>
              </a>
            </div>
          </div>
        </section>

        {/* ECOSISTEMA PRÁCTICO: CALENDARIO FINANCIERO 2026 + SAL DE TU DEUDA */}
        <section className="ml-band ml-band--alt">
          <div className="ml-v5-wrap ml-grid-2">
            <div>
              <div className="ml-band-head" style={{ marginBottom: '14px' }}>
                <div>
                  <h2>Calendario financiero de México 2026</h2>
                  <p>Fechas clave que mueven tu nómina, tus prestaciones y tus impuestos.</p>
                </div>
              </div>
              <div className="ml-cal-list">
                {CALENDARIO_2026.map((ev) => (
                  <div key={ev.titulo} className="ml-cal-item">
                    <span className="ml-cal-date">{ev.fecha}</span>
                    <div>
                      <strong style={{ display: 'block', fontSize: '14.5px', color: '#13263B' }}>{ev.titulo}</strong>
                      <span style={{ fontSize: '13px', color: '#4B5A69' }}>{ev.desc}</span>
                    </div>
                    <a href={ev.href} className="ml-btn ml-btn-ghost">{ev.cta}</a>
                  </div>
                ))}
              </div>
            </div>

            <div className="ml-card" style={{ padding: '20px' }}>
              <span className="ml-card-meta">Simulador rápido · Deudas</span>
              <h2 style={{ margin: '2px 0 4px', fontFamily: '"Newsreader", Georgia, serif', fontSize: '26px', color: '#13263B' }}>
                Sal de tu deuda: costo real
              </h2>
              <p>Descubre cuántos meses y cuánto interés terminas pagando si solo das el pago habitual.</p>

              <div className="ml-debt-grid">
                <div className="ml-field">
                  <label htmlFor="ml-d-saldo">Deuda actual ($)</label>
                  <input id="ml-d-saldo" type="number" min="100" value={deudaSaldo} onChange={(e) => setDeudaSaldo(e.target.value)} />
                </div>
                <div className="ml-field">
                  <label htmlFor="ml-d-tasa">Tasa anual (%)</label>
                  <input id="ml-d-tasa" type="number" min="0" max="300" value={deudaTasa} onChange={(e) => setDeudaTasa(e.target.value)} />
                </div>
                <div className="ml-field">
                  <label htmlFor="ml-d-pago">Pago mensual ($)</label>
                  <input id="ml-d-pago" type="number" min="50" value={deudaPago} onChange={(e) => setDeudaPago(e.target.value)} />
                </div>
              </div>

              {resultadoDeuda && (
                <div className="ml-debt-out ml-v5-num">
                  {resultadoDeuda.guia ? (
                    <p className="ml-debt-guia" role="status" style={{ margin: 0, color: '#13263B', fontWeight: 600 }}>{resultadoDeuda.guia}</p>
                  ) : resultadoDeuda.alerta ? (
                    <p style={{ margin: 0, color: '#991B1B', fontWeight: 600 }}>{resultadoDeuda.alerta}</p>
                  ) : (
                    <>
                      <p style={{ margin: '0 0 6px', color: '#13263B' }}>
                        Tardarías <strong>{resultadoDeuda.base.meses} meses</strong> y pagarías{' '}
                        <strong>{fmtMXN(resultadoDeuda.base.intereses)}</strong> solo de intereses (total {fmtMXN(resultadoDeuda.base.total)}).
                      </p>
                      <p style={{ margin: 0, color: '#14532D', fontWeight: 600 }}>
                        Si abonas $500 extra al mes: sales {resultadoDeuda.mesesMenos} meses antes y ahorras {fmtMXN(resultadoDeuda.ahorroExtra)} en intereses.
                      </p>
                    </>
                  )}
                </div>
              )}

              <div className="ml-express-actions">
                <a href="/finanzas" className="ml-btn ml-btn-primary">Planear presupuesto y deudas →</a>
                <a href="/aprende/mensualidad-y-costo-del-credito" className="ml-btn ml-btn-ghost">Cómo leer el CAT</a>
              </div>
            </div>
          </div>
        </section>

        {/* APRENDE + GLOSARIO HUMANO (conserva id="aprende") */}
        <section className="ml-band" id="aprende">
          <div className="ml-v5-wrap ml-grid-2">
            <div>
              <div className="ml-band-head" style={{ marginBottom: '14px' }}>
                <div>
                  <h2>Aprende antes de decidir</h2>
                  <p>Guías breves para saber qué hacer justo después de obtener tu cifra.</p>
                </div>
                <a href="/aprende" className="ml-btn ml-btn-ghost">Ver todas las guías</a>
              </div>
              <div style={{ display: 'grid', gap: '12px' }}>
                {lecturas.map((item) => (
                  <a key={item.href} href={item.href} className="ml-card">
                    <span className="ml-card-meta">{item.tema || 'Guía práctica'}{item.tiempo ? ` · ${item.tiempo}` : ''}</span>
                    <h3>{item.titulo}</h3>
                    {item.resumen && <p>{item.resumen}</p>}
                    <span className="ml-card-link">Leer guía →</span>
                  </a>
                ))}
              </div>
            </div>

            <div>
              <div className="ml-band-head" style={{ marginBottom: '14px' }}>
                <div>
                  <h2>Glosario en español claro</h2>
                  <p>Lo esencial en una frase; toca cualquier término para ver la regla oficial.</p>
                </div>
              </div>
              <div style={{ display: 'grid', gap: '10px' }}>
                {GLOSARIO_HUMANO.map((g) => (
                  <details key={g.termino} className="ml-gloss-item">
                    <summary>
                      <span>{g.termino}</span>
                      <span style={{ fontSize: '12px', color: '#1F5386', fontWeight: 600 }}>Ver regla oficial</span>
                    </summary>
                    <p className="ml-gloss-short">{g.corto}</p>
                    <p className="ml-gloss-deep">{g.profundo}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CONFIANZA VISIBLE (conserva id="fuentes") */}
        <section className="ml-band ml-band--alt" id="fuentes">
          <div className="ml-v5-wrap">
            <div className="ml-band-head">
              <div>
                <h2>Cada número dice de dónde salió</h2>
                <p>Transparencia editorial y respaldo oficial en cada cálculo de MiLana.</p>
              </div>
              <a href="/metodo" className="ml-btn ml-btn-ghost">Leer método editorial →</a>
            </div>
            <div className="ml-trust-grid">
              <div className="ml-card">
                <span className="ml-card-meta">01 · Fuentes primarias</span>
                <h3>Leyes y organismos oficiales</h3>
                <p>Anexo 8 RMF 2026 (SAT/DOF), Ley Federal del Trabajo, CONASAMI, INEGI y cetesdirecto enlazados en cada herramienta.</p>
              </div>
              <div className="ml-card">
                <span className="ml-card-meta">02 · Fecha visible</span>
                <h3>Última comprobación declarada</h3>
                <p>Cada parámetro muestra cuándo se verificó (ej. CETES {CETES_REFERENCE.checkedAt}, parámetros fiscales {regulatoryData.meta?.lastReview || '2026-09-14'}).</p>
              </div>
              <div className="ml-card">
                <span className="ml-card-meta">03 · Alcance explícito</span>
                <h3>Sin letra chiquita ni registro</h3>
                <p>Declaramos qué incluye y qué no incluye cada cálculo. Tus montos nunca se guardan en servidores ni se venden.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooterV5 />
    </div>
  );
}
