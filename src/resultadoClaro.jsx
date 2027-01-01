import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { registrarEvento } from './lib/medicion.js';
import './resultado-claro.css';

const SITIO = 'https://www.milanaaqui.mx';

// true mientras el resultado mostrado es el último válido y un campo tiene un dato por corregir.
export const ContextoDesactualizado = createContext(false);

// Resultado común de todas las calculadoras (mejora 2026-11):
// Página limpia (2026-11-14): solo la cifra grande, una línea y compartir. El desglose, los pasos y la
// fecha de los datos van plegados en «Ver cómo se calculó»; el siguiente paso es un enlace discreto.
export default function ResultadoClaro({
  calculadora,
  etiqueta,
  monto,
  linea,
  secundarios = [],
  detalle,
  siguiente,
  actualizado,
  reclamo,
  valoresDe,
  avisoValores,
  children,
}) {
  // «Escuchar»: lee el resultado en voz alta, en el propio teléfono (no se envía nada a ningún servidor).
  const [puedeHablar, setPuedeHablar] = useState(false);
  useEffect(() => { setPuedeHablar(typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'); }, []);
  const escuchar = () => {
    try {
      const voz = new window.SpeechSynthesisUtterance(textoHablado(`${etiqueta}: ${monto}. ${linea || ''}`));
      voz.lang = 'es-MX';
      voz.rate = 0.95;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(voz);
      registrarEvento('escuchar_resultado', { calculadora: calculadora.replace(/[^a-z0-9_-]/g, '') });
    } catch { /* sin voz disponible */ }
  };
  // Resultado a la vista (H-4): con el teclado abierto el monto queda debajo de lo visible. Mientras esté abajo,
  // una barra fija con el monto en una línea se pega al borde de la parte visible; al tocarla, lleva al resultado.
  const tarjeta = useRef(null);
  const [abajo, setAbajo] = useState(false);
  const desactualizado = useContext(ContextoDesactualizado);
  // La barra no se oculta mientras un campo está enfocado: manda H-4 (tests/resultado-a-la-vista-browser.test.mjs),
  // que exige que con el teclado abierto muestre el monto. Bloque 2: con el teclado abierto se compacta a una fila.
  const verBarra = abajo && !desactualizado;
  const [compacta, setCompacta] = useState(false);
  // Mientras la barra está a la vista, el contenido gana espacio abajo (su altura + 28 px)
  // para que ningún control quede debajo de ella.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.documentElement.classList.toggle('rc-con-flotante', verBarra);
    return () => document.documentElement.classList.remove('rc-con-flotante');
  }, [verBarra]);
  // Bloque 2: con el teclado abierto (un campo enfocado y la parte visible reducida) la barra se compacta a una
  // franja de una fila, y el campo enfocado nunca queda debajo de su borde superior.
  useEffect(() => {
    if (!verBarra || typeof window === 'undefined') { setCompacta(false); return undefined; }
    const editable = (e) => e instanceof HTMLElement && (e.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select') || e.isContentEditable);
    let cuadro = 0;
    const revisar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        const activo = document.activeElement;
        const altoVisible = window.visualViewport?.height ?? window.innerHeight;
        const conTeclado = editable(activo) && altoVisible < 560;
        setCompacta(conTeclado);
        document.documentElement.classList.toggle('rc-flotante-compacta', conTeclado);
        if (!editable(activo)) return;
        requestAnimationFrame(() => {
          const barra = document.querySelector('.rc-flotante');
          if (!barra) return;
          const borde = barra.getBoundingClientRect().top;
          const abajoDelCampo = activo.getBoundingClientRect().bottom;
          if (abajoDelCampo > borde - 8) window.scrollBy({ top: abajoDelCampo - borde + 16, behavior: 'auto' });
        });
      });
    };
    revisar();
    document.addEventListener('focusin', revisar);
    document.addEventListener('focusout', revisar);
    window.visualViewport?.addEventListener('resize', revisar);
    window.addEventListener('resize', revisar);
    return () => {
      cancelAnimationFrame(cuadro);
      document.removeEventListener('focusin', revisar);
      document.removeEventListener('focusout', revisar);
      window.visualViewport?.removeEventListener('resize', revisar);
      window.removeEventListener('resize', revisar);
      document.documentElement.classList.remove('rc-flotante-compacta');
    };
  }, [verBarra]);
  useEffect(() => {
    const cifra = tarjeta.current?.querySelector('.rc-monto');
    if (!cifra || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setAbajo(!e.isIntersecting && e.boundingClientRect.top > 0));
    io.observe(cifra);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return undefined;
    const ajustar = () => document.documentElement.style.setProperty('--rc-teclado', `${Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))}px`);
    ajustar();
    vv.addEventListener('resize', ajustar);
    vv.addEventListener('scroll', ajustar);
    return () => { vv.removeEventListener('resize', ajustar); vv.removeEventListener('scroll', ajustar); };
  }, []);
  const irAlResultado = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    tarjeta.current?.scrollIntoView({ block: 'start', behavior: sinMovimiento ? 'auto' : 'smooth' });
    registrarEvento('ver_resultado_barra', { calculadora: calculadora.replace(/[^a-z0-9_-]/g, '') });
  };
  const ruta = `/calculadoras/${calculadora === 'bruto-neto' ? 'bruto-a-neto' : calculadora === 'pension' ? 'pension-imss' : calculadora}`;
  const textoCompartir = `Calculadora gratuita de MiLana: ${SITIO}${ruta}`;
  return (
    <section className="rc" aria-label="Tu resultado" data-resultado-claro ref={tarjeta}>
      {/* Va directo al <body>: algunos contenedores de la página tienen animaciones con «transform», y dentro de
          ellos «position: fixed» se mediría contra el contenedor y no contra la pantalla. */}
      {verBarra && typeof document !== 'undefined' && createPortal(
        <button type="button" className={compacta ? 'rc-flotante rc-flotante--compacta' : 'rc-flotante'} onClick={irAlResultado} onMouseDown={(e) => e.preventDefault()} aria-label={`Ver tu resultado: ${etiqueta} ${monto}`}>
          <span className="rc-flotante-etiqueta">{compacta ? 'Estimado:' : etiqueta}</span>
          <strong>{monto}</strong>
          <span className="rc-flotante-ver" aria-hidden="true">Ver ↓</span>
        </button>,
        document.body,
      )}
      <div className="rc-etiqueta">{etiqueta}</div>
      <div className="rc-monto">{monto}</div>
      {linea && <div className="rc-linea">{linea}</div>}
      {/* Aviso de año (R-15): si el cálculo usa tablas o valores de un año anterior al actual, se dice a la vista. */}
      {valoresDe && new Date().getFullYear() > valoresDe && (
        <p className="rc-aviso-anio">Calculado con los valores oficiales de {valoresDe}. Los de {new Date().getFullYear()} se agregan a MiLana en cuanto se publiquen.</p>
      )}
      {avisoValores && (
        <p className="rc-aviso-anio">Calculado con los valores oficiales de {avisoValores}, los últimos completos. Falta la UMA vigente desde febrero: con ella puede cambiar el subsidio al empleo y el tope del IMSS.</p>
      )}
      {puedeHablar && <button type="button" className="rc-escuchar" onClick={escuchar}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
        Escuchar
      </button>}
      <a className="rc-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(textoCompartir)}`} target="_blank" rel="noopener noreferrer"
        title="Se comparte solo el enlace de la herramienta, sin tus cifras ni resultados."
        onClick={() => registrarEvento('compartir_whatsapp', { calculadora })}>
        Compartir por WhatsApp
      </a>
      {(detalle || secundarios.length > 0) && (
        <details className="rc-detalle">
          <summary>Ver cómo se calculó</summary>
          <div className="rc-detalle-cuerpo">
            {secundarios.length > 0 && (
              <dl className="rc-secundarios">
                {secundarios.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
            )}
            {detalle}
            {actualizado && <p className="rc-actualizado">Datos actualizados al {actualizado}. Es una estimación; tu recibo puede variar.</p>}
          </div>
        </details>
      )}
      {reclamo && (
        <details className="rc-detalle rc-reclamo">
          <summary>¿Y si no me lo pagan?</summary>
          <div className="rc-detalle-cuerpo">
            <p>La Procuraduría de la Defensa del Trabajo te asesora y te representa <strong>gratis</strong>. No necesitas pagar un abogado para empezar.</p>
            <p>{reclamo === 'despido'
              ? <>Si te despidieron, tienes <strong>2 meses</strong> para reclamar, contados desde el día siguiente al despido. Para los demás pagos tienes 1 año.</>
              : <>Tienes <strong>1 año</strong> para reclamar, contado desde el día en que te debieron pagar.</>}</p>
            <p><a href="https://www.gob.mx/profedet" target="_blank" rel="noopener noreferrer">Ir a PROFEDET (gob.mx) ↗</a></p>
            <p className="rc-actualizado">Ley Federal del Trabajo, artículos 516, 518, 530 y 534.</p>
          </div>
        </details>
      )}
      {children}
      {siguiente && (
        <a className="rc-siguiente" href={siguiente.href}
          onClick={() => registrarEvento('clic_siguiente_paso', { calculadora: calculadora.replace(/[^a-z0-9_-]/g, ''), destino: siguiente.href.split('/').filter(Boolean).pop() })}>
          <span className="rc-siguiente-texto">{siguiente.texto}</span>
          <span aria-hidden="true" className="rc-flecha">→</span>
        </a>
      )}
    </section>
  );
}

// «$5,633.71» → «5633 pesos con 71 centavos», para que la voz lo lea como lo diría una persona.
export function textoHablado(texto) {
  return String(texto).replace(/\$\s?([\d,]+)(?:\.(\d{2}))?/g, (_, entero, cent) => {
    const pesos = Number(entero.replace(/,/g, ''));
    return `${pesos} ${pesos === 1 ? 'peso' : 'pesos'}${cent && cent !== '00' ? ` con ${Number(cent)} centavos` : ''}`;
  }).replace(/ISR/g, 'I S R').replace(/\s+/g, ' ').trim();
}

export const fmtMx = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
export const fmtFecha = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} de ${['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][m - 1]} de ${y}`;
};
