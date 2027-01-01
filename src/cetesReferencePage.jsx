import Cambio from './Cambio.jsx';
import { useState } from 'react';
import { estimarCetes } from './lib/planPersonal.js';
import { CampoPlan, mxn } from './planControls.jsx';
import { SUBASTA } from './data/subasta.js';
import Editorial from './Editorial.jsx';
import { EDITORIAL_INVERTIR } from './data/editorial/invertir.js';
import { CETES_REFERENCE } from './data/cetes-reference.js';
import NextStep from './nextStep.jsx';
import AdReserve from './AdReserve.jsx';
import SiteHeader from './siteHeader.jsx';

export function esRutaCetesReferencia() {
  if (typeof window === 'undefined') return false;
  return /^\/finanzas\/inversion\/cetes\/?$/.test(window.location.pathname);
}

const fecha = (iso) => new Intl.DateTimeFormat('es-MX', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }).format(new Date(`${iso}T12:00:00Z`));
const porcentaje = (n) => `${Number(n).toFixed(2)}%`;
const precio = (n) => new Intl.NumberFormat('es-MX', { style:'currency', currency:'MXN', minimumFractionDigits:2, maximumFractionDigits:2 }).format(n);

function Header() {
  return <SiteHeader ctaHref="/invertir" ctaLabel="Entender inversiones" />;
}

function SimuladorCetes() {
  const [monto, setMonto] = useState('10000');
  const [index, setIndex] = useState(0);
  const dias = SUBASTA.plazos[index], tasa = SUBASTA.tasas[index];
  const r = estimarCetes(monto, tasa, dias);
  return <section className="mp m6-top" data-guided="cetes">
    <div className="m6-wrap">
      <div className="mp-top">
        <div><div className="m6-kicker">CETES · México</div><h1>¿Cuánto ganaría en CETES?</h1></div>
        <nav><a href="/invertir">Interés compuesto →</a></nav>
      </div>
      <div className="mp-panel">
        <div className="mp-form">
          <CampoPlan label="Monto que quieres probar (MXN)" valor={monto} cambiar={setMonto} min={10}/>
          <div className="mp-periods" role="group" aria-label="Plazo y tasa anual de referencia">
            {SUBASTA.plazos.map((plazo,i)=>
              <button type="button" key={plazo} aria-pressed={index===i} onClick={()=>setIndex(i)}>
                {plazo} días<strong>{porcentaje(SUBASTA.tasas[i])} anual</strong>
              </button>)}
          </div>
          <p>Tasas de la <a href={SUBASTA.fuente} rel="noreferrer" target="_blank">subasta de Banxico del {SUBASTA.fecha} ↗</a>. La tasa de tu operación puede cambiar.</p>
        </div>
        <div className="mp-result"><Cambio opcion={index}>
          {r ? <>
            <div className="mp-importe" aria-live="polite">
              <span>Ganancia bruta en {dias} días</span>
              <strong>{mxn(r.ganancia)}</strong>
              <span>Antes de impuestos, sin reinvertir.</span>
              <dl>
                <div><dt>{r.titulos.toLocaleString('es-MX')} títulos</dt><dd>{mxn(r.invertido)}</dd></div>
                <div><dt>Efectivo que sobra</dt><dd>{mxn(r.remanente)}</dd></div>
                <div><dt>Al vencimiento de los títulos</dt><dd>{mxn(r.alVencer)}</dd></div>
                <div><dt>Total con el sobrante</dt><dd>{mxn(r.total)}</dd></div>
              </dl>
            </div>
            <details><summary>¿Cómo se calcula?</summary>
              <p>La tasa es anual. Para {dias} días se usa la fracción {dias}/360. El precio teórico de un título es $10 ÷ (1 + {porcentaje(tasa)} × {dias}/360), aproximadamente ${r.precio.toFixed(5)}.</p>
              <p>Se compran títulos enteros y se conservan hasta el vencimiento. Cada uno paga $10. El sobrante no genera intereses. El cálculo usa el precio sin redondear.</p>
              <a href="https://www.banxico.org.mx/elib/mercado-valores-gub-en/OEBPS/Rsc/anexo0201.pdf#page=3" target="_blank" rel="noreferrer">Metodología de Banxico ↗</a>
            </details>
          </> : <p role="status">Escribe un monto de $10 a $100,000,000, con hasta dos decimales.</p>}
        </Cambio></div>
      </div>
      <p className="mp-disclaimer">Simulación educativa. No es una cotización en tiempo real, no ordena las opciones ni garantiza un rendimiento.</p>
    </div>
  </section>;
}

