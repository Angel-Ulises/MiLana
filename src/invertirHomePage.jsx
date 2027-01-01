import Cambio from './Cambio.jsx';
import { Descargar, mxn } from './planControls.jsx';
import { recibirAporte } from './lib/planPersonal.js';
import Editorial from './Editorial.jsx';
import { EDITORIAL_INVERTIR } from './data/editorial/invertir.js';
import { useEffect, useMemo, useState } from 'react';
import NextStep from './nextStep.jsx';
import SiteHeader from './siteHeader.jsx';
import AdReserve from './AdReserve.jsx';
import { investmentInstrumentClasses } from './data/investment-instrument-classes.js';
import { compararComision, proyectarInversion } from './lib/investmentProjection.js';
import { guardarNivelLectura } from './lib/readingDepth.js';
import { useReadingDepth } from './lib/useReadingDepth.js';
import ReadingDetails from './ReadingDetails.jsx';
import { useAnimatedNumber } from './lib/useAnimatedNumber.js';

const pesos = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
const lecciones = {
  cetes: {
    inicio: 'Le prestas dinero al Gobierno de México durante un plazo. Al terminar, recibes lo acordado según las condiciones de compra.',
    medio: 'Son valores de deuda gubernamental comprados a descuento. Su tasa depende de la subasta y del momento en que inviertes.',
  },
  'fondos-inversion': {
    inicio: 'Tu dinero se reúne con el de otras personas para comprar una combinación de inversiones. Las reglas dependen de cada fondo.',
    medio: 'Son carteras administradas. Revisa objetivo, activos, comisiones, serie y cuándo puedes recuperar el dinero.',
  },
  acciones: {
    inicio: 'Compras una pequeña parte de una empresa. Si su valor baja, también puede bajar lo que invertiste.',
    medio: 'Representan participación en una empresa. Su precio varía y puede existir un diferencial al comprar y vender.',
  },
  etf: {
    inicio: 'Es como comprar una canasta de inversiones a través de un solo producto. Puede diversificar, pero también perder valor.',
    medio: 'Es un fondo negociado en bolsa. Revisa qué activos sigue, costos, divisa y concentración.',
  },
};
const niveles = [
  { id: 'inicio', label: 'Voy empezando' },
  { id: 'medio', label: 'Ya conozco lo básico' },
  { id: 'experto', label: 'Quiero profundizar' },
];
const enlace = [
  { href: '/finanzas/inversion', titulo: 'Antes de invertir', detalle: 'Revisa deuda, liquidez y objetivos' },
  { href: '/finanzas/inversion/comparar', titulo: 'Comparar instrumentos', detalle: 'Qué cambia entre CETES, acciones, ETF y fondos' },
  { href: '/finanzas/inversion/cetes', titulo: 'CETES con fuente', detalle: 'Tasas publicadas, fecha y limitaciones' },
  { href: '/finanzas/inversion/fondos', titulo: 'Fondos reportados a CNBV', detalle: 'Datos oficiales, sin ranking' },
];
function Campo({ label, value, onChange, min = 0, max = 1000000000, step = 1, suffix = '', help = '' }) {
  return <label className="ml-inv-input"><span>{label}</span><span className="ml-inv-field"><input type="number" inputMode="decimal" min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value)} />{suffix && <b>{suffix}</b>}</span>{help && <small>{help}</small>}</label>;
}
function Profundidad({ value, onChange, guardado }) {
  return <fieldset className="ml-inv-level"><legend>¿Cuánto conoces del tema?</legend><div>{niveles.map((item) => <button type="button" aria-pressed={value === item.id} className={value === item.id ? 'active' : ''} key={item.id} onClick={() => onChange(item.id)}>{item.label}</button>)}</div><p aria-live="polite">{guardado === false ? 'Tu navegador no permite recordarlo. El nivel se aplica mientras sigas en esta página.' : 'Esta forma de leer acompaña tus explicaciones por MiLana en esta pestaña. Puedes abrir o cerrar cada bloque. No guardamos tus cifras.'}</p></fieldset>;
}
function Entender({ nivel }) {
  const [producto, setProducto] = useState('cetes');
  const actual = investmentInstrumentClasses.find((i) => i.id === producto);
  const simple = lecciones[producto];
  return <section id="entender" className="ml-inv-lesson shell" aria-labelledby="ml-inv-lesson-title">
    <div className="ml-inv-section-title"><span>02 · Entender</span><h2 id="ml-inv-lesson-title">Toca un instrumento y descubre qué compras.</h2></div>
    <div className="ml-inv-instruments" role="group" aria-label="Tipos de inversión">{investmentInstrumentClasses.map((i) => <button type="button" aria-pressed={producto === i.id} className={producto === i.id ? 'active' : ''} key={i.id} onClick={() => setProducto(i.id)}>{i.nombre}</button>)}</div>
    <Cambio opcion={producto+nivel}><article className="ml-inv-explainer" aria-live="polite">
      <div><span className="ml-inv-kicker">Estás explorando</span><h3>{actual.nombre}</h3><p>{nivel === 'inicio' ? simple.inicio : nivel === 'medio' ? simple.medio : actual.resumen}</p></div>
      <div className="ml-inv-remember"><strong>Lo que nunca debes olvidar</strong><p>Tu dinero puede perder valor o no estar disponible cuando lo necesites. Comprueba las condiciones del instrumento concreto.</p></div>
      <ReadingDetails className="ml-inv-more"><summary>¿Quieres saber más sobre {actual.nombre}?</summary>
        <dl>
          <div><dt>Plazo y disponibilidad</dt><dd>{actual.dimensiones.plazo} {actual.dimensiones.liquidez}</dd></div>
          <div><dt>Costos</dt><dd>{actual.dimensiones.costos}</dd></div>
          <div><dt>Quién interviene</dt><dd>{actual.dimensiones.custodia}</dd></div>
        </dl>
        <a href={actual.fuente.url} target="_blank" rel="noopener noreferrer">Consultar fuente oficial ↗</a>
      </ReadingDetails>
    </article></Cambio>
  </section>;
}
function Trayectoria({resultado}) {
  const [indice, cambiar] = useState(1);
  const {escenarios, anos} = resultado;
  const activo = escenarios[indice];
  const filas = activo.historial.map(({ano, aportado, saldo, real})=>[ano, aportado, saldo, real]);
  const max = Math.max(...filas.flatMap(f=>[f[1],f[2]]),1);
  const puntos = columna => filas.map(f=>[f[0]*400/anos, 120-115*f[columna]/max].join(',')).join(' ');
  return <div className="mp-chart">
    <div className="m6-toggle ml-pestanas" style={{'--elegida':indice}} role="group" aria-label="Rendimiento anual hipotético">
      {escenarios.map(({nombre,tasa},i)=><button key={nombre} type="button" aria-pressed={indice===i} onClick={()=>cambiar(i)}>
        {nombre}<b>{tasa}%</b>
      </button>)}
    </div>
    <Cambio opcion={indice}><div className="mp-importe" aria-live="polite">
      <span>Saldo estimado en {anos} {anos===1?'año':'años'}</span>
      <strong>{mxn(activo.final)}</strong>
      <span>{activo.diferencia<0?'Pérdida':'Ganancia'} de {mxn(Math.abs(activo.diferencia))} antes de impuestos</span>
    </div>
    <svg role="img" viewBox="0 0 400 122" aria-label={'Saldo del escenario '+activo.nombre+' frente a lo aportado. Datos en la tabla por año.'}>
      {[5,43,81,120].map(y=><path key={y} d={'M0 '+y+'H400'} stroke="#cde0df"/>)}
      <polygon points={'0,120 '+puntos(2)+' 400,120'} fill="#c9ece0" opacity=".68"/>
      <polyline points={puntos(2)} fill="none" stroke="#006d60" strokeWidth="3.2"/>
      <polyline points={puntos(1)} fill="none" stroke="#2c5c91" strokeDasharray="6 4" strokeWidth="2.6"/>
    </svg>
    <div className="mp-ticks"><span>Hoy</span><span>Año {anos}</span></div>
    <dl><div><dt><i/>Saldo final</dt><dd>{mxn(activo.final)}</dd></div>
      <div><dt><i/>Tu aportación total</dt><dd>{mxn(activo.aportado)}</dd></div>
      <div><dt>Saldo en pesos de hoy</dt><dd>{mxn(activo.real)}</dd></div>
    </dl>
    <details><summary>Ver tabla por año</summary>
      <div className="mp-scroll" tabIndex="0" role="region" aria-label="Evolución de la inversión">
        <table><thead><tr><th>Año</th><th>Aportado</th><th>Saldo</th><th>En pesos de hoy</th></tr></thead>
          <tbody>{filas.map(([ano, aportado, saldo, real])=>
            <tr key={ano}><th>{ano}</th><td>{mxn(aportado)}</td><td>{mxn(saldo)}</td><td>{mxn(real)}</td></tr>)}</tbody>
        </table>
      </div>
      <Descargar nombre={'inversion-'+activo.nombre} columnas={['Año','Aportado MXN','Saldo MXN','Pesos de hoy','Tasa anual %','Costo anual %','Inflación %']}
        filas={filas.map(f=>[...f,activo.tasa,resultado.costoAnual,resultado.inflation])}/>
    </details></Cambio>
  </div>;
}

