import { useState } from 'react';
import { SituationCard } from '../homeRoutes.jsx';
import { SALARIOS_MINIMOS_2027 } from '../lib/calculos-laborales-2026.mjs';
import { SUBASTA } from '../data/subasta.js';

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
  ['Aguinaldo', 'Calcular el pago anual', '/calculadoras/aguinaldo','Sueldo','Trabajo'],
  ['Vacaciones', 'Días y prima vacacional', '/calculadoras/vacaciones','Carrera','Trabajo'],
  ['Sueldo neto', 'Descuentos de nómina', '/calculadoras/bruto-a-neto','Sueldo','Trabajo'],
  ['ISR mensual', 'Revisar el impuesto retenido', '/calculadoras/isr','Gastos','Trabajo'],
  ['RESICO', 'Trabajo por mi cuenta', '/calculadoras/resico','Trabajo','Trabajo'],
  ['Utilidades (PTU)', 'Monto total a repartir', '/calculadoras/ptu','Sueldo','Trabajo'],
  ['Infonavit', 'Ver pagos e intereses', '/calculadoras/infonavit','Gastos','Trabajo'],
  ['Pensión IMSS', 'Edad y semanas de la Ley 97', '/calculadoras/pension-imss','Meta','Trabajo'],
  ['Presupuesto', '¿Cuánto me queda cada mes?', '/finanzas','Gastos','Finanzas'],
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
      <span>Desliza para probar otro monto</span>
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
  const all = tools.filter(t=>t[4]===group);
  return <section className="m6-wrap m6-section" id="calculadoras">
    <div className="m6-head"><h2>Elige una herramienta</h2><div className="m6-toggle" role="group" aria-label="Filtrar herramientas">
      {['Trabajo','Finanzas','Inversión'].map(t=><button type="button" key={t} aria-pressed={t===group} onClick={()=>{setGroup(t);setMore(false)}}>{t}</button>)}
    </div></div>
    <div className="m6-tools">{(more?all:all.slice(0,4)).map(([title,sub,href,icon])=>
      <a key={href} href={href}><i className="m6-icon"><Icon name={icon}/></i><strong>{title}</strong><small>{sub}</small><Icon name="Ir"/></a>)}</div>
    <button className="m6-more" type="button" aria-expanded={more} onClick={()=>setMore(!more)}>{more?'Ver menos −':'Ver las '+all.length+' herramientas de '+group.toLowerCase()+' +'}</button>
  </section>;
}
export function SiteFooterV5() {
  return <footer className="m6-footer site-footer"><div className="m6-wrap footer-inner" data-footer-links="1">
    <div data-milana-contacto="1"><strong>MiLana</strong><p>Herramientas educativas para México. Los resultados son estimaciones.</p></div>
    <nav aria-label="Información de MiLana" data-footer-links="1">
      <a href="/sobre">Quiénes somos</a><a href="/metodo">Método y fuentes</a><a href="/privacidad">Privacidad</a>
      <a href="/contacto">Contacto</a><a href="/financiamiento">Cómo nos financiamos</a><a href="/financiamiento#colaborar">Anúnciate</a>
    </nav></div></footer>;
}
export default function HomeV5({ children }) {
  const guide = ([title,url])=><a className="mlq-card" key={url} href={url}>{title}<Icon name="Ir"/></a>;
  return <div className="m6-home" data-home-v5="1">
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
      <Directory/>
      <section className="m6-guides" id="aprende"><div className="m6-wrap m6-section">
        <div id="situaciones"><div className="m6-kicker">Guías rápidas</div><h2>Resuelve una duda</h2>
          <nav aria-label="Más temas"><a href="/carreras">Carreras</a><a href="/estados/comparar">Comparar estados</a><a href="/economia">Economía</a></nav>
        </div>
        <div className="m6-guide-list">{guides.slice(0,3).map(guide)}
          <details className="ml-more-questions"><summary>Más preguntas</summary>{guides.slice(3).map(guide)}<a href="/aprende">Todas las guías →</a></details>
        </div>
      </div></section>
      <div id="fuentes" className="m6-wrap m6-info">{children}
        <details><summary>Salario mínimo y CETES en México</summary>
          <p>Desde enero de 2027, el salario mínimo diario general es de ${SALARIOS_MINIMOS_2027.general} y en la Zona Libre de la Frontera Norte es de ${SALARIOS_MINIMOS_2027.frontera}. <a href="https://dof.gob.mx/nota_detalle_popup.php?codigo=5808309">Consultar el DOF</a></p>
          <p>CETES a 28 días · {SUBASTA.tasas[0].toFixed(2)}% anual en la subasta del {SUBASTA.fecha}. <a href="/finanzas/inversion/cetes">Ver tasas y plazos</a></p>
        </details>
      </div>
    </main>
    <SiteFooterV5/>
  </div>;
}