export default function CetesReferencePage() {
  const { products } = CETES_REFERENCE;
  return <div className="cetes-reference-page">
    <Header />
    <main>
      <SimuladorCetes/>
      <details className="mp-advanced shell"><summary>Consultar el histórico de cetesdirecto del {fecha(CETES_REFERENCE.sourceDate)}</summary>
      <section className="cetes-reference-snapshot"><div className="shell"><div className="cetes-reference-head"><div><p className="eyebrow">Fecha de la tabla oficial</p><h2>{fecha(CETES_REFERENCE.sourceDate)}</h2><p className="cetes-reference-dates">Revisado por MiLana: {fecha(CETES_REFERENCE.checkedAt)} · Fecha de subasta: {CETES_REFERENCE.auctionDate ? fecha(CETES_REFERENCE.auctionDate) : 'la tabla consultada no la publica'}</p></div><a href={CETES_REFERENCE.sourceUrl} target="_blank" rel="noreferrer">Abrir tabla oficial ↗</a></div>
        <div className="cetes-reference-grid">{products.map((item) => <article key={item.id}><div><span>{item.displayTerm}</span><strong>{item.label}</strong></div><dl><div><dt>Tasa bruta anual publicada</dt><dd>{porcentaje(item.grossAnnualRatePct)}</dd></div><div><dt>Precio indicativo publicado</dt><dd>{precio(item.indicativePrice)}</dd></div><div><dt>Plazo de referencia</dt><dd>{item.days} días</dd></div><div><dt>Días en la última colocación</dt><dd>{item.placementDays} días</dd></div><div><dt>Valor nominal</dt><dd>{precio(CETES_REFERENCE.nominalValueMx)}</dd></div></dl></article>)}</div>
        <p className="cetes-reference-footnote">{CETES_REFERENCE.scope} Las tasas y precios pueden cambiar entre subastas y fechas. El precio mostrado es el publicado en la fuente para ese corte; MiLana no lo trata como precio ejecutable ni calcula un rendimiento futuro garantizado. Los días de la última colocación son de <a href={CETES_REFERENCE.placementUrl} target="_blank" rel="noreferrer">Banco de México</a>: {fecha(products[0].placementDate)}; a 2 años, {fecha(products[4].placementDate)}.</p>
      </div></section>

      </details>
      <section className="cetes-reference-read"><div className="shell"><div><p className="eyebrow">Cómo leerlo</p><h2>Más plazo no significa automáticamente “mejor”.</h2><p>Una tasa publicada más alta en un plazo concreto no sustituye preguntas sobre cuándo necesitarás el dinero, liquidez, impuestos, reinversión y condiciones del canal. Esta vista mantiene los plazos lado a lado sin ordenar por rendimiento.</p></div><ol><li><span>01</span><strong>Fecha</strong><p>Comprueba primero de qué día es la tabla. Una cifra antigua no debe presentarse como tasa vigente.</p></li><li><span>02</span><strong>Plazo</strong><p>El vencimiento cambia cuándo recuperas el valor nominal si mantienes el título hasta el final.</p></li><li><span>03</span><strong>Tasa publicada</strong><p>Es una referencia bruta anual del corte oficial; no equivale a rendimiento neto personal.</p></li><li><span>04</span><strong>Precio indicativo</strong><p>Los CETES se adquieren a descuento respecto a su valor nominal; el precio concreto debe verificarse al operar.</p></li></ol></div></section>

      <section className="cetes-reference-boundary"><div className="shell"><div><p className="eyebrow">Límite</p><h2>Datos concretos, decisión todavía separada.</h2><p>MiLana no usa este corte para recomendar plazo, monto o instrumento. La ejecución, custodia, impuestos y condiciones finales pertenecen al canal financiero que la persona decida utilizar.</p></div><div><a href="/finanzas/inversion/comparar">Comparar familias <span>→</span></a><a href="/finanzas/inversion">Volver al mapa previo <span>→</span></a></div></div></section>
      <Editorial contenido={EDITORIAL_INVERTIR['/finanzas/inversion/cetes']} />
    </main>
    <><NextStep /><AdReserve size="970x90" /><footer className="site-footer"><div className="shell footer-inner"><div><span className="brand-name">MiLana</span><p>Dinero claro para decidir mejor.</p><p>Contenido educativo. No constituye asesoría de inversión ni recomendación de compra, venta o mantenimiento.</p></div><p>MiLana © 2027 · Hecho en México</p></div></footer></>
  </div>;
}