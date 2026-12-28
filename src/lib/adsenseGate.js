import paginasData from '../data/paginas.json';

const ADSENSE_CLIENT = 'ca-pub-1798685613618592';
const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
// Mismo mínimo que scripts/lib/palabras.mjs: una página corta no lleva anuncios.
const MIN_PALABRAS = 300;

const CALC_SLUGS = new Set((paginasData.paginas || []).map((p) => p.slug));

const BLOCKED_PREFIXES = [
  '/404',
  '/widgets',
  '/privacidad',
  '/contacto',
  '/sobre',
  '/metodo',
  '/terminos',
  '/financiamiento',
  '/match',
  '/asesor',
  '/finanzas/mi-situacion',
];

function normalizarRuta(pathname = '/') {
  const limpia = String(pathname || '/').split('?')[0].split('#')[0];
  return limpia.length > 1 ? limpia.replace(/\/+$/, '') : '/';
}

function esProduccion() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'www.milanaaqui.mx' || host === 'milanaaqui.mx';
}

function esModoEmbed() {
  if (typeof window === 'undefined') return true;
  if (document.documentElement.classList.contains('ml-orbita-embed')) return true;
  return new URLSearchParams(window.location.search).get('embed') === '1';
}

export function isAdEligiblePath(pathname = '/') {
  const ruta = normalizarRuta(pathname);

  if (BLOCKED_PREFIXES.some((prefix) => ruta === prefix || ruta.startsWith(`${prefix}/`))) {
    return false;
  }
  if (ruta.includes('/comparar')) {
    return false;
  }

  // Portada e índices: su función es llevar a otra página.
  if (ruta === '/' || ruta === '/finanzas/match') return false;

  const calcMatch = ruta.match(/^\/calculadoras\/([a-z0-9-]+)$/);
  if (calcMatch) return CALC_SLUGS.has(calcMatch[1]);

  if (/^\/situaciones\/[a-z0-9-]+$/.test(ruta)) return true;
  if (/^\/aprende\/[a-z0-9-]+$/.test(ruta)) return true;
  if (/^\/(finanzas|invertir|economia)\/[a-z0-9-]+$/.test(ruta)) return true;
  if (/^\/carreras\/(profesion|ocupacion)\/[a-z0-9-]+$/.test(ruta)) return true;
  if (/^\/estados\/[a-z0-9-]+$/.test(ruta)) return true;

  return false;
}

function tieneContenidoEditorialVisible() {
  if (typeof document === 'undefined') return false;
  // La pone scripts/marcar-indexacion.mjs solo en páginas indexables con contenido suficiente en el servidor.
  if (document.querySelector('meta[name="milana-anuncios"]')?.content !== 'si') return false;
  const main = document.querySelector('#root main') || document.querySelector('main');
  if (!main) return false;
  if (main.hasAttribute('hidden') || main.dataset.emptyScreen === '1') return false;

  const style = window.getComputedStyle(main);
  if (style.display === 'none' || style.visibility === 'hidden') return false;

  const texto = (main.innerText || main.textContent || '').replace(/\s+/g, ' ').trim();
  return texto.split(' ').length >= MIN_PALABRAS;
}

let scriptInsertado = false;

function cargarScriptAdSense() {
  if (scriptInsertado || typeof document === 'undefined') return;
  if (document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
    scriptInsertado = true;
    return;
  }
  scriptInsertado = true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = ADSENSE_SRC;
  s.dataset.milanaAdsenseGate = '1';
  document.head.appendChild(s);
}

export function syncAdSenseRoute(pathname) {
  if (!esProduccion() || esModoEmbed()) return false;
  const ruta = normalizarRuta(pathname || window.location.pathname);
  const elegible = isAdEligiblePath(ruta);
  // Al cambiar de vista sin recargar, el cargador ya puesto no debe pedir anuncios en una ruta excluida.
  if (scriptInsertado) (window.adsbygoogle = window.adsbygoogle || []).pauseAdRequests = elegible ? 0 : 1;
  if (!elegible) return false;

  const intentar = () => {
    if (!isAdEligiblePath(window.location.pathname)) return;
    if (tieneContenidoEditorialVisible()) {
      cargarScriptAdSense();
    }
  };

  if (tieneContenidoEditorialVisible()) {
    cargarScriptAdSense();
    return true;
  }

  // Espera breve tras hidratación o navegación SPA antes de decidir
  window.setTimeout(intentar, 450);
  return false;
}

let listenersActivos = false;

export function initAdSenseGate() {
  if (typeof window === 'undefined' || listenersActivos) return;
  listenersActivos = true;

  const evaluar = () => syncAdSenseRoute(window.location.pathname);

  if (document.readyState === 'complete') {
    window.requestAnimationFrame(evaluar);
  } else {
    window.addEventListener('load', evaluar, { once: true });
  }

  window.addEventListener('popstate', evaluar);
  window.addEventListener('milana:route-change', evaluar);
}
