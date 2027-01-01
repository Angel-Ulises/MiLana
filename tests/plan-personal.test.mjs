import { calcularAguinaldo } from '../src/lib/calculos-revisados.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { presupuesto, compararDeuda, metaAhorro, estimarCetes, pasarAporte, recibirAporte } from '../src/lib/planPersonal.js';
import { proyectarInversion } from '../src/lib/investmentProjection.js';
import { SUBASTA } from '../src/data/subasta.js';

test('Presupuesto distingue una cifra sin llenar de un cero y conserva centavos', () => {
  assert.equal(presupuesto({ingreso:10,gastos:'',pagos:5}),null);
  assert.equal(presupuesto({ingreso:10,gastos:-1,pagos:5}),null);
  assert.deepEqual(presupuesto({ingreso:'0.30',gastos:'.1',pagos:'0.20'}),null);
  assert.deepEqual(presupuesto({ingreso:'0.30',gastos:'0.10',pagos:'0.20'}),{total:.3,libre:0});
  assert.equal(presupuesto({ingreso:0,gastos:10,pagos:5}).libre,-15);
});

test('Meta redondea hacia arriba y no pide ahorrar si ya se alcanzó',()=>{
  assert.equal(metaAhorro({objetivo:100,ahorro:0,plazo:3}).mensual,33.34);
  assert.equal(metaAhorro({objetivo:100,ahorro:150,plazo:3}).mensual,0);
  assert.equal(metaAhorro({objetivo:100,ahorro:0,plazo:0}),null);
});

test('Amortización limita la última cuota, conserva capital y distingue deuda que no baja',()=>{
  const caso={saldo:'1000',tasa:'12',pago:'500',extra:'100'};
  const {base,conExtra}=compararDeuda(caso);
  assert.equal(base.meses,3);
  assert.deepEqual(conExtra.filas,[[1,600,10,590,410],[2,414.1,4.1,410,0]]);
  assert.equal(conExtra.total,1014.1);
  assert.ok(base.intereses>conExtra.intereses);
  assert.equal(compararDeuda({...caso,pago:10}).base.interes,10);
  assert.equal(compararDeuda({...caso,pago:10}).conExtra.filas.at(-1)[4],0);
  assert.equal(compararDeuda({...caso,pago:1,tasa:0}).base.filas,undefined);
  assert.equal(compararDeuda({...caso,pago:500,tasa:0}).base.meses,2);
  assert.equal(compararDeuda({...caso,extra:-1}),null);
});

test('CETES usa la subasta de Banxico y devuelve el remanente por títulos enteros',()=>{
  assert.deepEqual(SUBASTA.plazos,[28,91,182,364]);
  assert.deepEqual(SUBASTA.tasas,[6.5,6.56,6.73,7.03]);
  assert.equal(SUBASTA.fecha,'29 de diciembre de 2026');
  for (const [i,dias] of SUBASTA.plazos.entries()) {
    const r=estimarCetes('10000',SUBASTA.tasas[i],dias);
    assert.ok(r.remanente >= 0 && r.remanente < r.precio);
    assert.equal(r.alVencer,r.titulos*10);
    assert.ok(Math.abs(r.total-10000-r.ganancia)<1e-8);
  }
  assert.equal(estimarCetes('10000',6.50,28).titulos,1005);
  assert.equal(estimarCetes('',6.50,28),null);
});

test('La trayectoria anual coincide con el saldo de los tres escenarios y valida su orden',()=>{
  const caso={inicial:10000,mensual:0,anos:2,inflacion:3,costoAnual:0,tasas:[-5,10,15]};
  const r=proyectarInversion(caso);
  assert.equal(r.escenarios[1].final.toFixed(2),'12100.00');
  for(const linea of r.escenarios){
    assert.equal(linea.historial.length,3);
    assert.equal(linea.historial.at(-1).saldo,linea.final);
    assert.equal(linea.historial.at(-1).real,linea.real);
  }
  assert.ok(proyectarInversion({...caso,tasas:[10,5,0]}).error);
});

test('La aportación es de un solo uso, vence y tolera el almacenamiento bloqueado',()=>{
  const valores=new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  try {
    Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
      setItem:(k,v)=>valores.set(k,v),getItem:k=>valores.get(k),removeItem:k=>valores.delete(k),
    }});
    assert.equal(pasarAporte(-1),false);
    assert.equal(pasarAporte(122.5),true);
    assert.equal(recibirAporte(),'122.5');
    assert.equal(recibirAporte(),null);
    pasarAporte(200);
    valores.set([...valores.keys()][0],JSON.stringify({cantidad:200,fecha:Date.now()-301000}));
    assert.equal(recibirAporte(),null);
    Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get(){throw Error('bloqueado')}});
    assert.equal(pasarAporte(200),false);
    assert.equal(recibirAporte(),null);
  } finally {
    if(original) Object.defineProperty(globalThis,'sessionStorage',original);
    else delete globalThis.sessionStorage;
  }
});

test('Aguinaldo de 2027 no cuenta días de 2026 ni acepta ingresos de 2028', () => {
  const calc = ingreso => calcularAguinaldo({ salario:'18000', ejercicio:2027, ingreso });
  assert.equal(calc('2026-12-20').bruto, 9000);
  assert.equal(calc('2027-12-31').diasPeriodo, 1);
  assert.throws(() => calc('2028-01-01'));
});
