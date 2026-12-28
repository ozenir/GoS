import type { DateISO, FinanceData } from '../types';
import { monthOf } from './dates';
import { illustrativeRates } from './rates';

export const SCHEMA_VERSION = 1;

export function emptyData(today: DateISO): FinanceData {
  return {
    schemaVersion: SCHEMA_VERSION,
    demo: false,
    profile: { name: '', onboarded: false },
    settings: { hideValues: false, theme: 'system', appLock: false },
    accounts: [], cards: [], paidInvoices: [], transactions: [], rules: [], budgets: [], goals: [], investments: [],
    assets: [], debts: [], scheduled: [], connections: [], netWorthHistory: [],
    rates: illustrativeRates(monthOf(today)),
  };
}
