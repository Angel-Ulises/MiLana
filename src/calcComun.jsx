import { useEffect, useId, useRef, useState } from 'react';
import { registrarResultado, olvidarResultado } from './lib/medicion.js';
import { ContextoDesactualizado } from './resultadoClaro.jsx';
import './resultado-claro.css';

// Piezas comunes de las calculadoras directas (mejora 2026-11): celular primero, pocos campos,
// lo especial escondido en «Más opciones», resultado en vivo.

export const limpiarNumero = (texto) => String(texto ?? '').replace(/[$,\s]/g, '');

// Al salir del campo, la cantidad se muestra con comas de miles (12000 → 12,000) para leerla mejor.
export function conMiles(texto) {
  const limpio = limpiarNumero(texto);
  if (!/^\d+(\.\d{0,2})?$/.test(limpio)) return texto;
  const [entero, dec] = limpio.split('.');
  return Number(entero).toLocaleString('en-US') + (dec !== undefined ? `.${dec}` : '');
}

// Error de un campo, justo debajo de él: dice qué valores se esperan y, si hay un valor de ley,
// ofrece usarlo con un toque. El resto del cálculo no se borra (ver useResultadoEstable).
export function ErrorCampo({ id, error, accion }) {
  if (!error) return null;
  return <div className="cc-campo-error" id={id} role="alert">
    <p>{error}</p>
    {accion && <button type="button" className="cc-boton-ley" onClick={accion.onClick}>{accion.texto}</button>}
  </div>;
}
const describe = (...ids) => ids.filter(Boolean).join(' ') || undefined;

export function CampoDinero({ label, value, onChange, placeholder, ayuda, name, error, accion }) {
  const id = useId();
  return <div className="cc-campo">
    <label htmlFor={id}>{label}</label>
    <div className="cc-dinero"><input id={id} name={name} inputMode="decimal" autoComplete="off" placeholder={placeholder}
      value={value} onChange={(e) => onChange(e.target.value)} onBlur={(e) => { const f = conMiles(e.target.value); if (f !== e.target.value) onChange(f); }}
      aria-invalid={error ? 'true' : undefined} aria-describedby={describe(ayuda && `${id}-a`, error && `${id}-e`)} /></div>
    {ayuda && <p id={`${id}-a`} className="cc-ayuda">{ayuda}</p>}
    <ErrorCampo id={`${id}-e`} error={error} accion={accion} />
  </div>;
}

// Mucha gente cobra por semana o por quincena y no sabe su sueldo «mensual». La persona escribe lo que
// le pagan y elige cada cuándo; las fórmulas siguen recibiendo el equivalente mensual.
// Semana: ÷ 7 × 30 y quincena: × 2 (LFT art. 89: el salario semanal se divide entre 7 y el mensual entre 30).
export const FRECUENCIAS = { semana: 'Por semana', quincena: 'Por quincena', mes: 'Por mes' };
export function sueldoMensual(texto, frecuencia = 'mes') {
  const limpio = limpiarNumero(texto);
  if (!limpio || frecuencia === 'mes' || !/^\d+(\.\d{1,2})?$/.test(limpio)) return limpio;
  const n = Number(limpio);
  const mensual = frecuencia === 'semana' ? (n / 7) * 30 : n * 2;
  return String(Math.round(mensual * 100) / 100);
}
export function useSueldo(inicial = 'mes') {
  const [texto, setTexto] = useState('');
  const [frecuencia, setFrecuencia] = useState(inicial);
  return { texto, setTexto, frecuencia, setFrecuencia, mensual: sueldoMensual(texto, frecuencia) };
}
export function CampoSueldo({ sueldo, opciones = ['semana', 'quincena', 'mes'], label = '¿Cuánto te pagan, antes de descuentos?', placeholder, ayuda, error }) {
  const id = useId();
  const n = Number(sueldo.mensual);
  return <div className="cc-campo">
    <label htmlFor={id}>{label}</label>
    <div className="cc-dinero"><input id={id} name="sueldo" inputMode="decimal" autoComplete="off" placeholder={placeholder}
      value={sueldo.texto} onChange={(e) => sueldo.setTexto(e.target.value)} onBlur={(e) => { const f = conMiles(e.target.value); if (f !== e.target.value) sueldo.setTexto(f); }}
      aria-invalid={error ? 'true' : undefined} aria-describedby={describe(error && `${id}-e`)} /></div>
    <ErrorCampo id={`${id}-e`} error={error} />
    <div className="cc-frecuencia" role="radiogroup" aria-label="Cada cuándo te pagan">
      {opciones.map((f) => <label key={f} className="cc-opcion cc-opcion-chica">
        <input type="radio" name={`${id}-frecuencia`} checked={sueldo.frecuencia === f} onChange={() => sueldo.setFrecuencia(f)} /><span>{FRECUENCIAS[f]}</span>
      </label>)}
    </div>
    {sueldo.frecuencia !== 'mes' && n > 0 && <p className="cc-ayuda">Son unos ${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} al mes.</p>}
    {ayuda && <p className="cc-ayuda">{ayuda}</p>}
  </div>;
}

