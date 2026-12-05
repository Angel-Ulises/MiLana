export const CETES_REFERENCE = {
  checkedAt: '2026-12-03',
  sourceDate: '2026-12-03',
  sourceLabel: 'cetesdirecto — Valores gubernamentales / CETES',
  sourceUrl: 'https://www.cetesdirecto.com/tablas/valores_gubernamentales/cetes.html',
  institution: 'Nacional Financiera, S.N.C. / cetesdirecto',
  nominalValueMx: 10,
  scope: 'Precios y tasas indicativas publicadas por cetesdirecto. No son una cotización, una promesa de rendimiento ni una recomendación de compra.',
  products: [
    { id: 'cetes-28', label: 'CETES 28 días', displayTerm: '1 mes', days: 28, indicativePrice: 9.95, grossAnnualRatePct: 6.20 },
    { id: 'cetes-91', label: 'CETES 91 días', displayTerm: '3 meses', days: 91, indicativePrice: 9.83, grossAnnualRatePct: 6.48 },
    { id: 'cetes-182', label: 'CETES 182 días', displayTerm: '6 meses', days: 182, indicativePrice: 9.68, grossAnnualRatePct: 6.65 },
    { id: 'cetes-364', label: 'CETES 364 días', displayTerm: '1 año', days: 364, indicativePrice: 9.34, grossAnnualRatePct: 6.88 },
    { id: 'cetes-728', label: 'CETES 728 días', displayTerm: '2 años', days: 728, indicativePrice: 8.65, grossAnnualRatePct: 7.77 },
  ],
};

export function getCetesReferenceById(id) {
  return CETES_REFERENCE.products.find((item) => item.id === id) || null;
}
