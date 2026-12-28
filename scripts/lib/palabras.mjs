// Cuenta las palabras de contenido propio de una página generada: el texto dentro de <main>,
// sin navegación, encabezado, pie, formularios de búsqueda, scripts, estilos ni plantillas.
export const MIN_PALABRAS = 300;

export function textoPrincipal(html) {
  const ini = html.search(/<main\b/i);
  const fin = html.toLowerCase().lastIndexOf('</main>');
  if (ini < 0 || fin < ini) return '';
  return html.slice(ini, fin)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|template|noscript|svg|nav|header|footer|dialog|select|button)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function contarPalabras(html) {
  return (textoPrincipal(html).match(/[\p{L}\p{N}][\p{L}\p{N}.,:%$/'’-]*/gu) || []).length;
}

export const esNoindex = (html) => /<meta\s+name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html);
