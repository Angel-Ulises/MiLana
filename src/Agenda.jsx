import { useState, useMemo, useId, useRef } from 'react';
import {
  CONCEPTOS, MAX_FILAS, aCentavos, agendaVacia, calcularAgenda, diasMes, ejemplo,
  esMes, grupo, guardarAgenda, leerAgenda, mesActual, montoFirmado, moverMes, repetir
} from './lib/agenda.js';
import { mxn, Descargar } from './planControls.jsx';
import Cambio from './Cambio.jsx';
import './agenda.css';

const pesos = n => mxn(n/100);
const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const mesTexto = mes => meses[Number(mes.slice(-2))-1] + ' ' + mes.slice(0,4);
const fechaBreve = (mes,dia) => dia+' de '+mesTexto(mes).split(' ')[0].toLowerCase();
const nombre = fila => CONCEPTOS[fila.concepto][0];
const red = n => n<0 ? 'ag-rojo' : '';

function abrir(mes, demo=false) {
  const base = leerAgenda(mes);
  if (demo && base.origen===null) return {...base,agenda:ejemplo(mes),demo:true};
  return base;
}

// Al cambiar de herramienta, el borrador sigue en memoria. No se guarda al escribir.
export function useAgenda() {
  const [mes,setMes] = useState(mesActual);
  const [libro,setLibro] = useState({});
  const pagina = useMemo(()=>libro[mes] || abrir(mes, mes===mesActual()),[libro,mes]);
  const cambiar = nueva => setLibro(l=>({...l,[mes]:nueva}));
  const editar = agenda => cambiar({...pagina,agenda,aviso:'',sucio:true});
  function navegar(destino) {
    if (!esMes(destino)) return;
    setLibro(l=>({...l,[mes]:pagina,[destino]:l[destino]||abrir(destino)}));
    setMes(destino);
  }
  function guardar(borrar=false) {
    const cambio=guardarAgenda(mes,borrar?null:pagina.agenda,pagina.origen);
    if(cambio.aviso) cambiar({...pagina,aviso:cambio.aviso});
    else cambiar({agenda: borrar?agendaVacia():pagina.agenda, origen:cambio.origen,
      aviso:borrar?'Se borró este mes del dispositivo.':'Mes guardado en este navegador.'});
    return !cambio.aviso;
  }
  function copiar() {
    const previo=moverMes(mes,-1);
    const previoReal=libro[previo]||leerAgenda(previo);
    if (previoReal.demo || !previoReal.agenda.filas.length) {
      cambiar({...pagina,aviso:'El mes anterior no tiene movimientos propios para copiar.'});
      return;
    }
    cambiar({...pagina,sucio:true,agenda:{ ...repetir(previoReal.agenda,mes),inicial:pagina.agenda.inicial },
      aviso:'Copiamos los movimientos como pendientes. Las fechas que no existen se ajustaron al último día.'});
  }
  return {mes,pagina,navegar,guardar,copiar,editar,
    iniciar:conservar=>cambiar({origen:pagina.origen,agenda:conservar?pagina.agenda:agendaVacia(),sucio:conservar})};
}

function Curva({datos,mes}) {
  const {serie,diaMinimo,primerRojo}=datos;
  const fin=serie.length-1;
  const [seleccion,elegir]=useState(null);
  const d=seleccion??(primerRojo>0?diaMinimo:fin);
  const mayor=Math.max(0,...serie), menor=Math.min(0,...serie);
  const x=dia=>10+380*dia/fin;
  const y=v=>12+98*(mayor-v)/(mayor-menor||1);
  const camino=serie.map((s,i)=> i===0?'M10 '+y(s):'H'+x(i)+'V'+y(s)).join(' ');
  const id=useId().replace(/:/g,'');
  const etiqueta=d===0?'Al inicio':fechaBreve(mes,d);
  return <div className="ag-curva">
    <div><span>Saldo al cierre de cada día</span><b className={red(serie[d])}>{etiqueta} · {pesos(serie[d])}</b></div>
    <div className="ag-trazo">
      <svg viewBox="0 0 400 126" aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#219682" stopOpacity=".26"/><stop offset="100%" stopColor="#219682" stopOpacity=".03"/>
          </linearGradient>
          <clipPath id={id+'-neg'}><rect x="0" y={y(0)} width="400" height="130"/></clipPath>
        </defs>
        <path d={'M10 '+y(0)+'H390'} stroke="#8ba9b4" strokeDasharray="4 4"/>
        <path d={camino+' V'+y(0)+' H10Z'} fill={'url(#'+id+')'}/>
        <path d={camino} fill="none" stroke="#087363" strokeWidth="2.6" strokeLinejoin="round"/>
        <path d={camino} fill="none" stroke="#b23826" strokeWidth="3" clipPath={'url(#'+id+'-neg)'}/>
        <path d={'M'+x(d)+' 6V119'} stroke="#536c80" strokeDasharray="3 3"/>
        <circle cx={x(d)} cy={y(serie[d])} r="5" fill={serie[d]<0?'#ae3322':'#122e49'} stroke="white" strokeWidth="2"/>
      </svg>
      <input type="range" aria-label="Consultar saldo por día" aria-valuetext={etiqueta+', '+pesos(serie[d])}
        min="0" max={fin} step="1" value={d} onChange={e=>elegir(+e.target.value)}/>
    </div>
    <div className="ag-eje"><span>Inicio</span><span>Desliza para ver cada día</span><span>{fin}</span></div>
  </div>;
}