function Simulador() {
  const [inflacionAbierta, setInflacionAbierta] = useState(null);
  const [form, setForm] = useState({ inicial: '10000', mensual: '500', anos: '10', inflacion: '3', costoAnual: '0.5', tasas: ['-5', '5', '10'] });
  const [traslado,setTraslado] = useState(null);
  useEffect(()=>{
    const aporte=recibirAporte();
    if(aporte){
      setForm(f=>({...f, inicial:'0', mensual:aporte}));
      setTraslado(aporte);
    }
  },[]);
  const set = (k) => (v) => setForm((x) => ({ ...x, [k]: v }));
  const setTasa = (index) => (v) => setForm((x) => ({ ...x, tasas: x.tasas.map((t, i) => i === index ? v : t) }));
  const resultado = useMemo(() => proyectarInversion(form), [form]);
  const mayor = resultado.escenarios ? Math.max(1,...resultado.escenarios.map(x=>x.final)) : 1;

  return <section className="ml-inv-sim" id="simular" aria-labelledby="ml-inv-sim-title"><div className="shell">
    <div className="mp-top ml-inv-hero">
      <div><div className="m6-kicker">Simulador de inversión · MXN</div><h1 id="ml-inv-sim-title">¿Cuánto podría crecer mi dinero?</h1></div>
      <nav aria-label="Más sobre inversiones"><a href="/finanzas/inversion/cetes">Probar CETES →</a><a href="#guia">Guía rápida ↓</a></nav>
    </div>
    <div className="ml-inv-sim-grid">
      <div className="ml-inv-form">
        <div className="mp-form-head"><span>{traslado?'Aportación trasladada':'Simulación editable'}</span>
          <button type="button" onClick={()=>{setForm({...form,inicial:'',mensual:''});setTraslado(null);}}>Borrar montos</button>
        </div>
        <Campo label="Dinero inicial (MXN)" step={0.01} value={form.inicial} onChange={set('inicial')} />
        <Campo label="Aportación mensual (MXN)" step={0.01} value={form.mensual} onChange={v=>{set('mensual')(v);setTraslado(null);}} />
        <Campo label="Años" value={form.anos} onChange={set('anos')} min={1} max={40} />
        <details className="ml-inv-assumptions"><summary>Ajustar inflación, costos y escenarios</summary>
          <div className="ml-inv-assumption-grid">
            <Campo label="Inflación anual hipotética" suffix="%" value={form.inflacion} onChange={set('inflacion')} min={0} max={30} step={0.5} />
            <Campo label="Costo anual supuesto" suffix="%" value={form.costoAnual} onChange={set('costoAnual')} min={0} max={25} step={0.1} />
            {['Tasa anual adversa', 'Tasa anual intermedia', 'Tasa anual favorable'].map((nombre,i)=><Campo key={nombre} label={nombre} suffix="%" min={-95} max={100} step={0.5} value={form.tasas[i]} onChange={setTasa(i)}/>)}
          </div>
          <p>Los costos son un porcentaje ilustrativo anual aplicado al saldo. No representan el precio de ningún servicio de MiLana ni de una institución.</p>
        </details>
        <p className="mp-fine">Tasas hipotéticas. Se descuenta un costo anual de {form.costoAnual||'—'}%. Inflación supuesta de {form.inflacion||'—'}% al año.</p>
      </div>
      <div className="ml-inv-outcome">
        {resultado.error ? <p role="alert">{resultado.error}</p> : <>
          <Trayectoria resultado={resultado}/>
          <details className="mp-compare"><summary>Comparar los tres resultados</summary>
            <div className="ml-inv-bars">
              {resultado.escenarios.map(x=><div className="ml-inv-bar-row" key={x.nombre}>
                <div><strong>{x.nombre} ({x.tasa}%)</strong><b>{mxn(x.final)}</b></div>
                <div className="ml-inv-bar-track" aria-hidden="true"><span style={{width:(x.final/mayor*100)+'%'}}/></div>
                <small>{x.diferencia<0?'Pérdida':'Ganancia'} de {mxn(Math.abs(x.diferencia))} frente a lo aportado</small>
              </div>)}
            </div>
          </details>
          <ReadingDetails className="ml-inv-more" manualOpen={inflacionAbierta} onManualChange={setInflacionAbierta}><summary>¿Y si los precios también suben?</summary><p>Al ajustar por la inflación hipotética del {resultado.inflation}% anual, el poder de compra estimado de los saldos sería:</p><ul>{resultado.escenarios.map((x)=><li key={x.nombre}>{x.nombre}: {pesos(x.real)} en pesos de hoy, aproximadamente.</li>)}</ul></ReadingDetails>
        </>}
      </div>
    </div>
    <p className="ml-inv-warning">Son ejemplos, puedes perder dinero. Se asumen tasas efectivas anuales constantes y depósitos al cierre de cada mes. No se incluyen impuestos, diferenciales ni comisiones adicionales.</p>
  </div></section>;
}

