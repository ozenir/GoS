import { treasuryFrom } from '../domain/plan/check';
import { useFinance } from '../store/finance';
import { authed } from './client';

const EVERY = 6 * 3_600_000;
const RETRY = 10 * 60_000;
let checked = 0;
let tried = 0;

/** O site do Tesouro não atende navegadores de outros endereços: quem consulta é o servidor da pessoa. Sem ele, a comparação segue com as taxas do Banco Central. */
export async function refreshTreasury(): Promise<void> {
  const now = Date.now();
  if (!useFinance.getState().link || now - checked < EVERY || now - tried < RETRY) return;
  tried = now;
  try {
    const treasury = treasuryFrom(await authed('/v1/mercado'));
    if (!treasury) return;
    useFinance.setState({ rates: { ...useFinance.getState().rates, treasury } });
    checked = now;
  } catch { /* servidor antigo, desligado ou sem internet */ }
}
