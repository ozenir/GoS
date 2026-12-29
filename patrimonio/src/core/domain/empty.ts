import type { DateISO, FinanceData } from '../types';
import { OFFICIAL_RATES } from './rates-table';

export const SCHEMA_VERSION = 2;

export function emptyData(today: DateISO): FinanceData {
  return {
    schemaVersion: SCHEMA_VERSION,
    demo: false,
    profile: { name: '', onboarded: false },
    settings: { hideValues: false, theme: 'system', appLock: false },
    accounts: [], cards: [], paidInvoices: [], transactions: [], categories: [], rules: [], budgets: [], goals: [], investments: [],
    assets: [], debts: [], scheduled: [], connections: [], netWorthHistory: [],
    rates: OFFICIAL_RATES,
  };
}
