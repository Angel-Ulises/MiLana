import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync('src/App.jsx','utf8');
const routes = readFileSync('src/homeRoutes.jsx','utf8');
const fallback = readFileSync('public/orbita-v3-experience.js','utf8');
const css = readFileSync('src/home-flow.css','utf8');

test('V5: el Inicio es HomeV5 con titular, «Tu dinero hoy», 6 accesos urgentes, calculadora express, hub de 3 pestañas y pie completo', () => {
  const v5 = readFileSync('src/home/HomeV5.jsx', 'utf8');
  const v5css = readFileSync('src/home/home-v5.css', 'utf8');
  const html = readFileSync('index.html', 'utf8');
  assert.match(app, /import HomeV5, \{ SiteFooterV5 \} from '\.\/home\/HomeV5\.jsx'/);
  assert.match(app, /<HomeV5 calculadoras=\{calculadorasConSlug\}/);
  assert.doesNotMatch(app, /ml-how-it-works/);
  assert.match(v5, /<h1>Calcula y entiende tu lana con cifras oficiales de México<\/h1>/);
  assert.match(v5, /aria-label="Tu dinero hoy/);
  const accesos = v5.slice(v5.indexOf('ACCESOS_URGENTES'), v5.indexOf('];', v5.indexOf('ACCESOS_URGENTES')));
  assert.equal((accesos.match(/href:\s*'/g) || []).length, 6, 'seis accesos urgentes');
  assert.match(accesos, /href:\s*'\/calculadoras\/aguinaldo'/);
  assert.match(v5, /aria-label="Calculadora rápida de sueldo neto y recibo de nómina"/);
  assert.equal((v5.match(/className="ml-hub-tab"/g) || []).length, 3, 'hub de 3 pestañas');
  for (const id of ['calculadoras', 'situaciones', 'aprende', 'fuentes']) assert.match(v5, new RegExp(`id="${id}"`), id);
  assert.match(v5, /export function SiteFooterV5/);
  assert.match(v5, /data-footer-links="1"/);
  // Contraste: botón primario blanco sobre #1F5386 y pie #13263B, blindados contra el color de enlaces de Órbita.
  assert.match(v5css, /a\.ml-btn-primary[^{]*\{[^}]*color: #FFFFFF !important;[^}]*background-color: #1F5386 !important/);
  assert.match(v5css, /footer\.site-footer\.ml-footer-v5 \{\s*background-color: #13263B !important;\s*color: #E2E8F0 !important;/);
  assert.match(v5css, /^\.ml-home-v5,\n\.ml-footer-v5 \{/m, 'las variables --v5-* existen también en el pie');
  // index.html: contenido prerenderizado visible, AdSense solo por el gate y meta de verificación.
  assert.doesNotMatch(html, /main\[data-static-seo\][^{]*\{[^}]*visibility:\s*hidden/);
  assert.doesNotMatch(html, /adsbygoogle\.js/);
  assert.match(html, /<meta name="google-adsense-account" content="ca-pub-1798685613618592" \/>/);
});

test('la tarjeta de regreso no introduce rutas arbitrarias o pasos falsos', () => {
  assert.match(routes, /RUTAS\.find\(/);
  assert.match(routes, /DURACION_RUTA/);
  assert.match(routes, /if \(!ruta\) return null/);
  assert.match(routes, /Descartar/);
  assert.doesNotMatch(routes, /paso 1 de 4/);
  assert.match(fallback, /options\.find\(/);
  assert.match(fallback, /if \(!route\) return null/);
  assert.doesNotMatch(fallback, /paso 1 de 4/);
  assert.match(fallback, /if \(saved\) hero\.insertAdjacentElement\('afterend', saved\)/);
});

test('mejora 2026-11: Inicio lista las 10 calculadoras y ahorro, sin alterar cálculos', () => {
  for (const route of [
    '/calculadoras/aguinaldo','/calculadoras/liquidacion','/calculadoras/finiquito','/calculadoras/bruto-a-neto',
    '/calculadoras/isr','/calculadoras/vacaciones','/calculadoras/ptu','/calculadoras/resico',
    '/calculadoras/infonavit','/calculadoras/pension-imss','/finanzas/ahorro'
  ]) {
    assert.ok(routes.includes(route), route);
    assert.ok(fallback.includes(route), route);
  }
  assert.doesNotMatch(routes, /FormData|\.value|fetch\(/);
});

test('el Inicio resume las secciones en seis puertas sin repetir su contenido', () => {
  const home = readFileSync('src/financeExpansion.jsx','utf8');
  const cssHome = readFileSync('src/home-expansion-compact.css','utf8');
  const main = readFileSync('src/main.jsx','utf8');
  for (const href of ['/calculadoras','/finanzas','/invertir','/carreras','/estados','/economia']) assert.ok(home.includes(`href: '${href}'`), href);
  assert.match(home,/\{TEMAS\.map\(/);
  assert.match(home,/href="\/finanzas#explorar"/);
  assert.doesNotMatch(home,/PREGUNTAS|EDITORIAL|images\.pexels\.com/);
  assert.match(cssHome,/\.ml-topics-grid/);
  assert.match(main,/home-expansion-compact\.css/);
  assert.match(cssHome,/focus-visible/);
});
