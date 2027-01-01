import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { browserReady } from './helpers/chrome-probe.mjs';
import { renderDom } from './helpers/chrome-dom.mjs';

// Encabezado, título, ficha de fuentes y pie deben nombrar el mismo mes que se calcula, también al elegir
// un mes de 2026 en el modo detallado. Febrero de 2027 sigue en enero, con aviso, hasta que haya UMA oficial.
const chrome=[process.env.MILANA_CHROME,'/usr/bin/google-chrome','/usr/bin/chromium'].filter(Boolean).find(existsSync);
const dir='__etiquetas-periodo-test';
const fuente='src/__etiquetas-periodo-test.jsx';

test('Chrome: las etiquetas de ISR y bruto a neto siguen al mes calculado',async(t)=>{
  if(!browserReady(t,chrome))return;
  mkdirSync(dir,{recursive:true});
  writeFileSync(`${dir}/index.html`,`<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/${fuente}"></script></body></html>`);
  writeFileSync(fuente,`import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
const q=new URLSearchParams(location.search), Real=Date, fijo=new Real(q.get('hoy')).getTime();
globalThis.Date=class extends Real{constructor(...a){if(a.length)super(...a);else super(fijo);}static now(){return fijo;}};
const pause=(ms=160)=>new Promise(r=>setTimeout(r,ms));
const host=document.getElementById('root'), estados=[];
const poner=async(el,valor)=>{
  const sel=el instanceof HTMLSelectElement;
  Object.getOwnPropertyDescriptor((sel?HTMLSelectElement:HTMLInputElement).prototype,'value').set.call(el,valor);
  el.dispatchEvent(new Event(sel?'change':'input',{bubbles:true}));await pause();
};
const anotar=()=>{
  const ficha=host.querySelector('.calculator-trust');
  estados.push({h1:host.querySelector('h1').textContent,titulo:document.title,
    ficha:ficha.querySelector('.calculator-trust-head').textContent,
    fuentes:[...ficha.querySelectorAll('li a')].map(a=>a.textContent).filter(x=>/Anexo 8/.test(x)).join('|'),
    pie:host.querySelector('.ml-footer-bottom').textContent,
    monto:host.querySelector('.rc-monto')?.textContent||'',aviso:host.querySelector('.rc-aviso-anio')?.textContent||''});
};
async function run(){
  const { default:App }=await import('./App.jsx');
  history.replaceState({},'',q.get('ruta'));
  flushSync(()=>createRoot(host).render(<App />));await pause();
  await poner(host.querySelector('input[name="sueldo"]'),'12000');anotar();
  for(const mes of (q.get('meses')||'').split(',').filter(Boolean)){
    if(!host.querySelector('#bn-periodo')){[...host.querySelectorAll('button')].find(b=>/gobierno o SEP/.test(b.textContent)).click();await pause();}
    await poner(host.querySelector('#bn-periodo'),mes);anotar();
  }
  if(q.get('meses')){[...host.querySelectorAll('button')].find(b=>/Volver al cálculo rápido/.test(b.textContent)).click();await pause();anotar();}
  document.body.dataset.estados=JSON.stringify(estados);document.body.dataset.done='true';
}
run().catch(e=>{document.body.dataset.error=e.message;document.body.dataset.done='true';});`);
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'silent'});
  await server.listen();
  const abrir=async(ruta,hoy,meses='')=>{
    const html=await renderDom(chrome,`http://127.0.0.1:${server.httpServer.address().port}/${dir}/index.html?${new URLSearchParams({ruta,hoy,meses})}`,{waitMs:20000,until:"document.body.dataset.done === 'true'"});
    assert.doesNotMatch(html,/data-error=/,(html.match(/data-error="([^"]*)"/)||[])[1]);
    return JSON.parse(html.match(/data-estados="([^"]*)"/)[1].replaceAll('&quot;','"').replaceAll('&amp;','&'));
  };
  const revisar=(e,mes,nota)=>{
    const anio=mes.slice(-4), otro=anio==='2026'?'2027':'2026';
    for(const [k,v] of [['h1',mes],['titulo',mes],['ficha',mes],['fuentes',`Anexo 8 RMF ${anio}`],['pie',`Anexo 8 RMF ${anio}`]]){
      assert.ok(e[k].includes(v),`${nota}: ${k} «${e[k]}» debe decir ${v}`);
      if(k!=='pie')assert.ok(!e[k].includes(otro),`${nota}: ${k} «${e[k]}» no debe mezclar ${otro}`);
    }
    assert.ok(!e.pie.includes(`RMF ${otro}`),nota);
  };
  const isr='/calculadoras/isr', neto='/calculadoras/bruto-a-neto';
  try{
    const [dic]=await abrir(isr,'2027-01-01T05:59:00Z');
    revisar(dic,'diciembre de 2026','ISR un minuto antes de enero');assert.equal(dic.monto,'$946.62');assert.equal(dic.aviso,'');
    const [ene]=await abrir(isr,'2027-01-01T06:00:00Z');
    revisar(ene,'enero de 2027','ISR en enero');assert.equal(ene.monto,'$311.11');assert.equal(ene.aviso,'');
    const [feb]=await abrir(isr,'2027-02-10T18:00:00Z');
    revisar(feb,'enero de 2027','ISR en febrero sin UMA');assert.equal(feb.monto,'$311.11');assert.match(feb.aviso,/enero de 2027/);
    const pasos=await abrir(neto,'2027-01-15T18:00:00Z','2026-09,2027-01,2026-12');
    ['enero de 2027','septiembre de 2026','enero de 2027','diciembre de 2026','enero de 2027'].forEach((mes,i)=>revisar(pasos[i],mes,`bruto a neto, paso ${i+1}`));
  }finally{await server.close();rmSync(dir,{recursive:true,force:true});rmSync(fuente,{force:true});}
});
