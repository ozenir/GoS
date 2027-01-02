import type { Account, DateISO, ID, Transaction } from '../types';
import { institutionById } from './categories';
import { addDays, addMonths, dayOf, diffDays, monthOf, toDayNumber, weekday } from './dates';

/**
 * Porta de entrada para o Open Finance. O app nunca pede nem recebe senha: a autorização acontece no
 * ambiente do banco e o provedor devolve apenas o identificador do consentimento.
 */
export interface OpenFinanceProvider {
  readonly id: string;
  /** true quando os dados são fictícios. */
  readonly demo: boolean;
  requestConsent(institutionId: string, today: DateISO): Promise<{ consentId: string; permissions: string[]; expires: DateISO }>;
  /** Contas e transações desde `since`; `externalId` deve ser estável entre chamadas. */
  fetch(consentId: string, institutionId: string, since: DateISO, today: DateISO): Promise<OpenFinanceData>;
  revoke(consentId: string): Promise<void>;
}

export interface OpenFinanceData {
  accounts: (Omit<Account, 'id' | 'source' | 'openingBalance'> & { externalId: string; /** saldo antes de `since` */ openingBalance: number })[];
  transactions: (Omit<Transaction, 'id' | 'source' | 'accountId'> & { externalId: string; accountExternalId: string })[];
}

export const CONSENT_PERMISSIONS = ['Dados cadastrais', 'Saldos', 'Extrato de transações'];
/** Conta criada por uma conexão: o prefixo liga uma à outra para que desconectar limpe o que é fictício. */
export const connectionAccountId = (connectionId: ID, externalId: string): ID => `${connectionId}/${externalId}`;

const wait = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

const PURCHASES: [string, string, number, number][] = [
  ['Supermercado Dia', 'alimentacao', 6_400, 14_800], ['Padaria Estrela', 'alimentacao', 1_250, 3_400], ['Uber', 'transporte', 1_390, 3_250],
  ['Drogaria São Paulo', 'saude', 2_490, 8_900], ['Cinemark', 'lazer', 3_800, 7_600],
];

/** Dados fictícios e determinísticos por instituição e data: sincronizar de novo não duplica nada. */
export function createDemoProvider(latencyMs = 900): OpenFinanceProvider {
  return {
    id: 'demonstracao',
    demo: true,
    async requestConsent(institutionId, today) {
      await wait(latencyMs);
      return { consentId: `demo-${institutionId}`, permissions: [...CONSENT_PERMISSIONS], expires: addMonths(today, 12) };
    },
    async fetch(_consentId, institutionId, since, today) {
      await wait(latencyMs);
      const seed = [...institutionId].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
      const accountExternalId = `${institutionId}-corrente`;
      const transactions: OpenFinanceData['transactions'] = [];
      for (let i = 0; i <= diffDays(since, today); i++) {
        const date = addDays(since, i);
        const n = (toDayNumber(date) * 37 + seed) % 1000;
        const base = { date, accountExternalId, recurrence: 'nenhuma' as const, autoCategorized: true };
        if (dayOf(date) === 5) {
          transactions.push({ ...base, type: 'receita', amount: 180_000 + seed * 7, description: 'Pix recebido, serviço prestado', categoryId: 'servicos', method: 'pix', externalId: `${accountExternalId}-r-${date}` });
        }
        if (weekday(date) % 3 === seed % 3) {
          const [merchant, categoryId, min, max] = PURCHASES[n % PURCHASES.length];
          transactions.push({ ...base, type: 'despesa', amount: min + Math.floor(((max - min) * n) / 1000), description: merchant, merchant, categoryId, method: 'debito', externalId: `${accountExternalId}-d-${date}` });
        }
      }
      return {
        accounts: [{ externalId: accountExternalId, name: `${institutionById(institutionId).name} (demonstração)`, institutionId, kind: 'corrente', openingBalance: 150_000 + (seed % 90) * 1_000 }],
        transactions,
      };
    },
    async revoke() { await wait(Math.min(latencyMs, 200)); },
  };
}
export const syncStart = (today: DateISO): DateISO => `${monthOf(addMonths(today, -2))}-01`;
