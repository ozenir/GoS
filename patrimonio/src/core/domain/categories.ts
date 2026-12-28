import type { AssetClass, Category, Institution } from '../types';

/**
 * 'investimentos' é categoria especial: aporte (despesa) e resgate (receita) apenas mudam o dinheiro
 * de lugar, então não entram em consumo, renda, orçamento nem na taxa de poupança.
 */
export const INVESTMENT_CATEGORY = 'investimentos';
export const TRANSFER_CATEGORY_ID = 'transferencia';

/** colorSlot é único dentro de cada `kind`; despesas e receitas não dividem o mesmo gráfico. */
export const CATEGORIES: Category[] = [
  { id: 'moradia', name: 'Moradia', kind: 'despesa', icon: 'house', colorSlot: 0 },
  { id: 'alimentacao', name: 'Alimentação', kind: 'despesa', icon: 'shopping-cart', colorSlot: 1 },
  { id: 'transporte', name: 'Transporte', kind: 'despesa', icon: 'car', colorSlot: 2 },
  { id: 'saude', name: 'Saúde', kind: 'despesa', icon: 'heart-pulse', colorSlot: 3 },
  { id: 'educacao', name: 'Educação', kind: 'despesa', icon: 'graduation-cap', colorSlot: 4 },
  { id: 'lazer', name: 'Lazer', kind: 'despesa', icon: 'ticket', colorSlot: 5 },
  { id: 'assinaturas', name: 'Assinaturas', kind: 'despesa', icon: 'repeat', colorSlot: 6 },
  { id: 'investimentos', name: 'Investimentos', kind: 'despesa', icon: 'trending-up', colorSlot: 7 },
  { id: 'outros', name: 'Outros', kind: 'despesa', icon: 'shapes', colorSlot: 8 },
  { id: 'salario', name: 'Salário', kind: 'receita', icon: 'briefcase', colorSlot: 0 },
  { id: 'rendimentos', name: 'Rendimentos', kind: 'receita', icon: 'percent', colorSlot: 1 },
  { id: 'servicos', name: 'Serviços prestados', kind: 'receita', icon: 'laptop', colorSlot: 2 },
  { id: 'alugueis', name: 'Aluguéis', kind: 'receita', icon: 'key-round', colorSlot: 3 },
  { id: 'extras', name: 'Receitas extras', kind: 'receita', icon: 'sparkles', colorSlot: 4 },
  { id: 'outras_receitas', name: 'Outras receitas', kind: 'receita', icon: 'circle-plus', colorSlot: 5 },
];

/** Usada só para exibir transferências; fica fora de CATEGORIES para não aparecer em seletores. */
export const TRANSFER_CATEGORY: Category = {
  id: TRANSFER_CATEGORY_ID, name: 'Transferência', kind: 'despesa', icon: 'arrow-left-right', colorSlot: 8,
};

const byId = new Map([...CATEGORIES, TRANSFER_CATEGORY].map((c) => [c.id, c]));
/** Ids desconhecidos caem em "Outros" para a interface nunca quebrar. */
export const categoryById = (id: string): Category => byId.get(id) ?? byId.get('outros')!;
export const isCategoryId = (id: string): boolean => byId.has(id);

export const INSTITUTIONS: Institution[] = [
  { id: 'nubank', name: 'Nubank', short: 'Nu', color: '#820AD1' },
  { id: 'bb', name: 'Banco do Brasil', short: 'BB', color: '#F9DD16' },
  { id: 'caixa', name: 'Caixa', short: 'CX', color: '#005CA9' },
  { id: 'itau', name: 'Itaú', short: 'Itaú', color: '#EC7000' },
  { id: 'bradesco', name: 'Bradesco', short: 'Br', color: '#CC092F' },
  { id: 'santander', name: 'Santander', short: 'Sa', color: '#EC0000' },
  { id: 'inter', name: 'Inter', short: 'In', color: '#FF7A00' },
  { id: 'c6', name: 'C6 Bank', short: 'C6', color: '#242424' },
  { id: 'mercadopago', name: 'Mercado Pago', short: 'MP', color: '#009EE3' },
  { id: 'picpay', name: 'PicPay', short: 'PP', color: '#21C25E' },
  { id: 'btg', name: 'BTG Pactual', short: 'BTG', color: '#0B2A5B' },
  { id: 'xp', name: 'XP', short: 'XP', color: '#111111' },
  { id: 'sicredi', name: 'Sicredi', short: 'Sic', color: '#3FA110' },
  { id: 'sicoob', name: 'Sicoob', short: 'Scb', color: '#003641' },
  { id: 'outra', name: 'Outra instituição', short: 'Out', color: '#6B7280' },
];
const instById = new Map(INSTITUTIONS.map((i) => [i.id, i]));
export const institutionById = (id: string): Institution => instById.get(id) ?? instById.get('outra')!;

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  cdb: 'CDB',
  tesouro: 'Tesouro Direto',
  lci_lca: 'LCI e LCA',
  fundos: 'Fundos de investimento',
  acoes: 'Ações',
  etf: 'ETFs',
  fii: 'Fundos imobiliários',
  cripto: 'Criptomoedas',
  poupanca: 'Poupança',
};

/** Classes cujo ganho é juro acumulado, não oscilação de preço. */
export const ACCRUAL_CLASSES: readonly AssetClass[] = ['cdb', 'tesouro', 'lci_lca', 'fundos', 'poupanca'];
