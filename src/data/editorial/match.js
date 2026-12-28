// Contenido propio de MiLana Match (portada y categorías). Los datos de producto se leen del catálogo que se le pasa,
// para que el ejemplo cambie junto con la ficha y conserve la fuente y la fecha de cada dato.
import { fechaLegible } from '../../lib/matchCatalog.js';
import { liquidarSaldo, mensualidad, pct, pesos } from '../../lib/editorial.js';
import { F } from './finanzas.js';
import { LIF } from './invertir.js';

const num = (v, re = /(\d+(?:\.\d+)?)\s?%/) => { const m = String(v ?? '').match(re); return m ? Number(m[1]) : null; };

export function editorialMatch(ruta, catalogo) {
  const prod = (slug) => { const p = catalogo.productos.find((x) => x.slug === slug); if (!p) throw new Error(`editorial match: falta ${slug}`); return p; };
  const dato = (slug, clave) => { const d = prod(slug).datos.find((x) => x.clave === clave); if (!d) throw new Error(`editorial match: falta ${slug}.${clave}`); return d; };
  const fuente = (slug, clave) => {
    const ev = dato(slug, clave).fuentes[0], f = catalogo.fuentes[ev.f];
    const fechas = [ev.calculo && `cálculo del ${fechaLegible(ev.calculo)}`, ev.corte && `corte de ${fechaLegible(ev.corte)}`, ev.emision && `emisión de ${fechaLegible(ev.emision)}`, `consultado el ${fechaLegible(ev.consulta)}`].filter(Boolean).join(', ');
    const generico = /^[a-z0-9.-]+\.[a-z]+$/i.test(f.titulo);
    return { t: generico ? `${prod(slug).nombre} (${f.titulo})` : f.titulo, u: f.url, f: fechas };
  };
  const cats = {
    '/finanzas/match': () => ({ secciones: [
      { h: 'Qué resuelve MiLana Match', b: ['Reúne en un mismo formato lo que cada institución publica por separado. No te dice qué contratar: te ayuda a llegar a la sucursal o a la aplicación con las preguntas correctas y con el dato oficial a la mano.'] },
      { h: 'Cómo usarlo, con un ejemplo', b: [{ pasos: [
        'Elige la categoría según lo que necesitas. Si vas a financiar una compra, empieza en crédito; si vas a guardar dinero, en ahorro.',
        `Abre dos fichas y compara el mismo renglón. En tarjetas, por ejemplo, Banregio Win publica un CAT de ${num(dato('banregio-win', 'cat').valor)}% y Klar uno de ${num(dato('klar-tarjeta-credito', 'cat').valor)}%. Son promedios para perfiles distintos: la diferencia te dice qué preguntar, no qué te van a cobrar.`,
        'Revisa la fecha. Un CAT vencido o en conflicto sirve como referencia, no como oferta.',
        'Confirma en la carátula del contrato antes de firmar.',
      ] }] },
      { h: 'Errores comunes', b: [['Leer N/D como cero o gratis.', 'Comparar un CAT de hipoteca con uno de tarjeta.', 'Elegir por una sola cifra sin leer comisiones ni condiciones.']] },
    ], fuentes: [F.tarjeta, fuente('banregio-win', 'cat'), fuente('klar-tarjeta-credito', 'cat')] }),

    '/finanzas/match/hipotecas': () => {
      const tasa = 11.2, valor = 1824244.42, credito = valor * 0.8;
      const m = mensualidad({ monto: credito, tasaAnual: tasa, meses: 180 }), sube = mensualidad({ monto: credito, tasaAnual: tasa + 1, meses: 180 });
      return { secciones: [
        { h: 'Cómo se calcula lo que pagarías', b: [
          `BBVA publica los supuestos de su CAT: tasa de ${tasa}%, 80% de aforo y 15 años. Aforo es la parte del valor que presta el banco. En su ejemplo de vivienda media, de ${pesos(valor)}, el crédito sería de ${pesos(credito)} y el enganche de ${pesos(valor - credito)}.`,
          `Con esos datos, la mensualidad de capital e intereses es de ${pesos(m)}. En 15 años se pagan ${pesos(m * 180 - credito)} de intereses. Un punto más de tasa la sube a ${pesos(sube)}, es decir, ${pesos((sube - m) * 180)} más en todo el plazo. Este cálculo es de MiLana y no incluye seguros ni comisiones.`,
        ] },
        { h: 'Errores comunes', b: [['Comparar una tasa “desde” con otra promedio: la primera es para el mejor perfil.', 'Olvidar avalúo, escrituración e impuestos, que se pagan al inicio y con dinero propio.', 'Suponer que adelantar pagos siempre reduce el plazo; pide que el banco te confirme si baja plazo o mensualidad.']] },
      ], fuentes: [fuente('mx-hipoteca-bbva-fija', 'cat')] };
    },

    '/finanzas/match/automotriz': () => {
      const tasa = num(dato('mx-auto-banorte-autoestrene-tradicional', 'tasa').valor), com = 250000 * 0.025 * 1.16;
      const f = (n) => mensualidad({ monto: 250000, tasaAnual: tasa, meses: n });
      return { secciones: [
        { h: 'Ejemplo: el plazo cambia el precio del auto', b: [
          `Usamos ${pesos(250000)} de crédito y la tasa “desde” ${tasa}% que publica Banorte Autoestrene. La comisión publicada de 2.5% más IVA serían ${pesos(com)} adicionales.`,
          { titulo: `Crédito de ${pesos(250000)} al ${tasa}% anual`, cab: ['Plazo', 'Mensualidad', 'Intereses totales'], filas: [36, 48, 60].map((n) => [`${n} meses`, pesos(f(n)), pesos(f(n) * n - 250000)]) },
          'La cuenta no incluye IVA sobre intereses, seguro ni accesorios, y la tasa que te ofrezcan puede ser mayor.',
        ] },
        { h: 'Errores comunes', b: [['Negociar solo la mensualidad: alargar el plazo la baja y encarece el auto.', 'Financiar el seguro sin revisar que también genera intereses.', 'No preguntar por un pago final o valor residual.', 'Firmar en la agencia sin cotizar el mismo monto y plazo en otro banco.']] },
      ], fuentes: [fuente('mx-auto-banorte-autoestrene-tradicional', 'cat')] };
    },

    '/finanzas/match/tarjetas': () => {
      const tasa = num(dato('bbva-azul', 'tasa').valor);
      const a = liquidarSaldo({ saldo: 10000, tasaAnual: tasa, pago: 800 }), b = liquidarSaldo({ saldo: 10000, tasaAnual: tasa, pago: 1500 });
      return { secciones: [
        { h: 'Ejemplo: cuánto cuesta financiar una compra', b: [
          `Un saldo de ${pesos(10000)} con la tasa promedio ponderada que publica BBVA Azul, ${tasa}% anual, genera cerca de ${pesos(10000 * tasa / 1200 * 1.16)} de intereses e IVA el primer mes. Pagando ${pesos(800)} al mes y sin comprar nada más, se liquida en ${a.meses} meses y cuesta ${pesos(a.costo)}. Con ${pesos(1500)} al mes son ${b.meses} meses y ${pesos(b.costo)}.`,
          'Si pagas cada mes el total para no generar intereses, la tasa casi no te afecta: en ese caso compara anualidad, cuotas de administración y requisitos de uso.',
        ] },
        { h: 'Errores comunes', b: [['Elegir por el CAT cuando siempre pagas el total, o por la anualidad cuando sueles deber.', 'Creer que “sin anualidad” significa sin cobros: algunas tienen cuota mensual si no hay consumo mínimo.', 'Retirar efectivo del crédito, que suele tener comisión aparte.']] },
      ], fuentes: [F.tarjeta, fuente('bbva-azul', 'tasa')] };
    },

    '/finanzas/match/creditos-personales': () => {
      const tasa = num(dato('santander-personal', 'tasa').valor), monto = 50000, com = monto * 0.0175;
      const f = (n) => mensualidad({ monto, tasaAnual: tasa, meses: n });
      return { secciones: [
        { h: 'Ejemplo: lo que recibes y lo que devuelves', b: [
          `Santander publica una tasa promedio ponderada de ${tasa}% y una comisión de 1.75% por disposición. Con ${pesos(monto)}, la comisión es de ${pesos(com)} antes de IVA: si se descuenta al inicio, recibes ${pesos(monto - com)} y debes ${pesos(monto)}.`,
          `A 24 meses la mensualidad sería de ${pesos(f(24))} y los intereses sumarían ${pesos(f(24) * 24 - monto)}. A 48 meses baja a ${pesos(f(48))}, pero los intereses suben a ${pesos(f(48) * 48 - monto)}. Son cálculos de MiLana sin IVA sobre intereses.`,
        ] },
        { h: 'Errores comunes', b: [['Pedir más de lo necesario porque la mensualidad alcanza.', 'Pagar por adelantado para “liberar” un crédito. Es una señal frecuente de fraude: verifica la entidad en CONDUSEF.', 'Consolidar deudas y volver a usar las tarjetas liberadas.']] },
      ], fuentes: [fuente('santander-personal', 'tasa')] };
    },

    '/finanzas/match/cuentas': () => ({ secciones: [
      { h: 'Qué resuelve esta comparación', b: ['La misma cuenta puede salir gratis para una persona y cara para otra. El costo depende de tus movimientos, así que conviene calcularlo con tu propio mes.'] },
      { h: 'Cómo calcular tu costo, con un ejemplo', b: [
        `Anota cuántas veces haces cada operación y multiplica por la comisión del tarifario. Con cifras hipotéticas: tres retiros en cajeros de otro banco a ${pesos(35)} cada uno y una cuota de ${pesos(60)} por no mantener el saldo mínimo suman ${pesos(165)} al mes, o ${pesos(165 * 12)} al año. Si cambias a cajeros propios, ahorras ${pesos(105 * 12)} de ese total sin cambiar de cuenta.`,
        'El saldo mínimo también cuesta: es dinero que no puedes usar sin que te cobren.',
      ] },
      { h: 'Cómo está protegido tu dinero', b: ['Las fichas de banco del catálogo citan la cobertura del IPAB: hasta 400,000 UDI por persona y por banco, para las operaciones garantizadas. En las sociedades financieras populares el fondo es otro y cubre hasta 25,000 UDI. Una aplicación no es una entidad: busca en el contrato quién recibe el depósito.'] },
      { h: 'Errores comunes', b: [['Abrir la cuenta sin revisar el límite mensual de depósitos, sobre todo si ahí llegará tu nómina.', 'Sumar varias cuentas del mismo banco como si cada una tuviera su propia protección.', 'Dejar activa una cuenta que ya no usas y que cobra por mantenimiento.']] },
    ], fuentes: [fuente('bbva-libreton-digital', 'proteccion'), { t: 'Ley de Ahorro y Crédito Popular, art. 105', u: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LACP.pdf', f: 'consultado el 28 de diciembre de 2026' }] }),

    '/finanzas/match/ahorro': () => {
      const n = num(dato('nu-cajitas-24-7', 'gat_nominal').valor), r = num(dato('nu-cajitas-24-7', 'gat_real').valor);
      return { secciones: [
        { h: 'Cómo se lee la GAT', b: [`La GAT nominal estima cuánto crece tu dinero en un año, después de comisiones y antes de impuestos. La GAT real le descuenta la inflación esperada. La ficha de Cajitas Nu 24/7 registra ${pct(n, 2)} nominal y ${pct(r, 2)} real.`] },
        { h: 'Ejemplo con números', b: [`${pesos(20000)} durante un año completo a una GAT nominal de ${pct(n, 2)} darían ${pesos(20000 * n / 100)} antes de impuestos. La retención de ISR prevista para 2027 es de 0.68% del capital: unos ${pesos(20000 * 0.0068)}. Quedarían alrededor de ${pesos(20000 * n / 100 - 136)}. En poder de compra, con la GAT real, el avance sería cercano a ${pesos(20000 * r / 100)}.`] },
        { h: 'Errores comunes', b: [['Aplicar la tasa anunciada a todo el saldo cuando solo cubre hasta un tope.', 'Comparar un depósito a 30 días con uno a 360 sin preguntar qué tasa habrá al renovar.', 'Poner el fondo de emergencia a plazo fijo.', 'Rebasar el monto protegido en una sola entidad. En una SOFIPO son 25,000 UDI por persona, no por apartado.']] },
      ], fuentes: [fuente('nu-cajitas-24-7', 'gat_nominal'), fuente('klar-deposito-light-30', 'proteccion'), LIF[2027]] };
    },

    '/finanzas/match/inversiones': () => ({ secciones: [
      { h: 'Qué resuelve esta comparación', b: ['Tres productos pueden mostrar un porcentaje parecido y significar cosas distintas: lo que pagará un título si lo conservas, lo que ganó un fondo en el pasado o una tasa que puede cambiar mañana. Aquí se ve cuál es cuál.'] },
      { h: 'Cómo pasar de tasa anual a pesos', b: [`Fórmula: monto × tasa × días ÷ 360. Con ${pesos(10000)} a una tasa supuesta de 7% anual, 30 días producen ${pesos(10000 * 0.07 * 30 / 360, 2)}, no ${pesos(700)}. Después se resta la retención de ISR: con la tasa de 2027, 0.68% anual sobre el capital, son ${pesos(10000 * 0.0068 * 30 / 365, 2)}. Quedan ${pesos(10000 * 0.07 * 30 / 360 - 10000 * 0.0068 * 30 / 365, 2)}.`] },
      { h: 'Tres preguntas para cada ficha', b: [{ pasos: ['¿El porcentaje es una promesa contractual, un dato histórico o una tasa variable?', '¿Qué día puedo tener el dinero de vuelta en mi cuenta? Revisa horarios y días hábiles.', '¿Qué pasa con mis títulos si el intermediario cierra? Pregunta quién los custodia.'] }] },
      { h: 'Errores comunes', b: [['Tratar un fondo de deuda como si fuera una cuenta con saldo garantizado.', 'Anualizar un mes excepcional.', 'No distinguir la protección de un depósito bancario de la custodia de valores: no son lo mismo.']] },
    ], fuentes: [LIF[2027], ...['bonddia-pf2', 'gbm-smart-cash-pesos'].map((s) => fuente(s, 'liquidez'))] }),

    '/finanzas/match/seguros': () => ({ secciones: [
      { h: 'Qué resuelve esta comparación', b: ['La prima dice cuánto pagas por el seguro. Lo que importa el día del accidente es cuánto pones tú y qué no está cubierto. Estas fichas separan ambas cosas.'] },
      { h: 'Cómo se calcula lo que pagarías tú', b: [
        `<strong>Gastos médicos.</strong> Primero el deducible y luego el coaseguro sobre el resto. Con cifras hipotéticas: una cuenta de ${pesos(120000)}, deducible de ${pesos(20000)} y coaseguro de 10%. Pagas ${pesos(20000)} + 10% de ${pesos(100000)} = ${pesos(30000)}, y la aseguradora ${pesos(90000)}.`,
        `<strong>Auto.</strong> El deducible es un porcentaje del valor del vehículo. AXA publica 5% en daños materiales y 10% en robo total: en un auto de ${pesos(300000)} serían ${pesos(15000)} y ${pesos(30000)}. Un golpe de ${pesos(12000)} lo pagarías completo, porque no alcanza el deducible.`,
      ] },
      { h: 'Errores comunes', b: [['Comparar primas con deducibles o sumas aseguradas diferentes.', 'Omitir una enfermedad o el uso real del auto en la solicitud: puede dejarte sin pago.', 'Creer que la cobertura amplia incluye todo, como el robo de partes.', 'Asegurar tu vida sin actualizar a los beneficiarios.']] },
    ], fuentes: [fuente('axa-auto-individual-amplia', 'deducibles_publicados'), fuente('gnp-linea-azul-versatil', 'deducible')] }),

    '/finanzas/match/afores': () => {
      const irn = catalogo.productos.filter((p) => p.categoria === 'afores').map((p) => [p.entidad, num(p.datos.find((d) => d.clave === 'irn')?.valor)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
      const [alto, bajo] = [irn[0], irn.at(-1)];
      return { secciones: [
        { h: 'Qué mide el IRN', b: ['Es el rendimiento que tuvo la cuenta después de cobrar la comisión. Se compara dentro de la misma generación, porque una persona joven y una cercana al retiro no invierten igual.'] },
        { h: 'Ejemplo: qué significan esos puntos', b: [`En las fichas, el IRN va de ${pct(bajo[1], 2)} (${bajo[0]}) a ${pct(alto[1], 2)} (${alto[0]}). Si un saldo de ${pesos(100000)} creciera a esas tasas durante cinco años, sin aportaciones, llegaría a ${pesos(100000 * (1 + bajo[1] / 100) ** 5)} o a ${pesos(100000 * (1 + alto[1] / 100) ** 5)}. Es aritmética para entender la distancia: el indicador es histórico y no anticipa los próximos cinco años.`, `La comisión casi no distingue a unas de otras: 0.54% de ${pesos(100000)} son ${pesos(540)} al año, y 0.52% son ${pesos(520)}.`] },
        { h: 'Errores comunes', b: [['Cambiarte por el resultado de un solo periodo.', 'Restar la comisión al IRN: ya está descontada.', 'Ver una generación que no es la tuya.', 'Firmar un traspaso con un promotor que pide tu contraseña o fotos de tu identificación sin explicar para qué.']] },
      ], fuentes: [fuente('afore-profuturo-sb9094', 'irn')] };
    },
  };
  return cats[ruta]?.() || null;
}