function Editor({mes, actual, guardar, cancelar}) {
  const [tipo,tipoNuevo]=useState(actual?.concepto||'sueldo');
  const [dia,fecha]=useState(String(actual?.dia||''));
  const [monto,importe]=useState(actual?String(actual.importe/100):'');
  const [hecho,marcar]=useState(actual?.hecho||false);
  const [fallo,error]=useState('');
  function enviar(e) {
    e.preventDefault();
    if(!/^\d{1,2}$/.test(dia)|| +dia<1 || +dia>diasMes(mes)) return error('Escribe un día del 1 al '+diasMes(mes)+'.');
    if(!aCentavos(monto)) return error('Usa un monto mayor que cero con hasta dos decimales.');
    guardar({dia:+dia,concepto:tipo,importe:aCentavos(monto),hecho});
  }
  return <form noValidate className="ag-editor" onSubmit={enviar} onKeyDown={e=>{if(e.key==='Escape') cancelar()}}>
    <label>Concepto<select autoFocus value={tipo} onChange={e=>tipoNuevo(e.target.value)}>
      {Object.entries(CONCEPTOS).map(([clave,[titulo,clase]])=><option key={clave} value={clave}>{clase==='entrada'?'+':'−'} {titulo}</option>)}
    </select></label>
    <div className="ag-par">
      <label>Día del mes<input type="number" inputMode="numeric" placeholder="15" min="1" max={diasMes(mes)} value={dia} onChange={e=>fecha(e.target.value)}/></label>
      <label>Monto en pesos<input type="number" inputMode="decimal" min=".01" step=".01" placeholder="0.00" value={monto} onChange={e=>importe(e.target.value)}/></label>
    </div>
    <label className="ag-check"><input type="checkbox" checked={hecho} onChange={e=>marcar(e.target.checked)}/>Ya se realizó</label>
    {fallo && <p className="ag-rojo" role="alert">{fallo}</p>}
    <div className="ag-botones"><button className="mp-action" type="submit">{actual?'Aplicar cambios':'Agregar movimiento'}</button>
      <button className="mp-link" type="button" onClick={cancelar}>Cancelar</button>
    </div>
  </form>;
}

