import { periodoISRVigente } from '../src/lib/calculos-revisados.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer } from 'vite';
import { browserReady } from './helpers/chrome-probe.mjs';
import { renderDom } from './helpers/chrome-dom.mjs';

const chrome = [process.env.MILANA_CHROME, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].filter(Boolean).find((p) => existsSync(p));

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

// iPhone SE: 375 × 667; con el teclado abierto quedan unos 407 px visibles.
const CASOS = {
  aguinaldo: [['sueldo', '12000']],
  finiquito: [['ingreso', '2024-01-01'], ['sueldo', '18000']],
  liquidacion: [['ingreso', '2022-03-01'], ['sueldo', '18000']],
  isr: [['sueldo', '20000']],
  resico: [['ingreso', '40000']],
  ptu: [['renta', '5000000']],
  'bruto-a-neto': [['sueldo', '20000']],
  vacaciones: [['sueldo', '18000'], ['anios', '3']],
  infonavit: [['monto', '800000']],
  'pension-imss': [['semanas', '800'], ['edad', '62']],
};

test('Chrome (iPhone SE con teclado): la barra se compacta a una fila de 44–48 px y ningún campo enfocado queda debajo de ella', async (t) => {
  await conServidor(t, async (port) => {
    for (const [slug, campos] of Object.entries(CASOS)) {
      const html = await renderDom(chrome, `http://127.0.0.1:${port}/calculadoras/${slug}`, {
        viewport: { width: 375, height: 407 }, waitMs: 2500, timeoutMs: 60000,
        until: "!!document.querySelector('[data-calc-directo] input')",
        interact: async (send, sessionId) => {
          await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => { ${AYUDAS}
            for (const [n, v] of ${JSON.stringify(campos)}) poner(document.querySelector('[data-calc-directo] input[name="' + n + '"]'), v);
            await hasta(() => document.querySelector('.rc-monto'));
            const fallas = [];
            let vistas = 0;
            const entradas = [...document.querySelectorAll('[data-calc-directo] form input:not([type=checkbox]):not([type=radio]), [data-calc-directo] form select')].filter((e) => e.checkVisibility());
            for (const e of entradas) {
              e.focus();
              await espera(250);
              const barra = document.querySelector('.rc-flotante');
              if (!barra) continue;
              vistas++;
              const b = barra.getBoundingClientRect();
              const r = e.getBoundingClientRect();
              const tops = [...barra.children].map((h) => Math.round(h.getBoundingClientRect().top + h.getBoundingClientRect().height / 2));
              if (!barra.classList.contains('rc-flotante--compacta')) fallas.push(e.name + ': barra sin compactar');
              if (b.height < 44 || b.height > 48) fallas.push(e.name + ': alto ' + b.height);
              if (Math.max(...tops) - Math.min(...tops) > 3) fallas.push(e.name + ': más de una fila');
              if (b.top < 0 || b.bottom > innerHeight) fallas.push(e.name + ': barra incompleta');
              if (!/^Estimado:/.test(barra.innerText.trim()) || !barra.innerText.includes(document.querySelector('.rc-monto').innerText)) fallas.push(e.name + ': texto ' + barra.innerText);
              if (r.bottom > b.top) fallas.push(e.name + ': campo debajo de la barra (' + Math.round(r.bottom) + ' > ' + Math.round(b.top) + ')');
            }
            marca('vistas', String(vistas));
            marca('fallas', fallas.join(' | '));
            marca('fin', 'listo');
          })()` }, sessionId);
        },
      });
      const dato = leer(html);
      assert.equal(dato('fin'), 'listo', `${slug}: la prueba no terminó`);
      assert.equal(dato('fallas'), '', `${slug}: ${dato('fallas')}`);
      assert.ok(Number(dato('vistas')) >= 1, `${slug}: la barra debe aparecer al menos con un campo enfocado`);
    }
  });
});

test('Chrome: bruto-neto avisa si el SBC es menor al mínimo, conserva el resultado y ofrece «Ajustar al mínimo legal»', async (t) => {
  await conServidor(t, async (port) => {
    const html = await renderDom(chrome, `http://127.0.0.1:${port}/calculadoras/bruto-a-neto`, {
      viewport: { width: 390, height: 844 }, waitMs: 2500, timeoutMs: 60000,
      until: "!!document.querySelector('[data-calc-directo] input')",
      interact: async (send, sessionId) => {
        await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => { ${AYUDAS}
          poner(document.querySelector('[data-calc-directo] input[name="sueldo"]'), '20000');
          await hasta(() => document.querySelector('.rc-monto'));
          marca('base', document.querySelector('.rc-monto').textContent);
          [...document.querySelectorAll('button')].find((b) => /Más opciones/.test(b.textContent)).click();
          await hasta(() => campo('Salario base de cotización diario'));
          poner(campo('Salario base de cotización diario'), '300');
          await hasta(() => document.querySelector('[data-desactualizado]'));
          marca('monto', document.querySelector('.rc-monto')?.textContent || 'sin-resultado');
          marca('error', document.querySelector('.cc-campo-error p')?.textContent || '');
          marca('color', getComputedStyle(document.querySelector('.cc-campo-error p')).color);
          [...document.querySelectorAll('button')].find((b) => b.textContent === 'Ajustar al mínimo legal').click();
          await hasta(() => !document.querySelector('[data-desactualizado]'));
          marca('ajustado', campo('Salario base de cotización diario').value + '|' + !!document.querySelector('.cc-campo-error'));
          document.querySelector('[type=checkbox]') && [...document.querySelectorAll('label')].find((l) => /frontera norte/.test(l.textContent)).click();
          await hasta(() => document.querySelector('.cc-campo-error'));
          marca('frontera', document.querySelector('.cc-campo-error p')?.textContent || '');
          marca('fin', 'listo');
        })()` }, sessionId);
      },
    });
    const dato = leer(html);
    assert.equal(dato('fin'), 'listo');
    assert.equal(dato('monto'), dato('base'), 'el último resultado válido se conserva');
    const enero2027 = periodoISRVigente().periodo.startsWith('2027');
    assert.match(dato('error'), enero2027
      ? /Tu SBC no puede ser menor al salario mínimo diario: \$348\.12 \(\$462\.91 en la frontera norte\)/
      : /Tu SBC no puede ser menor al salario mínimo diario: \$315\.04 \(\$440\.87 en la frontera norte\)/);
    assert.equal(dato('color'), 'rgb(185, 28, 28)');
    assert.equal(dato('ajustado'), enero2027 ? '348.12|false' : '315.04|false');
    assert.match(dato('frontera'), enero2027 ? /\$462\.91 en la frontera norte/ : /\$440\.87 en la frontera norte/);
  });
});

test('Chrome: el simulador de deuda del Inicio muestra un estado guía con un campo vacío', async (t) => {
  await conServidor(t, async (port) => {
    const html = await renderDom(chrome, `http://127.0.0.1:${port}/`, {
      viewport: { width: 390, height: 844 }, waitMs: 2500, timeoutMs: 60000,
      until: "!!document.querySelector('#ml-d-tasa')",
      interact: async (send, sessionId) => {
        await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => { ${AYUDAS}
          poner(document.querySelector('#ml-d-tasa'), '');
          await hasta(() => document.querySelector('.ml-debt-guia'));
          const g = document.querySelector('.ml-debt-guia');
          marca('guia', g ? g.textContent + '|' + (g.getBoundingClientRect().height > 0) : 'sin-guia');
          poner(document.querySelector('#ml-d-tasa'), '45');
          await hasta(() => !document.querySelector('.ml-debt-guia'));
          marca('tras', document.querySelector('.ml-debt-out')?.textContent.includes('Tardarías') ? 'resultado' : 'otro');
          marca('fin', 'listo');
        })()` }, sessionId);
      },
    });
    const dato = leer(html);
    assert.equal(dato('fin'), 'listo');
    assert.equal(dato('guia'), 'Completa saldo, tasa anual y pago mensual para ver tu tiempo real de pago.|true');
    assert.equal(dato('tras'), 'resultado');
  });
});
