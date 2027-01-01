import Cambio from './Cambio.jsx';
import Agenda, { useAgenda } from './Agenda.jsx';
import { useEffect, useState } from 'react';
import { presupuesto, compararDeuda, metaAhorro } from './lib/planPersonal.js';
import { CampoPlan, Barra, AbrirInversion, Descargar, mxn } from './planControls.jsx';

const ejemplos = {
  mes: {ingreso:'18000', gastos:'11500', pagos:'2000'},
  deuda: {saldo:'20000', tasa:'36', pago:'1500', extra:'500'},
  meta: {objetivo:'30000', ahorro:'6000', plazo:'12'},
};
const opciones = [
  ['mes','Mi mes','¿Cuánto me queda?'],
  ['deuda','Deuda','¿Cuándo liquido?'],
  ['meta','Ahorro','¿Cuánto aparto?'],
  ['agenda','Agenda','¿Cuándo cobro y pago?'],
];
const entrada = () => opciones.find(([id])=>typeof location!=='undefined' && location.hash==='#'+id)?.[0] || 'mes';

function Total({titulo, valor, alerta, children}) {
  return <div className={'mp-importe'+(alerta?' mp-alerta':'')} aria-live="polite">
    <span>{titulo}</span><strong>{valor}</strong>{children}
  </div>;
}

function Mes({datos, usarSaldo}) {
  const r = presupuesto(datos);
  if (!r) return <Incompleto/>;
  const {libre, total} = r;
  return <>
    <Total titulo={libre < 0 ? 'Te faltan al mes' : 'Disponible al mes'} valor={mxn(Math.abs(libre))} alerta={libre<0}>
      <Barra partes={[+datos.gastos, +datos.pagos, libre]}/>
      <div className="mp-legend"><span>Gastos</span><span>Deudas</span>{libre>0 && <span>Disponible</span>}</div>
      <dl><div><dt>Gastos y pagos</dt><dd>{mxn(total)}</dd></div>
        <div><dt>Saldo anual si se repite</dt><dd>{mxn(libre*12)}</dd></div></dl>
    </Total>
    {libre>0 ? <>
      <p>Prueba qué pasaría si apartaras este saldo cada mes.</p>
      <button type="button" className="mp-action" onClick={()=>usarSaldo(libre)}>Probar una meta →</button>
      <AbrirInversion cantidad={libre}>Simular con este saldo mensual</AbrirInversion>
    </> : <p>{libre<0?'Tus gastos y pagos superan tus ingresos.':'No queda margen para imprevistos.'} <a href="/finanzas/presupuesto">Revisar gastos por separado →</a></p>}
  </>;
}

function Incompleto() {
  return <p role="status">Completa los campos con importes válidos. Si un gasto o un abono no aplica, escribe 0.</p>;
}

function Deuda({datos}) {
  const r = compararDeuda(datos);
  if (!r) return <p role="status">Indica saldo y pago mayores a cero, una tasa de 0 a 300% y un abono extra de 0 o más.</p>;
  const {base,conExtra} = r;
  const plazo = plan => plan.error ? 'Sin liquidar' : plan.meses+' '+(plan.meses===1?'mes':'meses');
  if (conExtra.error) return <div role="status"><p>{conExtra.error}</p>
    {conExtra.interes!=null && <p>Interés del primer mes <b>{mxn(conExtra.interes)}</b>.</p>}</div>;
  const meses = base.meses-conExtra.meses;
  return <>
    <Total titulo="Con el abono extra terminarías en" valor={plazo(conExtra)}>
      <dl><div><dt>Sin abono extra</dt><dd>{plazo(base)}</dd></div>
        <div><dt>Interés con el extra</dt><dd>{mxn(conExtra.intereses)}</dd></div>
        <div><dt>Total que pagarías</dt><dd>{mxn(conExtra.total)}</dd></div>
      </dl>
      {base.error ? <p>Con tu pago normal, sin el abono extra, el saldo no se liquida en 50 años.</p> :
        <p>Ahorrarías <b>{mxn(base.intereses-conExtra.intereses)}</b> en intereses{meses>0?' y '+meses+(meses===1?' mes':' meses'):''}.</p>}
    </Total>
    <details><summary>Ver cómo baja el saldo</summary>
      <div className="mp-scroll" tabIndex="0" role="region" aria-label="Pagos con abono extra">
        <table><thead><tr><th>Mes</th><th>Interés</th><th>Capital</th><th>Saldo</th></tr></thead>
          <tbody>{conExtra.filas.map(([mes,,interes,capital,saldo])=>
            <tr key={mes}><th>{mes}</th><td>{mxn(interes)}</td><td>{mxn(capital)}</td><td>{mxn(saldo)}</td></tr>)}</tbody>
        </table>
      </div>
      <Descargar nombre="pagos" columnas={['Mes','Pago total','Intereses','Capital','Saldo pendiente']} filas={conExtra.filas}/>
    </details>
    <p>Usa la tasa de interés del contrato, distinta del CAT. Se divide entre 12 y se aplica al saldo pendiente. Supone abonos a capital sin penalización. Excluye IVA, comisiones y seguros.</p>
  </>;
}

