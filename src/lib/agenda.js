// Sólo categorías cerradas e importes en centavos. El calendario es civil, sin horas.
export const CONCEPTOS = {
  sueldo: ['Sueldo', 'entrada'], ingreso: ['Otro ingreso', 'entrada'],
  renta: ['Vivienda', 'gasto'], compras: ['Despensa', 'gasto'],
  servicio: ['Servicios', 'gasto'], traslado: ['Transporte', 'gasto'],
  salud: ['Salud', 'gasto'], otro: ['Otro gasto', 'gasto'],
  deuda: ['Pago de deuda', 'deuda'], ahorro: ['Apartar ahorro', 'ahorro'],
};
export const MAX_FILAS = 250;

export function mesActual(fecha = new Date()) {
  const f = new Intl.DateTimeFormat('es-MX', {
    year:'numeric', month:'2-digit', timeZone:'America/Mexico_City'
  }).formatToParts(fecha);
  const valor = clave => f.find(x => x.type === clave).value;
  return valor('year') + '-' + valor('month');
}
export const esMes = mes => /^20\d\d-(0[1-9]|1[0-2])$/.test(mes);
export function diasMes(mes) {
  if (!esMes(mes)) throw new RangeError('Mes no válido');
  const [a,m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a,m,0)).getUTCDate();
}
export function moverMes(mes, delta) {
  const [a,m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a,m-1+delta,1)).toISOString().slice(0,7);
}

export function aCentavos(texto) {
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(String(texto))) return null;
  const [pesos, frac=''] = String(texto).split('.');
  const n = Number(pesos)*100+Number(frac.padEnd(2,'0'));
  return n <= 10000000000 ? n : null;
}
export function agendaVacia() { return { inicial:0, filas:[] }; }
export function ejemplo(mes) {
  return { inicial:270000, filas:[
    { dia:1, concepto:'sueldo', importe:900000, hecho:true },
    { dia:3, concepto:'renta', importe:650000, hecho:false },
    { dia:8, concepto:'compras', importe:280000, hecho:false },
    { dia:12, concepto:'deuda', importe:300000, hecho:false },
    { dia:15, concepto:'sueldo', importe:900000, hecho:false },
    { dia:20, concepto:'servicio', importe:120000, hecho:false },
    { dia:diasMes(mes), concepto:'ahorro', importe:200000, hecho:false }
  ] };
}
export function validarAgenda(mes, datos) {
  if (!esMes(mes) || !Number.isSafeInteger(datos?.inicial) || datos.inicial<0 || datos.inicial>1e10 ||
      !Array.isArray(datos.filas) || datos.filas.length>MAX_FILAS) return false;
  const limite=diasMes(mes);
  return datos.filas.every(f => Number.isInteger(f?.dia) && f.dia>=1 && f.dia<=limite &&
    typeof f.concepto==='string' && Object.hasOwn(CONCEPTOS,f.concepto) &&
    Number.isSafeInteger(f.importe) && f.importe>0 && f.importe<=1e10 && typeof f.hecho==='boolean');
}
export function repetir(agenda, mes) {
  const fin=diasMes(mes);
  return { inicial:0, filas:agenda.filas.map(f=>({...f, dia:Math.min(f.dia,fin), hecho:false})) };
}
export const grupo = f => CONCEPTOS[f.concepto][1];
export const montoFirmado = f => (grupo(f)==='entrada' ? 1 : -1)*f.importe;

export function calcularAgenda(mes, agenda) {
  if (!validarAgenda(mes,agenda)) throw new Error('Revisa las fechas y los importes.');
  const { inicial, filas } = agenda;
  const serie = Array(diasMes(mes)+1).fill(0);
  const sumas = {entrada:0,gasto:0,deuda:0,ahorro:0};
  let disponible = inicial, pendientes=0;
  serie[0] = inicial;
  for (const f of filas) {
    const importe = montoFirmado(f);
    serie[f.dia] += importe;
    sumas[grupo(f)] += f.importe;
    if (f.hecho) disponible+=importe;
    else pendientes++;
  }
  for(let d=1;d<serie.length;d++) serie[d]+=serie[d-1];
  const minimo = Math.min(...serie.slice(1));
  const primerRojo = serie.findIndex(x=>x<0);
  const cierre = serie.at(-1);
  const presupuesto = { ingreso:sumas.entrada/100, gastos:(sumas.gasto+sumas.ahorro)/100, pagos:sumas.deuda/100 };
  return { serie, cierre, disponible, pendientes, sumas, minimo, primerRojo, diaMinimo:serie.indexOf(minimo,1), presupuesto };
}

// Cada mes se escribe sólo cuando se pulsa Guardar. Comprobar antes de sobreescribir otra pestaña.
const clave = mes => 'ml-agenda-v1-' + mes;
export function leerAgenda(mes) {
  let origen;
  try { origen=localStorage.getItem(clave(mes)); }
  catch {
    return { agenda:agendaVacia(), origen:null, aviso:'El almacenamiento no está disponible. Puedes usar la agenda sin guardar.' };
  }
  if (origen===null) return { agenda:agendaVacia(), origen };
  try {
    const agenda = JSON.parse(origen);
    if (validarAgenda(mes,agenda)) return { agenda, origen };
  } catch { /* Conservamos el original para que se pueda borrar sin pisar cambios de otra pestaña. */ }
  return { agenda:agendaVacia(), origen, aviso:'La copia guardada no se pudo leer. Puedes borrarla y empezar de nuevo.' };
}
export function guardarAgenda(mes, agenda, origen) {
  if (!esMes(mes) || (agenda!==null && !validarAgenda(mes,agenda))) return {aviso:'Revisa los movimientos de este mes.'};
  try {
    if (localStorage.getItem(clave(mes))!==origen)
      return {aviso:'Otra pestaña cambió la copia guardada. Descarga tus movimientos antes de recargar.'};
    if (agenda===null) { localStorage.removeItem(clave(mes)); return {origen:null}; }
    const copia=JSON.stringify(agenda);
    localStorage.setItem(clave(mes),copia);
    return {origen:copia};
  } catch {
    return {aviso:'Este navegador no permitió el cambio. Tus datos siguen en esta pantalla.'};
  }
}