const PLAZOS = [5, 10, 20, 30];
// Ejemplo fijo y declarado: lo único que cambia la persona es la comisión y el plazo.
function CostoComision() {
  const [comision, setComision] = useState(1);
  const [anos, setAnos] = useState(20);
  const r = compararComision({ inicial: '50000', mensual: '1000', anos: String(anos), tasa: '7', comision: String(comision) });
  const conservas = useAnimatedNumber(r.error ? 0 : r.conservas);
  const costo = useAnimatedNumber(r.error ? 0 : r.costo);
  return <section className="ml-inv-fees" id="costos" aria-labelledby="ml-inv-fees-title"><div className="shell">
    <div className="ml-inv-section-title"><span>03 · Costos</span><h2 id="ml-inv-fees-title">Una comisión pequeña, con los años, pesa mucho.</h2><p>Ejemplo hipotético: $50,000 al inicio, $1,000 al mes y un 7% anual supuesto. Mueve la comisión y el plazo.</p></div>
    <div className="ml-inv-fees-grid">
      <div className="ml-inv-fees-controls">
        <label className="ml-inv-fees-range"><span>Comisión anual: <strong>{comision.toFixed(2)}%</strong></span>
          <input type="range" min="0" max="3" step="0.25" value={comision} onChange={(e) => setComision(Number(e.target.value))} aria-valuetext={`${comision.toFixed(2)}% anual`} />
          <span className="ml-inv-fees-scale" aria-hidden="true"><b>0%</b><b>1.5%</b><b>3%</b></span>
        </label>
        <fieldset className="ml-inv-fees-years"><legend>Plazo</legend><div>{PLAZOS.map((p) => <button type="button" key={p} aria-pressed={anos === p} className={anos === p ? 'active' : ''} onClick={() => setAnos(p)}>{p} años</button>)}</div></fieldset>
      </div>
      <div className="ml-inv-fees-result"><Cambio opcion={anos}>
        {r.error ? <p role="alert">{r.error}</p> : <>
          <p className="ml-inv-sr" aria-live="polite">{`Con ${comision.toFixed(2)}% anual durante ${anos} años te quedarías con ${r.conservas.toFixed(0)} de cada 100 pesos; la comisión se llevaría ${pesos(r.costo)}.`}</p>
          <p className="ml-inv-fees-big" aria-hidden="true"><span>De cada $100 que tendrías sin comisión, te quedarías con</span><strong>${conservas.toFixed(0)}</strong></p>
          <div className="ml-inv-fees-bars">
            <div><span>Sin comisión</span><i style={{ width: '100%' }} /><b>{pesos(r.sinComision)}</b></div>
            <div><span>Con {comision.toFixed(2)}% anual</span><i className="is-cost" style={{ width: `${Math.max(2, r.conservas)}%` }} /><b>{pesos(r.conComision)}</b></div>
          </div>
          <p className="ml-inv-fees-note" aria-hidden="true">La comisión se llevaría <strong>{pesos(costo)}</strong> en {anos} años. Tú habrías aportado {pesos(r.aportado)}.</p>
        </>}
        </Cambio><ReadingDetails className="ml-inv-more"><summary>¿Dónde aparecen estas comisiones?</summary><p>En fondos de inversión se cobran como porcentaje anual del saldo (administración y distribución). En acciones y ETF suele haber comisión por operación, diferencial de compraventa y, en los ETF, un gasto anual propio. Compara siempre el costo total del instrumento y canal concretos; esta cifra es ilustrativa.</p></ReadingDetails>
      </div>
    </div>
  </div></section>;
}