export function CampoNumero({ label, value, onChange, placeholder, ayuda, name, sufijo, error, accion }) {
  const id = useId();
  return <div className="cc-campo">
    <label htmlFor={id}>{label}{sufijo ? <span className="cc-ayuda"> ({sufijo})</span> : null}</label>
    <input id={id} name={name} inputMode="decimal" autoComplete="off" placeholder={placeholder} value={value}
      onChange={(e) => onChange(e.target.value)} aria-invalid={error ? 'true' : undefined} aria-describedby={describe(ayuda && `${id}-a`, error && `${id}-e`)} />
    {ayuda && <p id={`${id}-a`} className="cc-ayuda">{ayuda}</p>}
    <ErrorCampo id={`${id}-e`} error={error} accion={accion} />
  </div>;
}

export function CampoFecha({ label, value, onChange, ayuda, min, max, name, error }) {
  const id = useId();
  return <div className="cc-campo">
    <label htmlFor={id}>{label}</label>
    <input id={id} name={name} type="date" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value)}
      aria-invalid={error ? 'true' : undefined} aria-describedby={describe(ayuda && `${id}-a`, error && `${id}-e`)} />
    {ayuda && <p id={`${id}-a`} className="cc-ayuda">{ayuda}</p>}
    <ErrorCampo id={`${id}-e`} error={error} />
  </div>;
}

export function Opciones({ legend, value, onChange, opciones, name }) {
  return <fieldset className="cc-opciones">
    <legend className="cc-legend">{legend}</legend>
    {opciones.map(([valor, texto]) => <label key={valor} className="cc-opcion">
      <input type="radio" name={name} checked={value === valor} onChange={() => onChange(valor)} /><span>{texto}</span>
    </label>)}
  </fieldset>;
}

export function Casilla({ checked, onChange, children }) {
  return <label className="cc-casilla"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> <span>{children}</span></label>;
}

// Lo especial queda escondido detrás de un enlace.
export function MasOpciones({ texto = 'Más opciones', children, abierto = false }) {
  const [ver, setVer] = useState(abierto);
  if (!ver) return <p className="cc-mas"><button type="button" className="cc-enlace" onClick={() => setVer(true)}>{texto}</button></p>;
  return <div className="cc-panel">{children}</div>;
}

export function Formulario({ children }) {
  return <form className="cc-form" noValidate onSubmit={(e) => e.preventDefault()}>{children}</form>;
}

export function MensajeError({ error }) {
  return <p className="cc-error" role="alert">{error}</p>;
}

// ─── Validación no destructiva (2026-12) ─────────────────────────────────────
// Un dato inválido nunca borra el resultado: se conserva el último válido, atenuado y con aviso,
// y el error se marca junto a su campo. Campo vacío = valor de ley, sin error.
export function intentarCalculo(fn) {
  try { return { r: fn(), error: '', campo: '' }; } catch (e) {
    const prefijo = /^([^:]{2,60}):/.exec(e.message || '');
    return { r: null, error: e.message, campo: e.campo || (prefijo ? prefijo[1] : ''), min: e.min, max: e.max };
  }
}

