import { createElement } from 'react';
// @ts-expect-error o projeto não instala @types/react-dom
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));

import { demoData } from '../domain/demo';
import { systemToday } from '../store/clock';
import { useFinance } from '../store/finance';
import * as hooks from '../store/hooks';

it('todos os hooks calculam sobre dados reais e devolvem referências estáveis', () => {
  // No servidor o zustand lê o estado inicial: ele recebe os dados de demonstração.
  Object.assign(useFinance.getInitialState(), demoData(systemToday()));
  const month = systemToday().slice(0, 7);
  const runs: unknown[][] = [];
  const Probe = () => {
    const p = hooks.usePeriod('6m');
    runs.push([
      p, hooks.useDashboard(p), hooks.useMonthlyFlow(6), hooks.useCategoryTotals(p), hooks.useDailySpending(p), hooks.useAccountBalances(), hooks.useNetWorthHistory(12),
      hooks.useNetWorthBreakdown(), hooks.useBudget(month), hooks.useGoals(), hooks.useCards(), hooks.useInvoices('demo-c-nu'), hooks.useCommitments(6), hooks.usePortfolio(),
      hooks.useCalendar(month), hooks.useAlerts(), hooks.useHealthScore(), hooks.useMonthlyReport(month), hooks.useTransactions({ period: p, query: 'uber' }), hooks.useTransactionFlags(), hooks.useSubscriptions(),
    ]);
    return null;
  };
  renderToString(createElement(Probe));
  renderToString(createElement(Probe));
  runs[0].forEach((value, i) => { expect(value).toBeTruthy(); expect(runs[1][i]).toBe(value); });
  // Gasto por categoria e painel contam a mesma despesa.
  const [, dash, , cats] = runs[0] as [unknown, { expense: number }, unknown, { total: number }[]];
  expect(cats.reduce((s, c) => s + c.total, 0)).toBe(dash.expense);
});
