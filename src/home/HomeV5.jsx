import Cambio from '../Cambio.jsx';
import { useMemo, useState } from 'react';
import { calcularBrutoNeto2026, salariosMinimosDe } from '../lib/calculos-laborales-2026.mjs';
import { nombreMes, periodoISRVigente } from '../lib/calculos-revisados.mjs';
import { sbcEstimado, FACTOR_INTEGRACION_MINIMO } from '../lib/calculos-directos.mjs';
import { guardarIngresoTemporal } from '../lib/netIncomeHandoff.js';
import { SUBASTA } from '../data/subasta.js';
import { AbrirInversion } from '../planControls.jsx';
import { SituationCard } from '../homeRoutes.jsx';
import './home-v5.css';

const fmtMXNExact = (n) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);

// El salario mínimo de la portada cambia solo el 1 de enero, según el año del reloj (ver salariosMinimosDe).
const ANIO_HOY = new Date().getFullYear();
const MINIMOS_HOY = salariosMinimosDe(ANIO_HOY);
const SMG_ACTUAL = MINIMOS_HOY.valores.general;
const ZFN_ACTUAL = MINIMOS_HOY.valores.frontera;
// Mes con el que calcula la vista rápida: el actual o, si faltan datos oficiales, el último completo.
const PERIODO_HOY = periodoISRVigente();
const MINIMOS_CALCULO = salariosMinimosDe(Number(PERIODO_HOY.periodo.slice(0, 4)));
const actions = [
  ['Sueldo', 'Calcular mi sueldo neto', 'De bruto a neto', '/calculadoras/bruto-a-neto'],
  ['Gastos', 'Organizar mis gastos', 'Presupuesto y deudas', '/finanzas'],
  ['Invertir', 'Simular una inversión', 'Proyección y rendimientos', '/invertir'],
  ['Trabajo', 'Me despidieron', 'Liquidación', '/calculadoras/liquidacion'],
  ['Meta', 'Quiero ahorrar', 'Meta de ahorro', '/finanzas/ahorro'],
  ['Carrera', 'Estoy eligiendo carrera', 'Empleo y salarios', '/carreras'],
];
const icons = {
  Sueldo: 'M3 5h18v14H3z M6 9h2m8 6h2 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  Gastos: 'M19 8V5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-2 M21 11h-5a1 1 0 0 0 0 5h5z',
  Invertir: 'M3 20V4m0 16h18M6 15l5-6 4 3 6-8m-6 0h6v6',
  Trabajo: 'M4 7h16v13H4z M9 7V4h6v3M4 12q8 3 16 0M12 12v3',
  Meta: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 12l8-8',
  Carrera: 'M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6M22 9v7',
  Buscar: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  Ir: 'M4 12h15m-6-6 6 6-6 6',
};
function Icon({name}) {
  return <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;
}
const tools = [
  ['Finiquito', 'Renuncié o terminó mi contrato', '/calculadoras/finiquito','Trabajo','Trabajo'],
  ['Liquidación', 'Me despidieron', '/calculadoras/liquidacion','Trabajo','Trabajo'],
  ['Aguinaldo', 'Neto de 2026 o bruto de 2027', '/calculadoras/aguinaldo','Sueldo','Trabajo'],
  ['Vacaciones', 'Días y prima vacacional', '/calculadoras/vacaciones','Carrera','Trabajo'],
  ['Sueldo neto', 'Descuentos de nómina', '/calculadoras/bruto-a-neto','Sueldo','Trabajo'],
  ['ISR mensual', 'Revisar el impuesto retenido', '/calculadoras/isr','Gastos','Trabajo'],
  ['RESICO', 'Trabajo por mi cuenta', '/calculadoras/resico','Trabajo','Trabajo'],
  ['Utilidades (PTU)', 'Monto total a repartir', '/calculadoras/ptu','Sueldo','Trabajo'],
  ['Infonavit', 'Ver pagos e intereses', '/calculadoras/infonavit','Gastos','Trabajo'],
  ['Pensión IMSS', 'Edad y semanas de la Ley 97', '/calculadoras/pension-imss','Meta','Trabajo'],
  ['Presupuesto', '¿Cuánto me queda cada mes?', '/finanzas','Gastos','Finanzas'],
  ['Agenda de pagos', 'Organizar mi quincena', '/finanzas#agenda','Meta','Finanzas'],
  ['Pagar una deuda', 'Simular abonos extra', '/finanzas#deuda','Sueldo','Finanzas'],
  ['Fondo de emergencia', 'Meses que cubre mi ahorro', '/finanzas/fondo-emergencia','Meta','Finanzas'],
  ['Meta de ahorro', 'Cuándo llegaría a mi meta', '/finanzas/ahorro','Meta','Finanzas'],
  ['Vivienda', 'Rentar o comprar', '/finanzas/vivienda','Trabajo','Finanzas'],
  ['Comparar productos', 'Cuentas, créditos y seguros', '/finanzas/match','Gastos','Finanzas'],
  ['Interés compuesto', 'Proyectar mi inversión', '/invertir','Invertir','Inversión'],
  ['CETES', 'Plazos, tasas y ganancias', '/finanzas/inversion/cetes','Sueldo','Inversión'],
  ['Comparar inversiones', 'CETES, acciones, ETF y fondos', '/finanzas/inversion/comparar','Invertir','Inversión'],
  ['Fondos de inversión', 'Datos de la CNBV', '/finanzas/inversion/fondos','Gastos','Inversión'],
  ['Antes de invertir', 'Liquidez y riesgo', '/finanzas/inversion','Meta','Inversión'],
];
const guides = [
  ['¿Me toca finiquito o liquidación?', '/aprende/finiquito-vs-liquidacion'],
  ['¿Por qué me depositaron menos?', '/aprende/leer-recibo-nomina'],
  ['¿Una mensualidad más baja me conviene?', '/aprende/mensualidad-y-costo-del-credito'],
  ['¿Qué diferencia hay entre CAT y GAT?', '/aprende/cat-y-gat-que-comparan'],
  ['¿Cómo reviso una oferta financiera?', '/aprende/leer-fuentes-comparador-financiero'],
  ['¿Cómo se paga la prima vacacional?', '/aprende/vacaciones-prima-vacacional'],
];
const mx = n => n.toLocaleString('es-MX', {style:'currency', currency:'MXN',maximumFractionDigits:0});
function Example() {
  const [amount,setAmount] = useState(500);
  return <div className="m6-photo">
    <img src="/images/gen/inicio-768.webp" srcSet="/images/gen/inicio-480.webp 480w, /images/gen/inicio-768.webp 768w, /images/gen/inicio-1024.webp 1024w, /images/gen/inicio-1440.webp 1440w" sizes="(max-width: 760px) 95vw, 50vw" width="768" height="512" fetchpriority="high" alt="" />
    <div className="m6-sample">
      <div><label htmlFor="m6-amount">Si ahorro <b>{mx(amount)}</b> al mes</label><span>En un año, sin intereses</span>
        <output htmlFor="m6-amount">{mx(amount*12)}</output>
      </div>
      <div className="m6-bars" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{height: (i+1)/12*(33+amount/50)+'%'}}/>)}</div>
      <input type="range" id="m6-amount" aria-label="Ahorro mensual de ejemplo" aria-valuetext={mx(amount)+' al mes'} min="100" max="3000" step="50" value={amount} onChange={e=>setAmount(+e.target.value)} />
      <div className="m6-cta"><span>Desliza para ajustar</span><AbrirInversion cantidad={amount}>Probar con interés</AbrirInversion></div>
    </div>
  </div>;
}
function options(items) {
  return items.map(([key,label,desc,link])=><a key={link} className="orb-home-route" href={link}>
    <i className={'m6-icon m6-'+key}><Icon name={key}/></i><span>{label}<small>{desc}</small></span><Icon name="Ir"/>
  </a>);
}
function Directory() {
  const [group,setGroup] = useState('Trabajo');
  const [more,setMore] = useState(false);
  const secciones=['Trabajo','Finanzas','Inversión'];
  const posicion=secciones.indexOf(group);
  const all = tools.filter(t=>t[4]===group);
  return <section className="m6-wrap m6-section" id="calculadoras">
    <div className="m6-head"><h2>Elige una herramienta</h2><div className="m6-toggle ml-pestanas" style={{'--elegida':posicion}} role="group" aria-label="Filtrar herramientas">
      {secciones.map(t=><button type="button" key={t} aria-pressed={t===group} onClick={()=>{setGroup(t);setMore(false)}}>{t}</button>)}
    </div></div>
    <Cambio opcion={posicion+(more?3:0)}><div className="m6-tools">{(more?all:all.slice(0,4)).map(([title,sub,href,icon])=>
      <a key={href} href={href}><i className="m6-icon"><Icon name={icon}/></i><strong>{title}</strong><small>{sub}</small><Icon name="Ir"/></a>)}</div></Cambio>
    <button className="m6-more" type="button" aria-expanded={more} onClick={()=>setMore(!more)}>{more?'Ver menos −':'Ver las '+all.length+' herramientas de '+group.toLowerCase()+' +'}</button>
  </section>;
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
              CETES a 28 días · {SUBASTA.tasas[0].toFixed(2)}% anual · Subasta del {SUBASTA.fecha}.
            </p>
          </div>
          <div>
            <h3>Herramientas</h3>
            <ul className="ml-footer-links">
              <li><a href="/calculadoras/bruto-a-neto">Sueldo bruto a neto</a></li>
              <li><a href="/calculadoras/aguinaldo">Aguinaldo</a></li>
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
              <li><a href="/financiamiento#colaborar">Anúnciate</a></li>
              <li><a href="/terminos">Términos</a></li>
              <li><a href="/contacto">Contacto</a></li>
              <li><a href="/privacidad">Política de privacidad</a></li>
            </ul>
          </div>
        </div>
        <div className="ml-footer-bottom">
          <span>Los cálculos son estimaciones informativas basadas en {anioTarifaISR ? `Anexo 8 RMF ${anioTarifaISR}` : 'tarifas del SAT'}, LFT, CONASAMI e INEGI. No sustituyen asesoría fiscal o laboral.</span>
          <span>MiLana © 2027 · Hecho en México</span>
        </div>
      </div>
    </footer>
  );
}