export function useResultadoEstable(calculo) {
  const ultimo = useRef(null);
  if (calculo.r) ultimo.current = calculo.r;
  const desactualizado = !calculo.r && Boolean(calculo.error) && Boolean(ultimo.current);
  return { ...calculo, fresco: calculo.r, r: calculo.r || (desactualizado ? ultimo.current : null), desactualizado };
}

const sinMovimiento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Lleva al campo marcado con error (o al mensaje general, si el error no es de un campo).
export function irAlCampoMarcado(evento) {
  const raiz = evento?.currentTarget?.closest?.('[data-calc-directo]') || document;
  const campo = raiz.querySelector('[aria-invalid="true"]');
  const destino = campo || raiz.querySelector('.cc-error:not(:empty)');
  if (!destino) return false;
  destino.scrollIntoView({ block: 'center', behavior: sinMovimiento() ? 'auto' : 'smooth' });
  if (campo) campo.focus({ preventScroll: true });
  return true;
}

export function ResultadoEstable({ desactualizado, children }) {
  return <div aria-live="polite" data-resultado-estable data-desactualizado={desactualizado ? 'true' : undefined}>
    {desactualizado && <div className="cc-aviso-desactualizado" role="status">
      <p><strong>Resultado sin actualizar</strong> — corrige el campo marcado para incluir tus cambios.</p>
      <button type="button" className="cc-boton-ley" onClick={irAlCampoMarcado}>Ir al campo ↑</button>
    </div>}
    <ContextoDesactualizado.Provider value={Boolean(desactualizado)}>
      <div className={desactualizado ? 'cc-resultado-atenuado' : undefined}>{children}</div>
    </ContextoDesactualizado.Provider>
  </div>;
}

// Botón persistente al final del formulario: lleva al resultado, al campo que falta corregir
// o al primer dato pendiente.
export function BotonVerResultado() {
  const ir = (evento) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const raiz = evento.currentTarget.closest('[data-calc-directo]') || document;
    if (raiz.querySelector('[aria-invalid="true"], .cc-error:not(:empty)')) { irAlCampoMarcado(evento); return; }
    const resultado = raiz.querySelector('[data-resultado-claro], [data-menos-de-un-anio]');
    if (resultado) { resultado.scrollIntoView({ block: 'start', behavior: sinMovimiento() ? 'auto' : 'smooth' }); return; }
    const pendiente = [...raiz.querySelectorAll('input:not([type=radio]):not([type=checkbox])')].find((i) => !i.value && i.getClientRects().length);
    if (pendiente) { pendiente.scrollIntoView({ block: 'center' }); pendiente.focus({ preventScroll: true }); }
  };
  return <button type="button" className="cc-boton cc-boton-ver" onClick={ir}>Ver resultado / Recalcular</button>;
}

export function RestablecerLey({ onClick }) {
  return <p className="cc-mas"><button type="button" className="cc-enlace" onClick={onClick}>Restablecer valores de ley</button></p>;
}

// Registra el evento GA4 «calcular_<id>» cuando aparece (o cambia de modo) un resultado.
export function useEventoResultado(calculadora, hayResultado, modo) {
  useEffect(() => {
    if (hayResultado) registrarResultado(calculadora, modo);
    else olvidarResultado(calculadora);
  }, [calculadora, hayResultado, modo]);
}

// Fecha de hoy para el «último día de trabajo». Las calculadoras laborales cubren salidas desde el 1 de enero de 2026.
export function hoyDesde2026() {
  const iso = hoyISO();
  return iso < '2026-01-01' ? '2026-01-01' : iso;
}
export function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Último día que aceptan los campos de fecha: el 31 de diciembre del año en curso.
export function finDeAnioEnCurso() {
  return `${Math.max(2026, new Date().getFullYear())}-12-31`;
}
// Se conserva por compatibilidad; ya no limita a 2026.
export function hoy2026() {
  return hoyDesde2026();
}

export function Contenedor({ children }) {
  return <div data-calc-directo>{children}</div>;
}

export const ACTUALIZADO_2026 = '2026-11-09';
