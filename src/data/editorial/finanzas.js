// Contenido propio de /finanzas y sus herramientas. Las cifras de los ejemplos se calculan aquí mismo.
import { liquidarSaldo, mensualidad, pct, pesos } from '../../lib/editorial.js';

const C = 'consultado el 28 de diciembre de 2026';
export const F = {
  presupuesto: { t: 'CONDUSEF: ¿Cómo elaborar un presupuesto básico?', u: 'https://www.gob.mx/condusef/es/articulos/como-elaborar-un-presupuesto-basico', f: `publicado el 4 de marzo de 2026, ${C}` },
  fondo: { t: 'CONDUSEF: Fondo de emergencia, tu mejor aliado en los momentos difíciles', u: 'https://www.gob.mx/condusef/articulos/fondo-de-emergencia-tu-mejor-aliado-en-los-momentos-dificiles', f: `publicado el 18 de febrero de 2026, ${C}` },
  ahorro: { t: 'CONDUSEF: Págate a ti primero', u: 'https://www.gob.mx/condusef/articulos/pagate-a-ti-primero', f: `publicado el 23 de enero de 2026, ${C}` },
  tarjeta: { t: 'CONDUSEF: ¿Qué debes saber de una tarjeta de crédito?', u: 'https://www.gob.mx/condusef/articulos/que-debes-saber-de-una-tarjeta-de-credito', f: `publicado el 16 de abril de 2021, ${C}` },
  inpc: { t: 'INEGI: Índice Nacional de Precios al Consumidor, noviembre de 2026', u: 'https://www.inegi.org.mx/temas/inpc/', f: 'dato publicado el 9 de diciembre de 2026' },
};

const ing = 18000, ese = 10800, vari = 3200, deu = 2500;
const disponible = ing - ese - vari - deu;
const metaMin = ese * 3, metaMax = ese * 6;
const lento = liquidarSaldo({ saldo: 20000, tasaAnual: 60, pago: 1300 });
const rapido = liquidarSaldo({ saldo: 20000, tasaAnual: 60, pago: 2000 });
const casa = 1500000, enganche = casa * 0.2;
const m15 = mensualidad({ monto: casa - enganche, tasaAnual: 11, meses: 180 });
const m20 = mensualidad({ monto: casa - enganche, tasaAnual: 11, meses: 240 });
const INFLACION = 3.88;
const metaConInflacion = 36000 * (1 + INFLACION / 100);

