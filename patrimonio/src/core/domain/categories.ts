import type { AssetClass, Category, CategoryKind, Institution } from '../types';

/**
 * 'investimentos' é categoria especial: aporte (despesa) e resgate (receita) apenas mudam o dinheiro
 * de lugar, então não entram em consumo, renda, orçamento nem na taxa de poupança.
 */
export const INVESTMENT_CATEGORY = 'investimentos';
export const TRANSFER_CATEGORY_ID = 'transferencia';

const cat = (kind: CategoryKind) => (id: string, name: string, icon: string, colorSlot: number): Category => ({ id, name, kind, icon, colorSlot });
const out = cat('despesa');
const inn = cat('receita');

/**
 * As categorias que já vêm no app, na ordem em que aparecem para escolher. A paleta tem oito cores que se distinguem
 * bem, então categorias diferentes podem ter a mesma; num gráfico, `chartSlots` garante que elas não se repitam.
 */
export const CATEGORIES: readonly Category[] = [
  out('mercado', 'Mercado', 'shopping-cart', 7),
  out('alimentacao', 'Alimentação', 'utensils', 1),
  out('moradia', 'Moradia', 'house', 0),
  out('contas', 'Contas da casa', 'plug-zap', 4),
  out('transporte', 'Transporte', 'car', 2),
  out('financiamentos', 'Financiamentos', 'landmark', 3),
  out('saude', 'Saúde', 'heart-pulse', 3),
  out('farmacia', 'Farmácia', 'pill', 7),
  out('academia', 'Academia e esportes', 'dumbbell', 5),
  out('beleza', 'Beleza e cuidados', 'scissors', 6),
  out('pet', 'Pet', 'paw-print', 4),
  out('filhos', 'Filhos', 'baby', 1),
  out('educacao', 'Educação', 'graduation-cap', 4),
  out('compras', 'Compras', 'shopping-bag', 0),
  out('roupas', 'Roupas e calçados', 'shirt', 6),
  out('lazer', 'Lazer', 'ticket', 5),
  out('viagem', 'Viagens', 'plane', 2),
  out('assinaturas', 'Assinaturas', 'repeat', 6),
  out('presentes', 'Presentes e doações', 'gift', 3),
  out('emprestimos', 'Empréstimos e dívidas', 'hand-coins', 1),
  out('seguros', 'Seguros', 'shield-check', 2),
  out('impostos', 'Impostos e taxas', 'receipt-text', 5),
  out('investimentos', 'Investimentos', 'trending-up', 7),
  out('outros', 'Outros', 'shapes', 8),
  inn('salario', 'Salário', 'briefcase', 0),
  inn('servicos', 'Serviços prestados', 'laptop', 2),
  inn('rendimentos', 'Rendimentos', 'percent', 1),
  inn('alugueis', 'Aluguéis', 'key-round', 3),
  inn('aposentadoria', 'Aposentadoria e benefícios', 'umbrella', 6),
  inn('vendas', 'Vendas', 'tag', 7),
  inn('reembolsos', 'Reembolsos', 'history', 5),
  inn('extras', 'Receitas extras', 'sparkles', 4),
  inn('outras_receitas', 'Outras receitas', 'circle-plus', 5),
];
/** As que chegaram depois: só elas entram na proposta de organizar o que já estava registrado. */
export const NEWER_CATEGORIES: ReadonlySet<string> = new Set([
  'mercado', 'contas', 'financiamentos', 'farmacia', 'academia', 'beleza', 'pet', 'filhos', 'compras', 'roupas', 'viagem', 'presentes', 'emprestimos', 'seguros', 'impostos',
  'aposentadoria', 'vendas', 'reembolsos',
]);
/** Cores que a pessoa pode dar a uma categoria sua. */
export const COLOR_SLOTS = 8;
export const MAX_CUSTOM_CATEGORIES = 60;

/** Usada só para exibir transferências; fica fora de CATEGORIES para não aparecer em seletores. */
export const TRANSFER_CATEGORY: Category = {
  id: TRANSFER_CATEGORY_ID, name: 'Transferência', kind: 'despesa', icon: 'arrow-left-right', colorSlot: 8,
};

const builtIn = new Map([...CATEGORIES, TRANSFER_CATEGORY].map((c) => [c.id, c]));

// ───────────── Categorias criadas pela pessoa ─────────────

export const CUSTOM_PREFIX = 'cat-';
export const isCustomId = (id: string): boolean => id.startsWith(CUSTOM_PREFIX) && id.length > CUSTOM_PREFIX.length;

/** Antes de "Outros", que é sempre a última opção. */
const withCustom = (custom: readonly Category[]): Category[] =>
  (['despesa', 'receita'] as const).flatMap((kind) => {
    const base = CATEGORIES.filter((c) => c.kind === kind);
    const own = custom.filter((c) => c.kind === kind).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    return [...base.slice(0, -1), ...own, base[base.length - 1]];
  });

let custom: readonly Category[] = [];
let every: readonly Category[] = withCustom([]);
let byId = new Map(builtIn);
/** Chamado pelo store sempre que as categorias do espaço aberto mudam: nome e cor são consultados em muitos cálculos. */
export function setCustomCategories(list: readonly Category[]): void {
  if (list === custom) return;
  custom = list;
  every = withCustom(list);
  byId = new Map([...builtIn, ...list.map((c) => [c.id, c] as const)]);
}
/** As do app e as da pessoa, na ordem de exibição. */
export const allCategories = (kind?: CategoryKind): readonly Category[] => (kind ? every.filter((c) => c.kind === kind) : every);

/** Ids desconhecidos caem em "Outros" para a interface nunca quebrar. */
export const categoryById = (id: string): Category => byId.get(id) ?? byId.get('outros')!;
/** A categoria de um lançamento. Se ela sumiu, uma receita continua sendo receita. */
export const categoryOf = (t: { categoryId: string; type: string }): Category =>
  byId.get(t.categoryId) ?? byId.get(t.type === 'receita' ? 'outras_receitas' : 'outros')!;
/** Uma categoria da pessoa é aceita pelo formato: ela pode ser de um espaço que não é o aberto agora. */
export const isCategoryId = (id: string): boolean => builtIn.has(id) || isCustomId(id);

/**
 * Cor de cada categoria dentro de um mesmo gráfico. Quem divide a cor com outra usa a próxima livre; a ordem é a do
 * catálogo, e não a do valor, para a cor não trocar quando um gasto passa o outro.
 */
export function chartSlots(list: readonly Category[]): Map<string, number> {
  const order = new Map(every.map((c, i) => [c.id, i]));
  const used = new Set<number>();
  const result = new Map<string, number>();
  for (const c of [...list].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))) {
    let slot = c.colorSlot;
    if (slot < COLOR_SLOTS) for (let i = 0; i < COLOR_SLOTS && used.has(slot); i++) slot = (slot + 1) % COLOR_SLOTS;
    used.add(slot);
    result.set(c.id, slot);
  }
  return result;
}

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
  { id: 'sofisa', name: 'Sofisa', short: 'Sof', color: '#17B497' },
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
