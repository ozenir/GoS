import type { Cents, DateISO, FinanceData, Goal, GoalKind, GoalPlace, MarketRates, TreasuryRates, TreasuryTitle } from '../../types';
import { addDays, addMonths } from '../dates';
import { comparePlaces, goalProgress } from '../goals';

type Market = Pick<FinanceData, 'investments' | 'rates'>;
export interface InvestAim { kind: GoalKind; saved: Cents; monthly: Cents; months: number }
export interface InvestOption {
  place: GoalPlace;
  name: string;
  /** Rendimento ao ano, já sem imposto. */
  net: number;
  /** Quanto se tem no fim do prazo. */
  end: Cents;
  /** Dá para resgatar a qualquer dia sem perder. */
  daily: boolean;
  /** 'oferta': taxa publicada pelo Tesouro na última consulta. 'referencia': taxa comum, para comparar com a do banco. */
  basis: 'oferta' | 'referencia' | 'regra';
  due?: DateISO;
}

const two = (v: number) => (v * 100).toFixed(2).replace('.', ',');
const label = (t: TreasuryTitle): string => (t.kind === 'selic' ? (t.rate > 0 ? `Selic + ${two(t.rate)}%` : 'Selic') : t.kind === 'ipca' ? `IPCA + ${two(t.rate)}%` : `${two(t.rate)}% ao ano`);
const TITLE = { selic: 'Tesouro Selic', ipca: 'Tesouro IPCA+', prefixado: 'Tesouro Prefixado' } as const;

/** Taxa velha não serve para decidir. */
export const freshTreasury = (rates: MarketRates, today: DateISO): TreasuryRates | null => (rates.treasury && rates.treasury.asOf >= addDays(today, -15) ? rates.treasury : null);

/**
 * Onde deixar o dinheiro deste objetivo, do que mais rende para o que menos rende, já sem imposto. Só renda fixa com proteção do
 * Tesouro ou do FGC. Título com taxa travada só aparece se vencer até o prazo: vendido antes, pode devolver menos que o aplicado.
 */
export function investOptions(aim: InvestAim, today: DateISO, data: Market): InvestOption[] {
  const deadline = addMonths(today, Math.max(1, aim.months));
  const titles = freshTreasury(data.rates, today)?.titles ?? [];
  const found: Omit<InvestOption, 'net' | 'end'>[] = [];
  // Quanto mais perto do prazo o título vence, menos tempo o dinheiro fica parado depois.
  const nearest = (kind: TreasuryTitle['kind']) => titles.filter((t) => t.kind === kind && t.due > addMonths(today, 6) && (kind === 'selic' || t.due <= deadline)).sort((a, b) => (kind === 'selic' ? (a.due < b.due ? -1 : 1) : a.due < b.due ? 1 : -1))[0];
  const selic = nearest('selic');
  found.push({ place: { assetClass: 'tesouro', rateLabel: selic ? label(selic) : 'Selic' }, name: TITLE.selic, daily: true, basis: selic ? 'oferta' : 'referencia', due: selic?.due });
  found.push({ place: { assetClass: 'cdb', rateLabel: '100% do CDI' }, name: 'CDB com resgate diário', daily: true, basis: 'referencia' });
  found.push({ place: { assetClass: 'poupanca' }, name: 'Poupança', daily: true, basis: 'regra' });
  if (aim.kind !== 'reserva') {
    if (aim.months >= 9) found.push({ place: { assetClass: 'lci_lca', rateLabel: '90% do CDI' }, name: 'LCI ou LCA', daily: false, basis: 'referencia' });
    for (const kind of ['ipca', 'prefixado'] as const) {
      const t = nearest(kind);
      if (t) found.push({ place: { assetClass: 'tesouro', rateLabel: label(t) }, name: TITLE[kind], daily: false, basis: 'oferta', due: t.due });
    }
  }
  const goal = aimGoal(aim, today);
  const by = comparePlaces(goal, today, data, found.map((f) => f.place));
  return by.map(({ place, progress }) => ({ ...found.find((f) => f.place === place)!, net: progress.projection.netRate, end: progress.projection.balance })).sort((x, y) => y.net - x.net);
}
const aimGoal = (aim: InvestAim, today: DateISO): Goal => ({
  id: 'x', name: 'x', kind: aim.kind, target: 1e13, saved: aim.saved, deadline: addMonths(today, Math.max(1, aim.months)), monthlyContribution: aim.monthly, createdAt: today, plan: { price: 'fixo', raise: 0 },
});

/** Quanto do CDI um CDB precisa pagar para empatar com a opção. É a pergunta que se faz ao banco. */
export function cdbToMatch(option: InvestOption, aim: InvestAim, today: DateISO, data: Market): number | null {
  const net = (pct: number) => goalProgress({ ...aimGoal(aim, today), plan: { price: 'fixo', raise: 0, place: { assetClass: 'cdb', rateLabel: `${pct}% do CDI` } } }, today, data).projection.netRate;
  for (let lo = 80, hi = 160; ;) {
    if (net(hi) < option.net) return null;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (net(mid) >= option.net) hi = mid; else lo = mid + 1; }
    return lo;
  }
}
