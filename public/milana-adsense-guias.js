// Bloque 2 (B2): compuerta de AdSense para las guías estáticas de /aprende/<guía>.
// Estas páginas no cargan src/main.jsx, así que repiten aquí las reglas de src/lib/adsenseGate.js:
// solo en producción, nunca en modo embed, solo en /aprende/<guía> y solo con contenido editorial visible.
(function () {
  var CLIENTE = 'ca-pub-1798685613618592';
  var MIN_PALABRAS = 300;
  var host = location.hostname;
  if (host !== 'milanaaqui.mx' && host !== 'www.milanaaqui.mx') return;
  if (document.documentElement.classList.contains('ml-orbita-embed')) return;
  if (new URLSearchParams(location.search).get('embed') === '1') return;
  var ruta = location.pathname.replace(/\/+$/, '').replace(/\.html$/, '').replace(/\/index$/, '');
  if (!/^\/aprende\/[a-z0-9-]+$/.test(ruta)) return;
  var permiso = document.querySelector('meta[name="milana-anuncios"]');
  if (!permiso || permiso.content !== 'si') return;
  function cargar() {
    if (document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) return;
    var main = document.querySelector('main');
    if (!main || main.hidden) return;
    var texto = (main.textContent || '').replace(/\s+/g, ' ').trim();
    if (texto.split(' ').length < MIN_PALABRAS) return;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENTE;
    s.dataset.milanaAdsenseGate = 'guias';
    document.head.appendChild(s);
  }
  if (document.readyState === 'complete') requestAnimationFrame(cargar);
  else addEventListener('load', cargar, { once: true });
})();