function PanelMes({control,llevar}) {
  const {mes,pagina,guardar,copiar,editar,iniciar} = control;
  const {agenda,demo,origen,sucio,aviso} = pagina;
  const {filas}=agenda;
  const [borrado,deshacer]=useState(null);
  const [confirmar,confirmacion]=useState(false);
  const [elegirInicio,preguntar]=useState(false);
  const [indice,abrirEditor]=useState(null);
  const [pendientes,filtrar]=useState(false);
  const [inicial,capturar]=useState(String(agenda.inicial/100));
  const dialogo=useRef(null);
  const resumen=useRef(null);
  const datos=useMemo(()=>calcularAgenda(mes,agenda),[mes,agenda]);
  const {disponible,cierre,serie,primerRojo,diaMinimo,minimo,sumas,presupuesto}=datos;
  const invalido = aCentavos(inicial)===null;
  const orden=filas.map((f,i)=>({...f,i})).sort((a,b)=>a.dia-b.dia || a.i-b.i);
  const visibles=orden.filter(f=>!pendientes||!f.hecho);
  const filasCSV=orden.map(f=>[
    f.dia,...['entrada','gasto','deuda','ahorro'].map(g=>grupo(f)===g?f.importe/100:0),
    Number(f.hecho),serie[f.dia]/100
  ]);
  function empezar(conservar=false) {
    iniciar(conservar);
    if (!conservar) capturar('0');
    filtrar(false);
    deshacer(null);
    preguntar(false);
  }
  function cambiar(nuevas) {
    editar({...agenda,filas:nuevas});
    deshacer(null);
    confirmacion(false);
  }
  function mostrar(i) {
    abrirEditor(i);
    dialogo.current.showModal();
  }
  function cerrar() {
    dialogo.current.close();
    abrirEditor(null);
  }
  const grande=Object.values(presupuesto).some(n=>n>100000000);
  return <>
    <div className="ag-aviso" ref={resumen}>
      <span aria-live="polite">{demo?'Ejemplo editable':sucio?'Cambios sin guardar':origen?'Guardado en este navegador':'Solo en esta pantalla'}</span>
      {demo ? <button className="mp-action" onClick={()=>sucio?preguntar(!elegirInicio):empezar()}>Usar mis datos</button>
        : <button className="mp-action" disabled={invalido||(!sucio&&!!origen)} onClick={()=>guardar()}>{origen?'Guardar cambios':'Guardar mes'}</button>}
    </div>
    {demo && elegirInicio && <div className="ag-nota" role="group" aria-label="Elige cómo empezar">
      <b>Hiciste cambios en el ejemplo.</b> Puedes conservar todos los movimientos que ves, incluidos los del ejemplo.
      <div className="ag-botones">
        <button className="mp-link" disabled={invalido} onClick={()=>empezar(true)}>Conservar todo</button>
        <button className="mp-link" onClick={()=>empezar()}>Empezar en blanco</button>
        <button className="mp-link" onClick={()=>preguntar(false)}>Cancelar</button>
      </div>
    </div>}
    {aviso && <p role="status" className="ag-nota">{aviso}</p>}
    <div className="mp-panel ag-columnas">
      <section className="mp-result ag-saldo" aria-label="Resumen del mes">
        <label className="ag-inicial">Saldo al iniciar el mes
          <span>$ <input type="number" min="0" step=".01" inputMode="decimal" aria-invalid={invalido}
            value={inicial} onChange={e=>{
              const v=e.target.value;
              capturar(v);
              if(aCentavos(v)!==null) editar({...agenda,inicial:aCentavos(v)});
            }}/></span>
        </label>
        {invalido ? <p role="alert" className="ag-rojo">Escribe un saldo inicial de 0 a 100 millones con hasta dos decimales.</p> : <>
          <div className={'ag-totales'+(Math.max(Math.abs(disponible),Math.abs(cierre))>=1e8?' ag-largos':'')} aria-live="polite">
            <div><span>Saldo registrado</span><strong className={red(disponible)}>{pesos(disponible)}</strong></div>
            <div><span>Cierre previsto</span><strong className={red(cierre)}>{pesos(cierre)}</strong></div>
          </div>
          {filas.length>0 ? <>
            <Curva key={String(!!demo)} datos={datos} mes={mes}/>
            <div className={'ag-nota'+(primerRojo>0?' ag-faltante':'')} role="status">
              {primerRojo>0 ? <>
                <b>El {fechaBreve(mes,primerRojo)} te faltarían {pesos(-serie[primerRojo])}.</b>
                {minimo<serie[primerRojo] ? ' El mayor faltante sería de '+pesos(-minimo)+' el día '+diaMinimo+'.' :
                  ' Revisa qué pago podrías mover o cuánto necesitas apartar antes.'}
              </> : <><b>El saldo previsto cubre los pagos.</b> Tu saldo más bajo al cierre sería {pesos(minimo)} el día {diaMinimo}.</>}
            </div>
          </> : <p>Registra cuándo cobras y qué días pagas para ver cómo cambia tu saldo.</p>}
          <details><summary>Desglose y forma de cálculo</summary>
            <dl>{[['Ingresos',sumas.entrada],['Gastos',sumas.gasto],['Deudas',sumas.deuda],['Ahorro apartado',sumas.ahorro]].map(([k,v])=>
              <div key={k}><dt>{k}</dt><dd>{pesos(v)}</dd></div>)}</dl>
            <p>El saldo registrado incluye el dinero inicial y los movimientos marcados. El cierre toma todos los movimientos una sola vez, también los pendientes. La gráfica usa el final de cada día, sin distinguir las horas de cobro y pago.</p>
            {filas.length>0 && <Descargar nombre={'agenda-'+mes} columnas={['Día','Ingresos','Gastos','Deudas','Apartado','Realizado (1 sí / 0 no)','Saldo al cierre del día']} filas={filasCSV}/>}
          </details>
          {filas.length>0 && !grande && <button className="mp-link" onClick={()=>llevar(presupuesto,mes,demo)}>Usar estos totales en Mi mes →</button>}
        </>}
      </section>
      <section className="mp-form ag-movs" aria-label="Movimientos del mes">
        <div className="ag-linea"><h2>Movimientos</h2>
          <button className="mp-action" onClick={()=>mostrar(-1)} disabled={filas.length>=MAX_FILAS}>+ Agregar</button></div>
        {filas.length>=MAX_FILAS && <p>Límite de {MAX_FILAS} movimientos por mes.</p>}
        {filas.length>0 ? <>
          <div className="ag-filtros" role="group" aria-label="Filtrar movimientos">
            <button aria-pressed={!pendientes} onClick={()=>filtrar(false)}>Todos ({filas.length})</button>
            <button aria-pressed={pendientes} onClick={()=>filtrar(true)}>Pendientes ({datos.pendientes})</button>
          </div>
          <p className="ag-ayuda">Marca lo que ya cobraste o pagaste. Toca un concepto para editarlo.</p>
        </> : <>
          <p>Empieza con tu próxima quincena, renta o pago de tarjeta.</p>
          {esMes(moverMes(mes,-1)) && <button className="mp-link" onClick={copiar}>Copiar movimientos del mes anterior</button>}
        </>}
        {filas.length>=MAX_FILAS && <p role="status">Llegaste al límite de {MAX_FILAS} movimientos de este mes.</p>}
        {borrado && <div role="status" className="ag-linea">Movimiento eliminado
          <button className="mp-link" onClick={()=>cambiar(borrado)}>Deshacer</button></div>}
        <Cambio opcion={Number(pendientes)}>
          {pendientes && !visibles.length && filas.length>0 && <p>Todos tus movimientos están marcados.</p>}
          <ul className="ag-lista">
            {visibles.map(f=>{
              const desc=nombre(f)+' del día '+f.dia+', '+pesos(f.importe);
              return <li key={f.i}>
                <label className="ag-marca"><input type="checkbox" checked={f.hecho} aria-label={'Realizado. '+desc}
                  onChange={()=>cambiar(filas.map((x,i)=>i===f.i?{...x,hecho:!x.hecho}:x))}/></label>
                <button className="ag-concepto" aria-label={'Editar '+desc} onClick={()=>mostrar(f.i)}>
                  <span><b>{nombre(f)}</b><small>Día {f.dia} · {f.hecho?'Realizado':'Pendiente'}</small></span>
                  <strong className={grupo(f)==='entrada'?'ag-verde':''}>{grupo(f)==='entrada'?'+':''}{pesos(montoFirmado(f))}</strong>
                </button>
                <button className="ag-quitar" aria-label={'Quitar '+desc} onClick={()=>{cambiar(filas.filter((_,i)=>i!==f.i));deshacer(filas)}}>×</button>
              </li>;
            })}
          </ul>
        </Cambio>
      </section>
    </div>
    {!demo && sucio && <button type="button" className="mp-link ag-regreso"
      onClick={()=>{
        resumen.current.querySelector('button').focus({preventScroll:true});
        resumen.current.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      }}>Volver al resumen para guardar ↑</button>}
    <div className="ag-pie">
      <p>{demo?'El ejemplo se puede modificar. Elige «Usar mis datos» para empezar en blanco.':'Guarda cada mes solo si usas un dispositivo privado. Esta agenda no se sincroniza y los cambios sin guardar se pierden al recargar o salir.'}</p>
      {origen && (confirmar ? <div className="ag-botones"><b>¿Eliminar {mesTexto(mes)} y su borrador?</b>
          <button className="mp-link" onClick={()=>{if(guardar(true)){capturar('0');filtrar(false);deshacer(null)}confirmacion(false)}}>Sí, eliminar</button>
          <button className="mp-link" onClick={()=>confirmacion(false)}>Cancelar</button></div> :
        <button className="mp-link" onClick={()=>confirmacion(true)}>Borrar este mes</button>)}
    </div>
    <dialog className="ag-dialogo" ref={dialogo} onCancel={()=>abrirEditor(null)} aria-label="Movimiento de la agenda">
      {indice!==null && <>
        <h2>{indice<0?'Nuevo movimiento':'Editar movimiento'}</h2>
        <p>{mesTexto(mes)}{demo?' · Ejemplo':''}</p>
        <Editor mes={mes} actual={filas[indice]} cancelar={cerrar} guardar={f=>{
          cambiar(indice<0?[...filas,f]:filas.map((a,i)=>i===indice?f:a));
          filtrar(false);
          cerrar();
        }}/>
      </>}
    </dialog>
  </>;
}

export default function Agenda({control,llevar}) {
  const {mes,navegar}=control;
  return <div className="ag">
    <div className="ag-nav" role="group" aria-label="Mes de la agenda">
      <button disabled={!esMes(moverMes(mes,-1))} aria-label="Mes anterior" onClick={()=>navegar(moverMes(mes,-1))}>‹</button>
      <strong aria-live="polite">{mesTexto(mes)}</strong>
      <button disabled={!esMes(moverMes(mes,1))} aria-label="Mes siguiente" onClick={()=>navegar(moverMes(mes,1))}>›</button>
    </div>
    <Cambio opcion={Number(mes.replace('-',''))*2+Number(!control.pagina.demo)}>
      <PanelMes key={mes} control={control} llevar={llevar}/>
    </Cambio>
  </div>;
}