export default function InvestirHomePage() {
  const nivel = useReadingDepth();
  const [guardado, setGuardado] = useState(null);
  const cambiarNivel = (nuevo) => setGuardado(guardarNivelLectura(nuevo));
  return <div className="ml-invertir">
    <SiteHeader ctaHref="/finanzas/inversion/comparar" ctaLabel="Comparar opciones" />
    <main>
      <div className="mp m6-top" data-guided="inversion"><Simulador/></div>
      <div id="guia" className="shell mp-level"><Profundidad value={nivel} onChange={cambiarNivel} guardado={guardado} /></div>
      <Entender nivel={nivel} />
      <CostoComision />
      <section className="shell ml-inv-paths" id="explorar" aria-labelledby="ml-inv-paths-title">
        <div className="ml-inv-section-title"><span>04 · Seguir explorando</span><h2 id="ml-inv-paths-title">Elige qué quieres revisar ahora.</h2></div>
        <div className="ml-inv-paths-grid">{enlace.map((r) => <a key={r.href} href={r.href}><strong>{r.titulo}</strong><span>{r.detalle}</span><b aria-hidden="true">↗</b></a>)}</div>
      </section>
      <section className="ml-inv-boundary"><div className="shell"><h2>Aprender aquí es gratis. Operar es otra cosa.</h2><p>MiLana todavía no recibe dinero, no abre cuentas, no compra o vende inversiones y no recomienda productos personalizados. Una futura operación real solo podría ofrecerse con la estructura y autorizaciones correspondientes.</p><ReadingDetails className="ml-inv-more"><summary>¿Qué habría que comprobar antes de operar?</summary><p>Institución autorizada, contrato, costos completos, liquidez, impuestos, riesgos y quién custodia los activos. Ningún rendimiento está garantizado por esta página.</p></ReadingDetails></div></section>
      <Editorial contenido={EDITORIAL_INVERTIR['/invertir']} />
    </main>
    <AdReserve size="970x90" />
    <NextStep />
    <footer className="site-footer"><div className="shell footer-inner"><div><span className="brand-name">MiLana</span><p>Dinero claro para decidir mejor.</p><p>Contenido educativo. No constituye asesoría de inversión ni recomendación de compra o venta.</p></div><p>MiLana © 2027 · Hecho en México</p></div></footer>
  </div>;
}