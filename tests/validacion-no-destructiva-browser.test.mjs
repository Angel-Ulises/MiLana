import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer } from 'vite';
import { browserReady } from './helpers/chrome-probe.mjs';
import { renderDom } from './helpers/chrome-dom.mjs';

const chrome = [process.env.MILANA_CHROME, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].filter(Boolean).find((p) => existsSync(p));

// Script de interacción: llena campos por etiqueta y deja el estado en data-* del <body>.
const AYUDAS = `
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const hasta = async (cond) => { for (let i = 0; i < 60 && !cond(); i++) await espera(100); return cond(); };
  const poner = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const campo = (texto) => [...document.querySelectorAll('label')].find((l) => l.textContent.trim().startsWith(texto))?.control;
  const marca = (k, v) => { document.body.dataset[k] = typeof v === 'string' ? v : JSON.stringify(v); };
`;

async function conServidor(t, fn) {
  if (!browserReady(t, chrome)) return;
  const server = await createServer({ root: process.cwd(), server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  await server.listen();
  try { await fn(server.httpServer.address().port); } finally { await server.close(); }
}
const leer = (html) => (n) => { const m = html.match(new RegExp(`data-${n}="([^"]*)"`)); return m ? m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&') : undefined; };

test('Chrome: en finiquito un dato inválido conserva el último resultado, marca el campo y ofrece el valor de ley', async (t) => {
  await conServidor(t, async (port) => {
    const html = await renderDom(chrome, `http://127.0.0.1:${port}/calculadoras/finiquito`, {
      viewport: { width: 390, height: 844 }, waitMs: 2500, timeoutMs: 60000,
      until: "!!document.querySelector('[data-calc-directo] input')",
      interact: async (send, sessionId) => {
        await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => { ${AYUDAS}
          poner(document.querySelector('[data-calc-directo] input[name="sueldo"]'), '15120');
          poner(document.querySelector('[data-calc-directo] input[name="ingreso"]'), '2024-03-07');
          poner(document.querySelector('[data-calc-directo] input[name="salida"]'), '2026-12-05');
          await hasta(() => document.querySelector('.rc-monto'));
          marca('base', document.querySelector('.rc-monto').textContent);
          [...document.querySelectorAll('button')].find((b) => /Más opciones/.test(b.textContent)).click();
          await hasta(() => campo('Días de vacaciones al año por contrato'));
          marca('ayuda', [...document.querySelectorAll('.cc-ayuda')].map((e) => e.textContent).find((x) => /mínimo por ley/.test(x)) || '');
          poner(campo('Días trabajados que no te han pagado'), '5');
          poner(campo('Días de vacaciones que te deben (pendientes)'), '5');
          await espera(200);
          marca('conDeudas', document.querySelector('.rc-monto').textContent);
          poner(campo('Días de vacaciones al año por contrato'), '12');
          await hasta(() => document.querySelector('[data-desactualizado]'));
          marca('montoInvalido', document.querySelector('.rc-monto')?.textContent || 'sin-resultado');
          marca('aviso', document.querySelector('.cc-aviso-desactualizado')?.innerText || '');
          marca('error', document.querySelector('.cc-campo-error p')?.textContent || '');
          marca('colorError', getComputedStyle(document.querySelector('.cc-campo-error p')).color);
          marca('invalido', campo('Días de vacaciones al año por contrato').getAttribute('aria-invalid') || '');
          marca('opacidad', getComputedStyle(document.querySelector('.cc-resultado-atenuado')).opacity);
          [...document.querySelectorAll('button')].find((b) => b.textContent === 'Usar 16 días (ley)').click();
          await hasta(() => !document.querySelector('[data-desactualizado]'));
          marca('trasLey', document.querySelector('.rc-monto').textContent + '|' + campo('Días de vacaciones al año por contrato').value);
          marca('boton', [...document.querySelectorAll('button')].some((b) => b.textContent === 'Ver resultado / Recalcular'));
          marca('fin', 'listo');
        })()` }, sessionId);
      },
    });
    const dato = leer(html);
    assert.equal(dato('fin'), 'listo');
    assert.equal(dato('base'), '$14,588.38');
    assert.match(dato('ayuda'), /Tu mínimo por ley es 16 días\. Déjalo vacío si te dan lo de ley; cámbialo solo si tu contrato da más\./);
    assert.equal(dato('con-deudas'), '$20,258.38');
    assert.equal(dato('monto-invalido'), '$20,258.38', 'el último resultado válido sigue a la vista');
    assert.match(dato('aviso'), /Resultado sin actualizar — corrige el campo marcado para incluir tus cambios\./);
    assert.match(dato('aviso'), /Ir al campo ↑/);
    assert.match(dato('error'), /de 16 a 365 días/);
    assert.equal(dato('color-error'), 'rgb(185, 28, 28)');
    assert.equal(dato('invalido'), 'true');
    assert.equal(dato('opacidad'), '0.65');
    assert.equal(dato('tras-ley'), '$20,258.38|16');
    assert.equal(dato('boton'), 'true');
  });
});

test('Chrome: Inicio V5 — el neto exprés coincide con bruto a neto, la casilla de mínimo fija y suelta el sueldo, y la deuda no imprime cifras truncas', async (t) => {
  await conServidor(t, async (port) => {
    const html = await renderDom(chrome, `http://127.0.0.1:${port}/`, {
      viewport: { width: 390, height: 844 }, waitMs: 2500, timeoutMs: 60000,
      until: "!!document.querySelector('#ml-bruto-express')",
      interact: async (send, sessionId) => {
        await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => { ${AYUDAS}
          document.querySelectorAll('.m6-quick details').forEach(el=>el.open=true);
          const neto = () => document.querySelector('.ml-result-big')?.textContent;
          poner(document.querySelector('#ml-bruto-express'), '25000'); await espera(200);
          marca('neto25', neto());
          const casilla = document.querySelector('.ml-min-check input'); casilla.click(); await espera(200);
          marca('minimo', document.querySelector('#ml-bruto-express').value + '|' + casilla.checked + '|' + (document.querySelector('.ml-min-nota')?.textContent || ''));
          poner(document.querySelector('#ml-bruto-express'), '25000'); await espera(200);
          marca('suelta', casilla.checked + '|' + (document.querySelector('.ml-min-nota')?.textContent || ''));
          const deuda = (s, t, p) => { poner(document.querySelector('#ml-d-saldo'), s); poner(document.querySelector('#ml-d-tasa'), t); poner(document.querySelector('#ml-d-pago'), p); };
          deuda('30000', '60', '1500'); await espera(200); marca('deudaIgual', document.querySelector('.ml-debt-out')?.innerText || '');
          deuda('30000', '10', '255'); await espera(200); marca('deudaLarga', document.querySelector('.ml-debt-out')?.innerText || '');
          deuda('25000', '45', '1800'); await espera(200); marca('deudaNormal', document.querySelector('.ml-debt-out')?.innerText || '');
          marca('fin', 'listo');
        })()` }, sessionId);
      },
    });
    const dato = leer(html);
    assert.equal(dato('fin'), 'listo');
    assert.equal(dato('neto25'), '$20,862.62', 'igual al centavo que /calculadoras/bruto-a-neto con $25,000');
    const anio = Number(new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',year:'numeric'}).format(new Date()));
    assert.match(dato('minimo'), anio>=2027 ? /^10443\.60\|true\|Usamos el salario mínimo general 2027/ : /^9451\.20\|true\|Usamos el salario mínimo general 2026/);
    assert.match(dato('suelta'), /^false\|Desmarcamos «salario mínimo»/);
    assert.match(dato('deuda-igual'), /no cubres ni el interés del primer mes.*la deuda no se liquida\. Necesitas pagar al menos \$1,501\.00 al mes\./s);
    assert.match(dato('deuda-larga'), /supera 30 años sin liquidarse\. Necesitas pagar al menos \$264\.00 al mes\./);
    assert.doesNotMatch(dato('deuda-larga'), /360 meses/);
    assert.match(dato('deuda-normal'), /Tardarías 20 meses/);
  });
});