export default function HomeV5({ onSelectCalculadora }) {
  const [modoExpress, setModoExpress] = useState('neto'); // 'neto' | 'recibo'
  const [brutoTexto, setBrutoTexto] = useState('18000');
  const [regimen, setRegimen] = useState('imss');
  const [soloMinimo, setSoloMinimo] = useState(false);
  const [notaMinimo, setNotaMinimo] = useState('');

  // Simulador rápido Sal de tu deuda
  const [deudaSaldo, setDeudaSaldo] = useState('25000');
  const [deudaTasa, setDeudaTasa] = useState('45');
  const [deudaPago, setDeudaPago] = useState('1800');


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

  const transferirNeto = (destino) => {
    const neto = resultadoExpress.data?.netoDespuesISRSeguridadSocial;
    if (neto) guardarIngresoTemporal(neto, destino);
    if (typeof window !== 'undefined') window.location.assign(destino);
  };

  const guide = ([title,url])=><a className="mlq-card" key={url} href={url}>{title}<Icon name="Ir"/></a>;
  return <div className="m6-home ml-home-v5" data-home-v5="1">
    <main id="contenido-principal">
      <section className="hero">
        <div className="m6-wrap m6-intro">
          <div className="m6-opening orb-home-routes">
            <div className="m6-kicker">México · Gratis y sin registro</div>
            <h1>Entiende tu dinero.<br/><em>¿Por dónde empiezas?</em></h1>
            <div className="orb-home-route-grid">{options(actions.slice(0,3))}</div>
            <details className="orb-home-extra"><summary>Ver otras 3 situaciones <span aria-hidden="true">+</span></summary>
              <div className="orb-home-extra-grid">{options(actions.slice(3))}</div>
            </details>
            <button type="button" className="orb-home-search" onClick={()=>{
              const trigger=document.querySelector('[data-orbita-search-open]');
              if(trigger) trigger.click(); else location.hash='calculadoras';
            }}><Icon name="Buscar"/> Buscar otra herramienta</button>
          </div>
          <Example/>
        </div>
      </section>
      <SituationCard/>
      <div className="m6-wrap m6-quick">
        <details><summary>Calcular mi sueldo sin salir de aquí</summary>
          <p>Mes del cálculo · {nombreMes(PERIODO_HOY.periodo)}{PERIODO_HOY.pendiente?' (último mes con datos completos)':''}</p>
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

              <Cambio className="ml-express-result" opcion={modoExpress+regimen}>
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
              </Cambio>
            </div>
        </details>
        <details><summary>Ver cuánto tardaría en pagar una deuda</summary>
            <div className="ml-card" style={{ padding: '20px' }}>
              <span className="ml-card-meta">Simulador rápido · Deudas</span>
              <h2 style={{ margin: '2px 0 4px', fontFamily: '"Newsreader", Georgia, serif', fontSize: '26px', color: '#13263B' }}>
                ¿Cuándo acabaría de pagar?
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
                        <strong>{mx(resultadoDeuda.base.intereses)}</strong> solo de intereses (total {mx(resultadoDeuda.base.total)}).
                      </p>
                      <p style={{ margin: 0, color: '#14532D', fontWeight: 600 }}>
                        Si abonas $500 extra al mes: sales {resultadoDeuda.mesesMenos} meses antes y ahorras {mx(resultadoDeuda.ahorroExtra)} en intereses.
                      </p>
                    </>
                  )}
                </div>
              )}

              <div className="ml-express-actions">
                <a href="/finanzas#deuda" className="ml-btn ml-btn-primary">Comparar abonos extra →</a>
                <a href="/aprende/mensualidad-y-costo-del-credito" className="ml-btn ml-btn-ghost">Cómo leer el CAT</a>
              </div>
            </div>
        </details>
      </div>
      <Directory/>
      <section className="m6-guides" id="aprende"><div className="m6-wrap m6-section">
        <div id="situaciones"><div className="m6-kicker">Guías rápidas</div><h2>Resuelve una duda</h2>
          <nav aria-label="Más temas"><a href="/carreras">Carreras</a><a href="/estados/comparar">Comparar estados</a><a href="/economia">Economía</a></nav>
        </div>
        <div className="m6-guide-list">{guides.slice(0,3).map(guide)}
          <details className="ml-more-questions"><summary>Más preguntas</summary>{guides.slice(3).map(guide)}<a href="/aprende">Todas las guías →</a></details>
        </div>
      </div></section>
      <div id="fuentes" className="m6-wrap m6-info"><details><summary>¿Cómo uso MiLana?</summary><p>Elige una situación o escribe una frase como “renuncié” en el buscador. Cambia los datos del ejemplo y revisa el desglose del resultado. <a href="/calculadoras">Ver todas las calculadoras →</a></p></details>
        <details><summary>Salario mínimo y CETES en México</summary>
          <p>Para {MINIMOS_HOY.anio}, el salario mínimo diario general es de ${SMG_ACTUAL} y en la Zona Libre de la Frontera Norte es de ${ZFN_ACTUAL}. <a href="https://dof.gob.mx/nota_detalle_popup.php?codigo=5808309">Consultar el DOF</a></p>
          <p>CETES a 28 días · {SUBASTA.tasas[0].toFixed(2)}% anual en la subasta del {SUBASTA.fecha}. <a href="/finanzas/inversion/cetes">Ver tasas y plazos</a></p>
        </details>
      </div>
    </main>
    <SiteFooterV5/>
  </div>;
}
