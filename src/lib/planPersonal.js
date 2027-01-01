// Importes en MXN. El presupuesto y la amortización se llevan a centavos.
const centavos = valor => Math.round(Number(valor) * 100);
export function importeValido(valor, max = 100_000_000) {
  return (typeof valor === 'number' || typeof valor === 'string') &&
    /^\d+(?:\.\d{1,2})?$/.test(String(valor)) && Number(valor) <= max;
}

export function presupuesto({ ingreso, gastos, pagos }) {
  if (![ingreso, gastos, pagos].every(v => importeValido(v))) return null;
  const gasto = centavos(gastos) + centavos(pagos);
  return { total: gasto / 100, libre: (centavos(ingreso) - gasto) / 100 };
}

export function metaAhorro({ objetivo, ahorro, plazo }) {
  if (![objetivo, ahorro].every(v => importeValido(v)) || Number(objetivo) <= 0 ||
      !/^\d+$/.test(String(plazo)) || Number(plazo) < 1 || Number(plazo) > 480) return null;
  const pendiente = Math.max(0, centavos(objetivo) - centavos(ahorro));
  return { pendiente: pendiente / 100, mensual: Math.ceil(pendiente / plazo) / 100 };
}

// Tasa nominal fija. Interés del mes sobre el saldo al inicio, abono a fin de mes.
function amortizar(saldo, tasa, pago) {
  let resta = centavos(saldo), intereses = 0;
  const filas = [];
  for (let mes=1; resta>0; mes++) {
    if (mes > 600) return { error:'El plazo supera los 50 años de esta simulación.' };
    const interes = Math.round(resta * centavos(tasa) / 120000);
    const cuota = Math.min(pago, resta + interes);
    if (cuota <= interes) return { error:'El pago no reduce el saldo. Tendría que superar los intereses del mes.', interes:interes/100 };
    const capital = cuota - interes;
    resta -= capital;
    intereses += interes;
    filas.push([mes, cuota/100, interes/100, capital/100, resta/100]);
  }
  return { meses:filas.length, intereses:intereses/100, total:(centavos(saldo)+intereses)/100, filas };
}

export function compararDeuda({ saldo, tasa, pago, extra }) {
  if (![saldo, pago, extra].every(v => importeValido(v)) || Number(saldo) <= 0 ||
      Number(pago) <= 0 || !importeValido(tasa, 300)) return null;
  const base = amortizar(saldo, tasa, centavos(pago));
  const conExtra = amortizar(saldo, tasa, centavos(pago) + centavos(extra));
  return {base, conExtra};
}

// Modelo de rendimiento de Banxico para CETES. Se compran títulos enteros.
// Se mantiene el remanente en efectivo y se redondea solo al presentar.
export function estimarCetes(monto, tasa, dias) {
  if (!importeValido(monto) || Number(monto) < 10 || !Number.isFinite(tasa) || tasa < 0 ||
      !Number.isInteger(dias) || dias <= 0) return null;
  const precio = 10 / (1 + tasa / 100 * dias / 360);
  const titulos = Math.floor(Number(monto) / precio);
  const invertido = precio * titulos;
  const remanente = Number(monto) - invertido;
  const alVencer = titulos * 10;
  return {precio, titulos, invertido, remanente, alVencer, ganancia:alVencer-invertido, total:alVencer+remanente};
}

// Solo se traslada una cantidad al pulsar el botón. No escribirla en la URL.
const clave = 'ml-aporte-simulador-v1';
export function pasarAporte(cantidad) {
  if (!importeValido(cantidad) || Number(cantidad) <= 0) return false;
  try {
    sessionStorage.setItem(clave, JSON.stringify({ cantidad:Number(cantidad), fecha:Date.now() }));
    return true;
  } catch { return false; }
}
export function recibirAporte() {
  try {
    const raw = sessionStorage.getItem(clave);
    sessionStorage.removeItem(clave);
    if (!raw) return null;
    const {cantidad, fecha} = JSON.parse(raw);
    const edad = Date.now() - fecha;
    if (Number.isFinite(fecha) && edad >= 0 && edad <= 5*60*1000 &&
        importeValido(cantidad) && cantidad > 0) return String(cantidad);
  } catch { /* El simulador funciona sin almacenamiento. */ }
  return null;
}
