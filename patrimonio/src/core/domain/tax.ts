import type { AssetClass, DateISO } from '../types';

/**
 * O que vem de lei ou contrato, e não de uma série do Banco Central: nenhuma API oficial publica isto.
 * Tudo fica aqui, com a fonte, para mudar em um lugar só. Conferido em 29/12/2026.
 */

/** Lei 11.033/2004: IR sobre o rendimento de CDB, Tesouro e fundos, pelo prazo de cada depósito. */
export const incomeTaxByDays = (days: number): number => (days <= 180 ? 0.225 : days <= 360 ? 0.2 : days <= 720 ? 0.175 : 0.15);
/** O mesmo, por mês cheio: 6 meses já passam de 180 dias. */
export const incomeTaxByMonths = (months: number): number => (months < 6 ? 0.225 : months < 12 ? 0.2 : months < 24 ? 0.175 : 0.15);

/** Lei 15.588/2026: LCI e LCA emitidas a partir desta data pagam 5% sobre o ganho, e as anteriores seguem isentas. */
export const LETTER_TAX_FROM: DateISO = '2027-01-01';
export const LETTER_TAX = 0.05;

/** Lei 12.703/2012: com a Selic até este nível, a poupança rende 70% dela. */
export const SAVINGS_SELIC = 0.085;
export const SAVINGS_SHARE = 0.7;

/** Custódia da B3 no Tesouro Direto, ao ano. */
export const TREASURY_FEE = 0.002;

/** IR por meses guardados; nulo para o que é isento ou não se calcula por taxa. */
export function taxOfClass(c: AssetClass): ((months: number) => number) | null {
  if (c === 'lci_lca') return () => LETTER_TAX;
  return c === 'cdb' || c === 'tesouro' || c === 'fundos' ? incomeTaxByMonths : null;
}
