// Corte de la tabla oficial de cetesdirecto con fecha 2026-12-28, leído ese día por el monitor del repositorio
// (cetes-reference-watch, ejecución 52408636892). Las cinco tasas coinciden con los resultados de subasta que publica
// Banco de México (cuadro CF107), consultado el 2026-12-29. Evidencia: data/cetes/lecturas/2026-12-28.json.
// days es el plazo con el que se nombra el CETE; placementDays, los días reales al vencimiento en su última colocación.
export const CETES_REFERENCE = {
  // checkedAt: fecha de la lectura oficial verificada. sourceDate: fecha que encabeza la tabla oficial.
  // auctionDate: la tabla leída no publica fecha de subasta; queda en null en lugar de inferirla.
  checkedAt: '2026-12-28',
  sourceDate: '2026-12-28',
  auctionDate: null,
  verification: 'Tabla oficial leída por el monitor de MiLana el 2026-12-28; tasas cotejadas el 2026-12-29 con los resultados de subasta de Banco de México (cuadro CF107); evidencia en data/cetes/lecturas/2026-12-28.json.',
  sourceLabel: 'cetesdirecto — Valores gubernamentales / CETES',
  sourceUrl: 'https://www.cetesdirecto.com/tablas/valores_gubernamentales/cetes.html',
  placementLabel: 'Banco de México — Resultados de la subasta semanal (CF107)',
  placementUrl: 'https://www.banxico.org.mx/SieInternet/consultarDirectorioInternetAction.do?sector=22&accion=consultarCuadro&idCuadro=CF107&locale=es',
  institution: 'Nacional Financiera, S.N.C. / cetesdirecto',
  nominalValueMx: 10,
  scope: 'Precios y tasas indicativas publicadas por cetesdirecto. No son una cotización, una promesa de rendimiento ni una recomendación de compra.',
  products: [
    { id:'cetes-28', label:'CETES 28 días', displayTerm:'1 mes', days:28, indicativePrice:9.95, grossAnnualRatePct:6.35, placementDays:28, placementDate:'2026-12-24' },
    { id:'cetes-91', label:'CETES 91 días', displayTerm:'3 meses', days:91, indicativePrice:9.84, grossAnnualRatePct:6.50, placementDays:90, placementDate:'2026-12-24' },
    { id:'cetes-182', label:'CETES 182 días', displayTerm:'6 meses', days:182, indicativePrice:9.67, grossAnnualRatePct:6.70, placementDays:182, placementDate:'2026-12-24' },
    { id:'cetes-364', label:'CETES 364 días', displayTerm:'1 año', days:364, indicativePrice:9.36, grossAnnualRatePct:7.03, placementDays:350, placementDate:'2026-12-24' },
    { id:'cetes-728', label:'CETES 728 días', displayTerm:'2 años', days:728, indicativePrice:8.67, grossAnnualRatePct:7.78, placementDays:707, placementDate:'2026-12-17' },
  ],
};

export function getCetesReferenceById(id) {
  return CETES_REFERENCE.products.find((item) => item.id === id) || null;
}