function Meta({datos, saldo}) {
  const r = metaAhorro(datos);
  if (!r) return <p role="status">Escribe tu meta, el ahorro actual y un plazo de 1 a 480 meses completos.</p>;
  return <>
    <Total titulo="Necesitarías apartar al mes" valor={mxn(r.mensual)}>
      <Barra partes={[r.pendiente,0,+datos.ahorro]}/>
      <div className="mp-legend"><span>Por ahorrar</span><span hidden/><span>Ahorrado</span></div>
      <dl><div><dt>Te faltan</dt><dd>{mxn(r.pendiente)}</dd></div></dl>
      {saldo!=null && r.pendiente>0 && <p>{r.mensual<=saldo?
        'Tu saldo mensual alcanza. Quedarían '+mxn(saldo-r.mensual)+' cada mes.':
        'Con tu saldo mensual faltan '+mxn(r.mensual-saldo)+' al mes. Prueba ampliar el plazo.'}</p>}
    </Total>
    <p>{r.pendiente===0?'Tu ahorro ya cubre esta meta.':'Cálculo sin intereses ni inflación.'}</p>
    {r.mensual>0 && <AbrirInversion cantidad={r.mensual}>Simular esta aportación con interés</AbrirInversion>}
    <a className="mp-link" href="/finanzas/ahorro">Comparar ritmos de ahorro →</a>
  </>;
}

export default function PlanPersonal() {
  const [vista,setVista]=useState(entrada);
  const [valores,setValores]=useState(ejemplos);
  const [saldo,setSaldo]=useState(null);
  const control=useAgenda();
  const [fuente,setFuente]=useState('');
  const posicion=opciones.findIndex(([id])=>id===vista);
  const datos=valores[vista];
  useEffect(()=>{
    const leer=()=>setVista(entrada());
    window.addEventListener('hashchange',leer);
    return ()=>window.removeEventListener('hashchange',leer);
  },[]);
  function ir(id, subir=false) {
    setVista(id);
    window.history.replaceState(window.history.state,'','#'+id);
    if(subir) {
      const titulo=document.querySelector('[data-guided="plan"] h1');
      titulo?.focus({preventScroll:true});
      titulo?.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  function llevar(totales,mes,demo) {
    setValores(prev=>({...prev,mes:Object.fromEntries(Object.entries(totales).map(([k,n])=>[k,String(n)]))}));
    setSaldo(null);
    setFuente((demo?'Ejemplo de la agenda':'Agenda')+' · '+mes.slice(5)+'/'+mes.slice(0,4));
    ir('mes',true);
  }
  function poner(nuevos) {
    if (vista==='mes') {setSaldo(null);setFuente('');}
    setValores({...valores,[vista]:nuevos});
  }
  const campo=(id,label,props)=><CampoPlan label={label} valor={datos[id]} cambiar={v=>poner({...datos,[id]:v})} {...props}/>;
  return <section className="mp m6-top" data-guided="plan">
    <div className="m6-wrap">
      <div className="mp-top">
        <div><div className="m6-kicker">Finanzas personales · MXN</div><Cambio opcion={posicion}><h1 tabIndex="-1" aria-live="polite">{opciones[posicion][2]}</h1></Cambio></div>
        <div className="m6-toggle ml-pestanas ml-cuatro" style={{'--elegida':posicion}} role="group" aria-label="Elige un cálculo">
          {opciones.map(([id,etiqueta])=><button key={id} type="button" aria-pressed={vista===id} onClick={()=>ir(id)}>{etiqueta}</button>)}
        </div>
      </div>
      <Cambio opcion={posicion}>
      {vista==='agenda' ? <Agenda control={control} llevar={llevar}/> : <div className="mp-panel" key={vista}>
        <div className="mp-form">
          <div className="mp-form-head">
            <span>{datos===ejemplos[vista]?'Ejemplo editable':(vista==='mes' && fuente)||'Cambia tus cifras'}</span>
            {datos===ejemplos[vista]?<button type="button" onClick={()=>poner(Object.fromEntries(Object.keys(datos).map(k=>[k,''])))}>Usar mis datos</button>:
              <button type="button" onClick={()=>poner(ejemplos[vista])}>Restaurar ejemplo</button>}
          </div>
          {vista==='mes' ? <>
            {campo('ingreso','Ingreso neto mensual')}
            {campo('gastos','Gastos y apartados sin deudas')}
            {campo('pagos','Pagos de deudas al mes')}
            {fuente && <p>Incluye los apartados de ahorro en gastos. El saldo inicial de la agenda queda fuera del ingreso mensual.</p>}
            <button type="button" className="ag-acceso" onClick={()=>ir('agenda',true)}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></svg>
              <span>Organizar cobros y pagos por fecha</span><b aria-hidden="true">→</b>
            </button>
          </> : vista==='deuda'?<>
            {campo('saldo','Saldo pendiente',{min:.01})}
            {campo('tasa','Tasa anual fija de tu crédito',{unidad:'%',max:300})}
            {campo('pago','Pago mensual habitual',{min:.01})}
            {campo('extra','Abono extra cada mes')}
          </>:<>
            {campo('objetivo','Meta de ahorro',{min:.01})}
            {campo('ahorro','Ya tengo ahorrado')}
            {campo('plazo','Meses para llegar',{unidad:'Meses',entero:true,min:1,max:480})}
            {saldo!=null && <p>Saldo de «Mi mes» para comparar <b>{mxn(saldo)}</b>.</p>}
          </>}
        </div>
        <div className="mp-result">
          {vista==='mes'?<Mes datos={datos} usarSaldo={cantidad=>{setSaldo(cantidad);ir('meta',true);}}/>:
            vista==='deuda'?<Deuda datos={datos}/>:<Meta datos={datos} saldo={saldo}/>}
        </div>
      </div>}
      </Cambio>
      <p className="mp-disclaimer">Las cifras se calculan en tu navegador. <a href="#explorar">Ver más herramientas ↓</a></p>
    </div>
  </section>;
}
