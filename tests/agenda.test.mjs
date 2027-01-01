import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_FILAS, aCentavos, agendaVacia, calcularAgenda, diasMes, ejemplo, esMes,
  guardarAgenda, leerAgenda, mesActual, moverMes, repetir, validarAgenda
} from '../src/lib/agenda.js';
import { presupuesto } from '../src/lib/planPersonal.js';

const mes='2027-01';
test('La agenda respeta el mes de México, los años bisiestos y el cambio de año',()=>{
  assert.equal(mesActual(new Date('2027-01-01T03:12:00Z')),'2026-12');
  assert.equal(moverMes(mes,-1),'2026-12');
  assert.equal(moverMes('2026-12',1),mes);
  assert.equal(diasMes('2028-02'),29);
  assert.equal(diasMes('2027-02'),28);
  assert.equal(esMes('2027-13'),false);
  assert.throws(()=>diasMes('2027-00'));
});

test('El plan avisa de un faltante entre quincenas aun cuando el mes termina en positivo',()=>{
  const agenda=ejemplo(mes);
  const r=calcularAgenda(mes,agenda);
  assert.equal(r.disponible,1170000);
  assert.equal(r.cierre,520000);
  assert.equal(r.primerRojo,12);
  assert.equal(r.diaMinimo,12);
  assert.equal(r.minimo,-60000);
  assert.equal(r.pendientes,6);
  assert.equal(r.serie[14],-60000);
  assert.equal(r.serie[15],840000);
  assert.equal(r.serie.length,32);
  // Marcar el pago no lo vuelve a restar en el plan.
  agenda.filas[1].hecho=true;
  const nuevo=calcularAgenda(mes,agenda);
  assert.equal(nuevo.pendientes,5);
  assert.equal(nuevo.disponible,520000);
  assert.deepEqual(nuevo.serie,r.serie);
});

test('Mi mes recibe ingresos y pagos sin duplicar el ahorro, las deudas ni el saldo inicial',()=>{
  const a=ejemplo(mes);
  const r=calcularAgenda(mes,a);
  assert.deepEqual(r.presupuesto,{ingreso:18000,gastos:12500,pagos:3000});
  assert.equal(presupuesto(r.presupuesto).libre*100+a.inicial,r.cierre);
  assert.equal(calcularAgenda(mes,agendaVacia()).primerRojo,-1);
});

test('Se agrupan los movimientos del mismo día y se conserva cada centavo',()=>{
  const filas=[
    {dia:10,concepto:'ahorro',importe:33,hecho:false},
    {dia:2,concepto:'compras',importe:21,hecho:true},
    {dia:2,concepto:'ingreso',importe:20,hecho:true},
    {dia:11,concepto:'otro',importe:10,hecho:false}
  ];
  const r=calcularAgenda(mes,{inicial:1,filas});
  assert.equal(r.serie[2],0);
  assert.equal(r.disponible,0);
  assert.equal(r.primerRojo,10);
  assert.equal(r.diaMinimo,11);
  assert.equal(r.cierre,-43);
  assert.deepEqual(calcularAgenda(mes,{inicial:1,filas:filas.reverse()}),r);
});

test('Copiar de enero a febrero respeta el último día y deja pendientes sin heredar el saldo',()=>{
  const enero=ejemplo(mes);
  const feb=repetir(enero,'2027-02');
  assert.equal(feb.inicial,0);
  assert.equal(feb.filas.at(-1).dia,28);
  assert.ok(feb.filas.every(f=>!f.hecho));
  assert.equal(enero.filas[0].hecho,true);
  assert.equal(enero.filas.at(-1).dia,31);
});

test('El editor rechaza importes imprecisos, días inexistentes, conceptos externos y listas enormes',()=>{
  assert.equal(aCentavos('0.29'),29);
  assert.equal(aCentavos('100000000.00'),1e10);
  for(const v of ['100000000.01','-1','0.009','1e6','',null,NaN]) assert.equal(aCentavos(v),null);
  const f=ejemplo(mes).filas[0];
  for (const cambio of [{dia:29},{hecho:1},{importe:0},{importe:2.5},{concepto:'constructor'},{concepto:'__proto__'}])
    assert.equal(validarAgenda('2027-02',{inicial:0,filas:[{...f,...cambio}]}),false);
  assert.equal(validarAgenda(mes,{inicial:0,filas:Array(MAX_FILAS+1).fill(f)}),false);
});

test('Lectura sin escritura, guardado manual por mes, conflicto entre pestañas y borrado selectivo',t=>{
  const actual=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>actual ? Object.defineProperty(globalThis,'localStorage',actual) : delete globalThis.localStorage);
  const copia=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>copia.get(k)??null, setItem:(k,v)=>copia.set(k,v), removeItem:k=>copia.delete(k)
  }});
  assert.equal(leerAgenda(mes).origen,null);
  assert.equal(copia.size,0);
  const a=ejemplo(mes);
  const {origen}=guardarAgenda(mes,a,null);
  guardarAgenda('2027-02',agendaVacia(),null);
  assert.deepEqual(leerAgenda(mes).agenda,a);
  assert.match(guardarAgenda(mes,agendaVacia(),null).aviso,/pestaña/);
  assert.match(guardarAgenda(mes,null,null).aviso,/pestaña/);
  assert.equal(guardarAgenda(mes,null,origen).origen,null);
  assert.equal(copia.size,1);
  copia.set('ml-agenda-v1-'+mes,'{');
  const corrupta=leerAgenda(mes);
  assert.match(corrupta.aviso,/copia/);
  assert.equal(guardarAgenda(mes,null,corrupta.origen).origen,null);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('bloqueado')}});
  assert.match(leerAgenda(mes).aviso,/sin guardar/);
  assert.match(guardarAgenda(mes,a,null).aviso,/no permitió/);
});