export const EDITORIAL_FINANZAS = {
  '/finanzas': { secciones: [
    { h: 'Qué resuelve esta sección', b: [
      'Casi todas las dudas de dinero dependen de otra anterior. No puedes saber si una mensualidad te conviene sin conocer cuánto te sobra al mes, ni elegir dónde ahorrar sin saber cuándo vas a necesitar ese dinero. Por eso las herramientas siguen un orden: primero el flujo del mes, luego el respaldo, después la deuda y al final las metas.',
    ] },
    { h: 'El orden que usamos y cómo se calcula cada paso', b: [
      { pasos: [
        '<a href="/finanzas/presupuesto">Presupuesto</a>: ingreso neto menos gastos y pagos de deuda. Te dice cuánto queda libre.',
        '<a href="/finanzas/fondo-emergencia">Fondo de emergencia</a>: gastos esenciales por 3 y por 6 meses. Te dice cuánto cuesta aguantar un imprevisto.',
        '<a href="/finanzas/deuda-y-credito">Deuda y crédito</a>: pagos del mes entre ingreso neto. Te dice qué parte del sueldo ya tiene dueño.',
        '<a href="/finanzas/ahorro">Meta de ahorro</a>: lo que falta entre lo que apartas al mes. Te dice cuándo llegas.',
      ] },
    ] },
    { h: 'Un ejemplo con los cuatro pasos', b: [
      `Una persona recibe ${pesos(ing)} netos al mes. Gasta ${pesos(ese)} en lo esencial, ${pesos(vari)} en lo variable y paga ${pesos(deu)} de deuda. Le quedan ${pesos(disponible)} libres, y ${pct(deu / ing * 100)} de su ingreso se va en deuda. Su fondo de emergencia va de ${pesos(metaMin)} a ${pesos(metaMax)}. Si apartara los ${pesos(disponible)} completos, llegaría a la meta de tres meses en ${Math.ceil(metaMin / disponible)} meses.`,
      `El mismo ejemplo enseña dónde está la palanca: al terminar de pagar la deuda, el dinero libre pasa a ${pesos(disponible + deu)} y el plazo baja a ${Math.ceil(metaMin / (disponible + deu))} meses, sin ganar un peso más.`,
    ] },
    { h: 'Errores comunes', b: [[
      'Empezar por el sueldo bruto. Usa lo que llega a tu cuenta; si no lo sabes, calcúlalo en <a href="/calculadoras/bruto-a-neto">bruto a neto</a>.',
      'Contar el aguinaldo o la PTU como si llegaran cada mes.',
      'Buscar el mejor rendimiento antes de tener un respaldo disponible.',
    ]] },
  ], fuentes: [F.presupuesto, F.fondo, F.ahorro] },

  '/finanzas/presupuesto': { secciones: [
    { h: 'Qué resuelve esta calculadora', b: ['Responde si tu mes cierra con dinero o en números rojos, y cuánto. Sirve antes de aceptar una renta, una mensualidad o un cambio de trabajo, porque muestra el margen real y no el que uno recuerda.'] },
    { h: 'Ejemplo con números', b: [
      { titulo: 'Un mes con ingreso neto de ' + pesos(ing), cab: ['Concepto', 'Monto', 'Parte del ingreso'], filas: [
        ['Gastos esenciales', pesos(ese), pct(ese / ing * 100)], ['Gastos variables', pesos(vari), pct(vari / ing * 100)], ['Pagos de deuda', pesos(deu), pct(deu / ing * 100)], ['Disponible', pesos(disponible), pct(disponible / ing * 100)],
      ] },
      `Quedan ${pesos(disponible)}. Si esa persona contratara una mensualidad de ${pesos(2000)}, el mes cerraría con ${pesos(disponible - 2000)}: le faltaría dinero desde el primer mes.`,
    ] },
    { h: 'Cómo juntar los datos sin adivinar', b: [[
      'Ingreso: suma los depósitos de nómina del mes. Si te pagan por quincena son 2 depósitos; si te pagan por semana, multiplica por 52 y divide entre 12.',
      'Pagos anuales, como predial, tenencia o seguro: divídelos entre 12 e inclúyelos.',
      'Tarjetas: anota lo que realmente pagas, no solo el mínimo. No repitas en gastos una compra que ya contaste en la deuda.',
    ]] },
    { h: 'Errores comunes', b: [[
      'Tomar un mes atípico, como diciembre, como si fuera normal. Compara dos o tres meses.',
      'Olvidar los gastos pequeños en efectivo; por eso el sobrante calculado a veces no aparece en la cuenta.',
      'Leer un saldo positivo como permiso para gastar. CONDUSEF sugiere usarlo para una meta o para un <a href="/finanzas/fondo-emergencia">fondo de emergencia</a>.',
    ]] },
  ], fuentes: [F.presupuesto] },

  '/finanzas/fondo-emergencia': { secciones: [
    { h: 'Qué resuelve esta calculadora', b: ['Convierte una recomendación general, tener de tres a seis meses de gastos, en una cantidad en pesos y una fecha. CONDUSEF incluye en la cuenta vivienda, alimentación, salud y deudas.'] },
    { h: 'Ejemplo con números', b: [
      `Con gastos esenciales de ${pesos(ese)} al mes, la meta mínima es ${pesos(metaMin)} y la amplia ${pesos(metaMax)}. Si ya hay ${pesos(5000)} guardados y se apartan ${pesos(1500)} al mes, faltan ${pesos(metaMin - 5000)} para la primera: ${Math.ceil((metaMin - 5000) / 1500)} meses. Para la segunda, ${Math.ceil((metaMax - 5000) / 1500)} meses.`,
      'La guía de CONDUSEF pone un caso parecido: con un ingreso de $15,000 y un apartado de $1,500 al mes, se llega a $45,000 en 30 meses. Ese ejemplo multiplica el ingreso; esta calculadora multiplica los gastos esenciales, y por eso la meta puede salir más baja.',
    ] },
    { h: '¿Tres meses o seis?', b: [[
      'Tres meses suele ser un primer objetivo alcanzable si tienes empleo formal y otra persona aporta en casa.',
      'Acércate a seis si tu ingreso varía, si trabajas por tu cuenta o si alguien depende solo de ti.',
      'Si seis meses parece lejano, usa una meta intermedia: el primer mes completo ya evita recurrir a un crédito caro por una reparación.',
    ]] },
    { h: 'Errores comunes', b: [[
      'Guardarlo donde no puedes sacarlo. CONDUSEF pide un lugar seguro, accesible y de bajo riesgo; un plazo fijo largo no cumple.',
      'Mezclarlo con la cuenta del gasto diario.',
      'Contar el límite de la tarjeta como si fuera el fondo: eso es deuda futura.',
      'No reponerlo después de usarlo.',
    ]] },
  ], fuentes: [F.fondo] },

  '/finanzas/deuda-y-credito': { secciones: [
    { h: 'Qué resuelve esta herramienta', b: [`Muestra qué parte de tu ingreso neto ya está comprometida. La fórmula es <strong>pagos mensuales de deuda ÷ ingreso neto × 100</strong>. Con pagos por ${pesos(deu)} y un ingreso de ${pesos(ing)}, el resultado es ${pct(deu / ing * 100)}: de cada $100 que entran, casi ${pesos(Math.round(deu / ing * 100))} ya tienen destino.`] },
    { h: 'Ejemplo: el mismo saldo con dos pagos distintos', b: [
      `Supón un saldo de ${pesos(20000)} en una tarjeta con tasa anual de 60% más IVA sobre los intereses, sin compras nuevas. Es una tasa hipotética; la tuya está en tu estado de cuenta.`,
      { titulo: 'Cuánto cambia al pagar más cada mes', cab: ['Pago mensual', 'Meses', 'Total pagado', 'Intereses e IVA'], filas: [
        [pesos(1300), lento.meses, pesos(lento.total), pesos(lento.costo)], [pesos(2000), rapido.meses, pesos(rapido.total), pesos(rapido.costo)],
      ] },
      `Pagar ${pesos(700)} más al mes ahorra ${pesos(lento.costo - rapido.costo)} y ${lento.meses - rapido.meses} meses. En el primer mes los intereses con IVA son ${pesos(20000 * 0.6 / 12 * 1.16)}, así que un pago menor que eso no baja la deuda.`,
    ] },
    { h: 'Qué significa cada concepto', b: [[
      '<strong>Pago para no generar intereses:</strong> cubrirlo completo antes de la fecha límite evita que la compra cueste más.',
      '<strong>Pago mínimo:</strong> mantiene la cuenta al corriente, pero CONDUSEF advierte que la deuda tarda mucho en liquidarse.',
      '<strong>CAT:</strong> junta tasa, anualidad y comisiones para comparar productos. No es la tasa que se aplica a tu saldo.',
    ]] },
    { h: 'Errores comunes', b: [[
      'Comparar créditos solo por mensualidad: un plazo más largo la baja y sube el total.',
      'Dejar fuera del cálculo los meses sin intereses, que también ocupan ingreso.',
      'Pagar una tarjeta con otra sin revisar la comisión por disponer efectivo.',
    ]] },
  ], fuentes: [F.tarjeta, F.presupuesto] },

  '/finanzas/ahorro': { secciones: [
    { h: 'Qué resuelve esta calculadora', b: ['Pone fecha a una meta. Si la fecha queda demasiado lejos, muestra cuál de los tres números conviene mover: el precio de la meta, lo que ya tienes o la aportación mensual.'] },
    { h: 'Ejemplo con números', b: [
      `Meta de ${pesos(36000)}, con ${pesos(6000)} ya guardados. Faltan ${pesos(30000)}.`,
      { titulo: 'Tiempo para reunir ' + pesos(30000), cab: ['Aportación al mes', 'Meses'], filas: [1000, 1500, 2500].map((a) => [pesos(a), Math.ceil(30000 / a)]) },
      `¿Y si la necesitas en 12 meses? Se invierte la fórmula: ${pesos(30000)} ÷ 12 = ${pesos(2500)} al mes. Si no cabe en tu <a href="/finanzas/presupuesto">presupuesto</a>, hay que ajustar el plazo o la meta.`,
    ] },
    { h: 'El precio también se mueve', b: [`Si lo que quieres comprar sube al ritmo de la inflación anual de noviembre de 2026, ${pct(INFLACION, 2)}, dentro de un año costaría cerca de ${pesos(metaConInflacion)} en lugar de ${pesos(36000)}. En metas de más de un año conviene revisar el precio cada seis meses.`] },
    { h: 'Errores comunes', b: [[
      'Ahorrar lo que sobre. CONDUSEF sugiere apartarlo el día que cobras; recomienda al menos 10% del ingreso, y hasta 20% según tu situación.',
      'Sumar un rendimiento que nadie garantiza. Aquí no se incluye; si tu cuenta paga intereses, llegarás un poco antes.',
      'Usar el <a href="/finanzas/fondo-emergencia">fondo de emergencia</a> para completar la meta.',
      'Juntar varias metas en una sola cifra y no saber cuál vas a cumplir.',
    ]] },
  ], fuentes: [F.ahorro, F.inpc] },

  '/finanzas/vivienda': { secciones: [
    { h: 'Qué resuelve esta ruta', b: ['Ayuda a comparar rentar y comprar con las mismas cuentas. No responde cuál conviene, porque eso depende de cuánto tiempo vivirás ahí, de tu ahorro y del precio de cada casa.'] },
    { h: 'Cómo se comparan', b: [[
      '<strong>Rentar:</strong> renta + servicios + depósito inicial. El costo es claro y puedes mudarte, pero el pago no construye patrimonio.',
      '<strong>Comprar:</strong> enganche + escrituración y avalúo + mensualidad + seguros + predial + mantenimiento. Solo la parte de la mensualidad que paga capital se vuelve patrimonio.',
    ]] },
    { h: 'Ejemplo con números', b: [
      `Casa de ${pesos(casa)}, enganche de 20% (${pesos(enganche)}) y crédito de ${pesos(casa - enganche)} a una tasa fija hipotética de 11% anual.`,
      { titulo: 'El mismo crédito a dos plazos', cab: ['Plazo', 'Mensualidad', 'Total de intereses'], filas: [
        ['15 años', pesos(m15), pesos(m15 * 180 - (casa - enganche))], ['20 años', pesos(m20), pesos(m20 * 240 - (casa - enganche))],
      ] },
      `Alargar cinco años baja la mensualidad ${pesos(m15 - m20)}, y a cambio suma ${pesos(m20 * 240 - m15 * 180)} de intereses. El cálculo no incluye seguros, comisiones ni gastos notariales: pídelos por escrito antes de comparar.`,
    ] },
    { h: 'Errores comunes', b: [[
      'Gastar todo el ahorro en el enganche y quedarse sin <a href="/finanzas/fondo-emergencia">respaldo</a> ni dinero para escriturar.',
      'Comparar la renta contra la mensualidad sola, sin predial, seguros ni mantenimiento.',
      'Tomar el crédito máximo autorizado como si fuera el que cabe en tu presupuesto.',
      'Firmar sin comparar el CAT. En <a href="/finanzas/match/hipotecas">hipotecas</a> está el que publica cada banco, con su fecha.',
    ]] },
  ], fuentes: [F.presupuesto, F.fondo] },
};
