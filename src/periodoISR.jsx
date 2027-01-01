import { createContext, useContext, useEffect } from 'react';
import { nombreMes } from './lib/calculos-revisados.mjs';

// La calculadora avisa a la página qué mes está calculando, para que encabezado, título de la pestaña,
// ficha de fuentes y pie digan el mismo periodo que el resultado. null = el mes vigente.
export const ContextoPeriodoISR = createContext(() => {});

export function useAvisarPeriodoISR(periodo) {
  const avisar = useContext(ContextoPeriodoISR);
  useEffect(() => { avisar(periodo); return () => avisar(null); }, [avisar, periodo]);
}

// Calculadoras cuyo resultado depende del mes de la tarifa de ISR.
export const ETIQUETAS_PERIODO_ISR = {
  isr: {
    h1: (periodo) => `Impuesto de tu sueldo: calculadora de ISR, ${nombreMes(periodo)}`,
    titulo: (periodo) => `Cuánto ISR me quitan de mi sueldo en ${nombreMes(periodo)} | MiLana`,
  },
  'bruto-neto': {
    h1: (periodo) => `Cuánto me llega de mi sueldo: bruto a neto, ${nombreMes(periodo)}`,
    titulo: (periodo) => `Cuánto me llega de sueldo neto en ${nombreMes(periodo)} | MiLana`,
  },
};
