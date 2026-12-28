// Contenido propio de los índices /calculadoras y /economia.
import { pesos } from '../../lib/editorial.js';
import { F } from './finanzas.js';
import { netoEstimado } from './carreras.js';

const n = netoEstimado(15000);
const canasta = 10000 * 1.0388;
export const EDITORIAL_INDICES = {
  '/calculadoras': { secciones: [
    { h: 'Qué calculadora usar según tu caso', b: [[
      '<strong>Te vas o te despiden:</strong> <a href="/calculadoras/finiquito">finiquito</a> si renuncias o termina el contrato; <a href="/calculadoras/liquidacion">liquidación</a> si el despido fue injustificado, porque incluye la indemnización.',
      '<strong>Revisas tu recibo:</strong> <a href="/calculadoras/bruto-a-neto">bruto a neto</a> para el depósito completo; <a href="/calculadoras/isr">ISR</a> para entender solo el impuesto.',
      '<strong>Trabajas por tu cuenta:</strong> <a href="/calculadoras/resico">RESICO</a>, con lo que cobraste en el mes y sin IVA.',
      '<strong>Planeas a futuro:</strong> <a href="/calculadoras/infonavit">Infonavit</a> y <a href="/calculadoras/pension-imss">pensión IMSS</a>.',
    ]] },
    { h: 'Ejemplo: el mismo sueldo en dos calculadoras', b: [`Con ${pesos(15000)} brutos al mes y seguro del IMSS, la retención de ISR es de ${pesos(n.isr)} y la cuota obrera de ${pesos(n.imss)}; llegan unos ${pesos(n.neto)}. Para el aguinaldo la base es otra: 15 días de ${pesos(500)} son ${pesos(7500)} brutos si trabajaste todo el año. Por eso cada pago tiene su propia herramienta.`] },
    { h: 'Errores comunes', b: [['Capturar el sueldo neto donde se pide el bruto.', 'Usar la fecha en que firmaste el contrato en lugar de la fecha en que entraste a trabajar.', 'Dejar fuera prestaciones superiores a la ley que sí están en tu contrato.']] },
  ], fuentes: [
    { t: 'Ley Federal del Trabajo, arts. 48, 50, 76, 80 y 87', u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf', f: 'consultado el 28 de diciembre de 2026' },
    { t: 'Ley del Impuesto sobre la Renta', u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LISR.pdf', f: 'última reforma DOF del 13 de noviembre de 2026' },
  ] },
  '/economia': { secciones: [
    { h: 'Cómo leer un dato económico sin alarmarse', b: [{ pasos: ['Mira el periodo: un cambio mensual y uno anual no se comparan entre sí.', 'Distingue nivel de cambio. Que la inflación baje no significa que los precios bajen, sino que suben más despacio.', 'Busca si es una cifra definitiva o una estimación oportuna.', 'Llévalo a un renglón de tu presupuesto. Si no cambia ninguno, es contexto.'] }] },
    { h: 'Ejemplo con la inflación', b: [`En noviembre de 2026 la inflación anual fue de 3.88%. Una canasta que costaba ${pesos(10000)} un año antes costaría ${pesos(canasta)} si tus compras subieran igual que el promedio. Un aumento de sueldo de 3% en ese periodo te dejaría comprar un poco menos; uno de 5%, un poco más.`] },
    { h: 'Errores comunes', b: [['Esperar que baje tu mensualidad cuando Banxico recorta la tasa: los créditos a tasa fija no cambian.', 'Usar el promedio nacional como si fuera el de tu ciudad.']] },
  ], fuentes: [F.inpc, { t: 'Banco de México: anuncios de política monetaria', u: 'https://www.banxico.org.mx/publicaciones-y-prensa/anuncios-de-las-decisiones-de-politica-monetaria/anuncios-politica-monetaria-t.html', f: 'último anuncio citado: 5 de noviembre de 2026' }] },
};
