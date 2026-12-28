import { editorialInterior } from './lib/editorial.js';

// Mismo contenido que el HTML del servidor: los textos son del repositorio, nunca de la persona.
export default function Editorial({ contenido }) {
  if (!contenido) return null;
  return <section className="ml-editorial"><article className="ml-editorial-shell" dangerouslySetInnerHTML={{ __html: editorialInterior(contenido) }} /></section>;
}
