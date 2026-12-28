// Contenido editorial por página: una sola fuente para el HTML del servidor (scripts/generar-*.mjs)
// y para la página ya cargada (src/Editorial.jsx). Así el buscador y la persona leen lo mismo.
//
// Forma: { secciones: [{ h, b: [bloque, ...] }], fuentes: [{ t, u, f }], revisado }
// Bloque: 'texto' → <p> · ['a', 'b'] → <ul> · { pasos: [...] } → <ol> · { cab: [...], filas: [[...]] } → <table>.
// Los textos son propios del repositorio y pueden llevar <a>, <strong> y <em>.

export const REVISADO = '28 de diciembre de 2026';

export const pesos = (n, dec = 0) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);
export const entero = (n) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(n);
export const pct = (n, dec = 1) => `${n.toFixed(dec)}%`;
const attr = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function bloque(b) {
  if (typeof b === 'string') return `<p>${b}</p>`;
  if (Array.isArray(b)) return `<ul>${b.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  if (b.pasos) return `<ol>${b.pasos.map((x) => `<li>${x}</li>`).join('')}</ol>`;
  if (b.filas) return `<figure class="ml-editorial-tabla" tabindex="0" aria-label="${attr(b.titulo)}"><table><caption>${b.titulo}</caption><thead><tr>${b.cab.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${b.filas.map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></figure>`;
  throw new Error('editorial: bloque desconocido');
}

export function editorialInterior(e) {
  const fuentes = e.fuentes?.length
    ? `<h2>Fuentes oficiales y fechas</h2><ul class="ml-editorial-fuentes">${e.fuentes.map((f) => `<li><a href="${attr(f.u)}" target="_blank" rel="noopener noreferrer">${f.t}</a>${f.f ? ` · ${f.f}` : ''}</li>`).join('')}</ul>`
    : '';
  return `${e.secciones.map((s) => `<h2>${s.h}</h2>${s.b.map(bloque).join('')}`).join('')}${fuentes}<p class="ml-editorial-fecha">Contenido revisado el ${e.revisado || REVISADO}. Los ejemplos son ilustrativos y no sustituyen asesoría profesional.</p>`;
}

export function editorialHTML(e) {
  return e ? `<section class="ml-editorial"><article class="ml-editorial-shell">${editorialInterior(e)}</article></section>` : '';
}

// Inserta el contenido al final de <main> en el cuerpo que arma cada generador.
export function conEditorial(cuerpo, e) {
  const i = cuerpo.lastIndexOf('</main>');
  if (i < 0) throw new Error('editorial: el cuerpo no tiene </main>');
  return `${cuerpo.slice(0, i)}${editorialHTML(e)}${cuerpo.slice(i)}`;
}

// Meses para liquidar un saldo con pago fijo. IVA de los intereses incluido.
export function liquidarSaldo({ saldo, tasaAnual, pago, iva = 0.16 }) {
  const i = (tasaAnual / 100 / 12) * (1 + iva);
  if (pago <= saldo * i * (1 + 1e-9)) return { meses: Infinity, total: Infinity };
  let s = saldo, meses = 0, total = 0;
  while (s > 0.005) { s += s * i; const p = Math.min(pago, s); s -= p; total += p; meses += 1; }
  return { meses, total, costo: total - saldo };
}

export function mensualidad({ monto, tasaAnual, meses }) {
  const i = tasaAnual / 100 / 12;
  return (monto * i) / (1 - (1 + i) ** -meses);
}

// Compra a descuento de CETES: precio teórico, títulos completos, interés y retención de ISR sobre el capital.
export function comprarCetes({ monto, tasa, dias, retencion, nominal = 10 }) {
  const precio = nominal / (1 + (tasa / 100) * (dias / 360));
  const titulos = Math.floor(monto / precio);
  const invertido = titulos * precio;
  const interes = titulos * nominal - invertido;
  const isr = invertido * (retencion / 100) * (dias / 365);
  return { precio, titulos, invertido, interes, isr, neto: interes - isr };
}
