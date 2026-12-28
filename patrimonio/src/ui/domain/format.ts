import { formatPct, type AccountKind, type AssetKind, type DebtKind, type GoalKind, type InvoiceStatus, type Liquidity, type PaymentMethod, type Recurrence, type ScheduledItem } from '@/core';

import type { Tone } from '../components/Txt';
import type { IconName } from '../icons';

export const ACCOUNT_KIND: Record<AccountKind, { label: string; icon: IconName }> = {
  corrente: { label: 'Conta-corrente', icon: 'landmark' },
  poupanca: { label: 'Poupança', icon: 'piggy-bank' },
  pagamento: { label: 'Conta de pagamento', icon: 'smartphone' },
  dinheiro: { label: 'Dinheiro em espécie', icon: 'banknote' },
};

export const GOAL_KIND: Record<GoalKind, { label: string; icon: IconName; slot: number }> = {
  reserva: { label: 'Reserva de emergência', icon: 'umbrella', slot: 4 },
  imovel: { label: 'Compra de imóvel', icon: 'house', slot: 2 },
  veiculo: { label: 'Compra de veículo', icon: 'car', slot: 5 },
  viagem: { label: 'Viagem', icon: 'plane', slot: 6 },
  independencia: { label: 'Independência financeira', icon: 'sprout', slot: 7 },
  patrimonio: { label: 'Acumulação de patrimônio', icon: 'gem', slot: 0 },
  outro: { label: 'Outro objetivo', icon: 'flag', slot: 1 },
};

export const ASSET_KIND: Record<AssetKind, { label: string; icon: IconName }> = {
  imovel: { label: 'Imóvel', icon: 'house' },
  veiculo: { label: 'Veículo', icon: 'car' },
  outro: { label: 'Outro bem', icon: 'package' },
};

export const DEBT_KIND: Record<DebtKind, string> = {
  financiamento: 'Financiamento',
  emprestimo: 'Empréstimo',
  consignado: 'Consignado',
  outro: 'Outra dívida',
};

export const LIQUIDITY: Record<Liquidity, string> = {
  diaria: 'Diária',
  d1: 'Em 1 dia útil',
  d2: 'Em 2 dias úteis',
  d30: 'Em 30 dias',
  vencimento: 'Só no vencimento',
};

export const METHOD: Record<PaymentMethod, string> = {
  pix: 'Pix',
  debito: 'Débito',
  credito: 'Crédito',
  boleto: 'Boleto',
  ted: 'TED',
  dinheiro: 'Dinheiro',
  outro: 'Outro',
};

export const RECURRENCE: Record<Recurrence, string> = { nenhuma: 'Não repete', semanal: 'Toda semana', mensal: 'Todo mês', anual: 'Todo ano' };

export const SCHEDULED: Record<ScheduledItem['type'], { label: string; icon: IconName }> = {
  pagar: { label: 'A pagar', icon: 'circle-arrow-up' },
  receber: { label: 'A receber', icon: 'circle-arrow-down' },
  aplicacao: { label: 'Aplicação', icon: 'sprout' },
};

export const INVOICE: Record<InvoiceStatus, { label: string; tone: Tone; icon: IconName }> = {
  aberta: { label: 'Aberta', tone: 'accent', icon: 'circle-dashed' },
  fechada: { label: 'Fechada', tone: 'warning', icon: 'clock' },
  paga: { label: 'Paga', tone: 'positive', icon: 'check' },
  futura: { label: 'Futura', tone: 'secondary', icon: 'calendar' },
  vencida: { label: 'Vencida', tone: 'negative', icon: 'circle-alert' },
};

export const options = <K extends string>(map: Record<K, string | { label: string; icon?: IconName }>) =>
  (Object.entries(map) as [K, string | { label: string; icon?: IconName }][]).map(([value, v]) => (typeof v === 'string' ? { value, label: v } : { value, label: v.label, icon: v.icon }));

/** "3 anos e 2 meses" */
export function monthsText(n: number): string {
  if (n <= 0) return 'agora';
  const y = Math.floor(n / 12);
  const m = n % 12;
  const ys = y ? `${y} ${y === 1 ? 'ano' : 'anos'}` : '';
  const ms = m ? `${m} ${m === 1 ? 'mês' : 'meses'}` : '';
  return [ys, ms].filter(Boolean).join(' e ');
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const signedPct = (f: number, digits = 1) => `${f > 0 ? '+' : ''}${formatPct(f, digits)}`;
