import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { browserReady } from './helpers/chrome-probe.mjs';
import { renderDom } from './helpers/chrome-dom.mjs';

// Aguinaldo muestra un resultado por ejercicio: neto de 2026 o bruto de 2027. En cada estado debe verse
// un solo resultado, con una sola sugerencia y una sola ayuda para reclamar.
const chrome=[process.env.MILANA_CHROME,'/usr/bin/google-chrome','/usr/bin/chromium'].filter(Boolean).find(existsSync);
const dir='__aguinaldo-ejercicios-test';
const fuente='src/__aguinaldo-ejercicios-test.jsx';

test('Chrome: aguinaldo muestra un resultado, una sugerencia y una ayuda en cada ejercicio',async(t)=>{
  if(!browserReady(t,chrome))return;
  mkdirSync(dir,{recursive:true});
  writeFileSync(`${dir}/index.html`,'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/src/__aguinaldo-ejercicios-test.jsx"></script></body></html>');
  writeFileSync(fuente,`import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import App from './App.jsx';
const pause=(ms=160)=>new Promise(r=>setTimeout(r,ms));
const host=document.getElementById('root');
const poner=async(el,valor)=>{
  const proto=el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto,'value').set.call(el,valor);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement?'change':'input',{bubbles:true}));
  await pause();
};
const estados=[];
const anotar=(nombre)=>{
  const rs=[...host.querySelectorAll('[data-resultado-claro]')];
  estados.push({nombre,resultados:rs.length,
    sugerencias:[...host.querySelectorAll('.rc-siguiente')].map(a=>a.getAttribute('href')),
    ayudas:host.querySelectorAll('.rc-reclamo').length,
    etiqueta:rs[0]?.querySelector('.rc-etiqueta')?.textContent,monto:rs[0]?.querySelector('.rc-monto')?.textContent});
};
async function run(){
  history.replaceState({},'','/calculadoras/aguinaldo');
  flushSync(()=>createRoot(host).render(<App />));
  await pause();
  const q=(s)=>host.querySelector('[data-calc-directo] '+s);
  anotar('vacío');
  await poner(q('input[name="sueldo"]'),'12000');
  anotar('2026 año completo');
  await poner(q('#aguinaldo-ejercicio'),'2027');
  anotar('2027 año completo');
  host.querySelectorAll('[data-calc-directo] input[name="periodo"]')[1].click();await pause();
  await poner(q('input[type="date"]'),'2027-07-01');
  anotar('2027 parte del año');
  await poner(q('#aguinaldo-ejercicio'),'2026');
  anotar('de vuelta a 2026');
  document.body.dataset.estados=JSON.stringify(estados);document.body.dataset.done='true';
}
run().catch(e=>{document.body.dataset.done='true';document.body.dataset.error=e.message;});`);
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'silent'});
  await server.listen();
  try{
    const html=await renderDom(chrome,`http://127.0.0.1:${server.httpServer.address().port}/${dir}/index.html`,{waitMs:20000,until:"document.body.dataset.done === 'true'"});
    assert.doesNotMatch(html,/data-error=/, (html.match(/data-error="([^"]*)"/)||[])[1]);
    const estados=JSON.parse(html.match(/data-estados="([^"]*)"/)[1].replaceAll('&quot;','"').replaceAll('&amp;','&'));
    // 2026: 12,000 ÷ 30 × 15 = 6,000, menos ISR. 2027: bruto; desde el 1 de julio, 6,000 × 184 ÷ 365 = 3,024.66.
    const neto={resultados:1,sugerencias:['/finanzas/fondo-emergencia'],ayudas:1,etiqueta:'Te llegan aproximadamente',monto:'$5,633.71'};
    const bruto={resultados:1,sugerencias:['/finanzas#meta'],ayudas:1,etiqueta:'Aguinaldo bruto de 2027'};
    assert.deepEqual(estados,[
      {nombre:'vacío',resultados:0,sugerencias:[],ayudas:0},
      {nombre:'2026 año completo',...neto},
      {nombre:'2027 año completo',...bruto,monto:'$6,000.00'},
      {nombre:'2027 parte del año',...bruto,monto:'$3,024.66'},
      {nombre:'de vuelta a 2026',...neto},
    ]);
  }finally{await server.close();rmSync(dir,{recursive:true,force:true});rmSync(fuente,{force:true});}
});
