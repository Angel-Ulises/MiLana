import {useState} from 'react';
import {pasarAporte} from './lib/planPersonal.js';

const formato = new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'});
export const mxn = n => formato.format(n);

export function AbrirInversion({cantidad, children}) {
  const [fallo, setFallo] = useState(false);
  return <>
    <button type="button" className="mp-link" onClick={()=>{
      if (pasarAporte(cantidad)) window.location.assign('/invertir#simular');
      else setFallo(true);
    }}>{children} <span aria-hidden="true">→</span></button>
    {fallo && <p role="alert">No se pudo trasladar el importe. <a href="/invertir">Captúralo en el simulador</a>.</p>}
  </>;
}

export function Descargar({nombre, columnas, filas}) {
  const descargar = () => {
    // Encabezados fijos y valores numéricos, sin texto libre.
    const datos = [columnas, ...filas.map(fila => fila.map(n => Number(n.toFixed(2))))];
    const csv = datos.map(fila=>fila.join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF',csv], {type:'text/csv;charset=utf-8'}));
    link.download = 'MiLana-'+nombre+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  return <button className="mp-link" type="button" onClick={descargar}>Descargar tabla (CSV) ↓</button>;
}

export function CampoPlan({label, valor, cambiar, unidad='$', min=0, max=100000000, entero=false}) {
  return <label className="mp-field"><span>{label}</span>
    <span><b aria-hidden="true">{unidad}</b>
      <input type="number" inputMode={entero?'numeric':'decimal'} min={min} max={max}
        step={entero?1:.01} value={valor} placeholder="0" onChange={e=>cambiar(e.target.value)} />
    </span>
  </label>;
}

export function Barra({partes}) {
  return <div className="mp-track" aria-hidden="true">
    {partes.map((valor,i)=><i key={i} style={{flexGrow:Math.max(0,valor)}} />)}
  </div>;
}
