import type { CategoryRule, Transaction, TransactionType } from '../types';
import { categoryById, INVESTMENT_CATEGORY, TRANSFER_CATEGORY_ID } from './categories';
import { normalizeMerchant, normalizeText } from './text';

/** Termos já normalizados. A primeira categoria com termo mais longo vence ("uber eats" > "uber"). */
const EXPENSE_TERMS: Record<string, string[]> = {
  alimentacao: [
    'ifood', 'ifd', 'uber eats', 'rappi', 'ze delivery', 'aiqfome', 'supermercado', 'supermercados', 'mercado', 'mercadinho',
    'hipermercado', 'atacadao', 'assai', 'carrefour', 'pao de acucar', 'sendas', 'makro', 'sams club', 'savegnago', 'zaffari',
    'angeloni', 'condor', 'guanabara', 'mundial supermercados', 'prezunic', 'hortifruti', 'sacolao', 'padaria', 'panificadora',
    'confeitaria', 'acougue', 'restaurante', 'lanchonete', 'pizzaria', 'hamburgueria', 'churrascaria', 'cafeteria', 'cafe',
    'mcdonalds', 'mc donalds', 'burger king', 'subway', 'habibs', 'outback', 'starbucks', 'bobs', 'spoleto', 'giraffas',
    'madero', 'cacau show', 'sorveteria', 'feira', 'emporio', 'oxxo', 'food', 'delivery', 'sushi', 'bar e lanches', 'almoco', 'jantar',
  ],
  transporte: [
    'uber', '99app', '99 app', '99pop', '99 pop', '99', 'cabify', 'taxi', 'buser', 'blablacar', 'posto', 'ipiranga', 'shell', 'petrobras',
    'auto posto', 'combustivel', 'gasolina', 'etanol', 'estacionamento', 'estapar', 'zona azul', 'sem parar', 'conectcar', 'veloe',
    'move mais', 'pedagio', 'ccr', 'metro', 'metrorio', 'cptm', 'bilhete unico', 'sptrans', 'riocard', 'onibus', 'passagem de onibus',
    'ipva', 'detran', 'licenciamento', 'oficina', 'auto pecas', 'pneus', 'lava rapido', 'seguro auto', 'financiamento veiculo',
    'financiamento do carro', 'localiza', 'movida', 'unidas',
  ],
  moradia: [
    'aluguel', 'condominio', 'iptu', 'enel', 'eletropaulo', 'light', 'cemig', 'copel', 'cpfl', 'celesc', 'coelba', 'neoenergia', 'equatorial',
    'energisa', 'edp', 'sabesp', 'cedae', 'copasa', 'sanepar', 'embasa', 'caesb', 'comgas', 'naturgy', 'ultragaz', 'liquigas', 'energia eletrica',
    'conta de luz', 'conta de agua', 'agua e esgoto', 'internet', 'vivo fibra', 'claro net', 'net servicos', 'telefonica', 'imobiliaria', 'quinto andar', 'quintoandar',
    'leroy merlin', 'telhanorte', 'tok stok', 'mobly', 'casas bahia', 'financiamento imobiliario', 'diarista', 'faxina', 'material de construcao',
  ],
  saude: [
    'farmacia', 'drogaria', 'drogasil', 'droga raia', 'raia', 'drogaria sao paulo', 'pague menos', 'pacheco', 'panvel', 'ultrafarma', 'hospital',
    'clinica', 'laboratorio', 'fleury', 'delboni', 'lavoisier', 'dasa', 'dentista', 'odonto', 'odontologia', 'psicologa', 'psicologo', 'terapia', 'fisioterapia',
    'medico', 'medica', 'consulta', 'exame', 'unimed', 'amil', 'bradesco saude', 'sulamerica saude', 'hapvida', 'notredame', 'plano de saude',
    'smart fit', 'smartfit', 'bio ritmo', 'bluefit', 'academia', 'gympass', 'wellhub', 'totalpass', 'otica',
  ],
  educacao: [
    'escola', 'colegio', 'faculdade', 'universidade', 'mensalidade escolar', 'curso', 'alura', 'udemy', 'coursera', 'hotmart', 'duolingo',
    'cultura inglesa', 'wizard', 'fisk', 'ccaa', 'kumon', 'livraria', 'saraiva', 'papelaria', 'kalunga', 'estacio', 'anhanguera', 'puc', 'fgv', 'senac', 'creche',
  ],
  lazer: [
    'cinema', 'cinemark', 'kinoplex', 'uci cinemas', 'cinepolis', 'ingresso', 'ingressos', 'sympla', 'eventim', 'ticketmaster', 'teatro', 'show', 'museu',
    'parque', 'steam', 'playstation', 'xbox', 'nintendo', 'riot games', 'hotel', 'pousada', 'airbnb', 'booking', 'decolar', 'hurb', '123milhas', 'latam', 'gol linhas',
    'azul linhas', 'cvc', 'viagem', 'bar', 'boteco', 'pub', 'choperia', 'cervejaria', 'balada', 'clube', 'livelo viagens',
  ],
  assinaturas: [
    'netflix', 'spotify', 'amazon prime', 'prime video', 'amazonprimebr', 'disney', 'disney plus', 'hbo max', 'max com', 'globoplay', 'paramount', 'deezer', 'tidal',
    'youtube premium', 'youtube', 'google one', 'google storage', 'icloud', 'apple com bill', 'apple bill', 'microsoft 365', 'office 365', 'dropbox', 'adobe',
    'canva', 'crunchyroll', 'telecine', 'premiere', 'kindle unlimited', 'audible', 'assinatura', 'meli mais', 'game pass', 'ps plus', 'uol', 'folha de s paulo', 'estadao',
  ],
  investimentos: [
    'aplicacao', 'aplicacao rdb', 'resgate', 'resgate rdb', 'tesouro direto', 'cdb', 'lci', 'lca', 'corretora', 'xp investimentos', 'rico investimentos', 'clear corretora',
    'btg pactual', 'nuinvest', 'b3', 'binance', 'mercado bitcoin', 'bitcoin', 'fundo de investimento', 'compra de acoes', 'aporte', 'previdencia', 'poupanca aplicacao', 'caixinha',
  ],
};

const INCOME_TERMS: Record<string, string[]> = {
  salario: ['salario', 'folha de pagamento', 'folha pagto', 'proventos folha', 'vencimentos', 'adiantamento salarial', 'decimo terceiro', '13o salario', '13 salario', 'ferias', 'holerite', 'pro labore', 'remuneracao'],
  rendimentos: ['rendimento', 'rendimentos', 'dividendo', 'dividendos', 'jcp', 'juros sobre capital', 'juros', 'provento', 'proventos', 'cupom', 'amortizacao fii'],
  servicos: ['freelance', 'freela', 'prestacao de servico', 'prestacao de servicos', 'servicos prestados', 'honorarios', 'consultoria', 'projeto', 'nota fiscal', 'nfs'],
  alugueis: ['aluguel', 'aluguel recebido', 'locacao'],
  extras: ['venda', 'cashback', 'premio', 'bonus', 'restituicao', 'imposto de renda', 'olx', 'enjoei', 'reembolso', 'plr', 'nota paulista'],
  investimentos: ['resgate', 'resgate rdb', 'resgate cdb', 'resgate tesouro', 'resgate de investimento', 'resgate fundo'],
};

/** Categoria sugerida: regras aprendidas > regras embutidas > genérica. */
export function suggestCategoryWith(
  description: string, type: TransactionType, rules: readonly CategoryRule[] = [],
): { categoryId: string; matched: boolean } {
  if (type === 'transferencia') return { categoryId: TRANSFER_CATEGORY_ID, matched: true };
  const text = ` ${normalizeText(description)} `;
  const core = ` ${normalizeMerchant(description)} `;

  let best: { categoryId: string; size: number } | null = null;
  const consider = (categoryId: string, term: string, bonus = 0) => {
    if (!term || (!text.includes(` ${term} `) && !(bonus && core.includes(` ${term} `)))) return;
    const size = term.length + bonus;
    if (!best || size > best.size) best = { categoryId, size };
  };
  for (const r of rules) {
    const kind = categoryById(r.categoryId).kind;
    // Regra de despesa não classifica receita, salvo 'investimentos', que vale nos dois sentidos.
    if (kind === type || r.categoryId === INVESTMENT_CATEGORY) consider(r.categoryId, r.pattern, r.learned ? 1000 : 500);
  }
  if (!best) {
    for (const [id, terms] of Object.entries(type === 'despesa' ? EXPENSE_TERMS : INCOME_TERMS)) {
      for (const term of terms) consider(id, term);
    }
  }
  const found = best as { categoryId: string } | null;
  return found
    ? { categoryId: found.categoryId, matched: true }
    : { categoryId: type === 'despesa' ? 'outros' : 'outras_receitas', matched: false };
}

export const merchantKey = (t: Pick<Transaction, 'merchant' | 'description'>): string =>
  normalizeMerchant(t.merchant || t.description);

/**
 * Muda a categoria e, com `learn`, cria a regra e a aplica às transações do mesmo estabelecimento
 * que foram classificadas automaticamente. Escolhas manuais do usuário nunca são sobrescritas.
 */
export function applyRecategorize(
  transactions: readonly Transaction[], rules: readonly CategoryRule[], id: string, categoryId: string,
  learn: boolean, newId: () => string,
): { transactions: Transaction[]; rules: CategoryRule[]; changed: number } {
  const target = transactions.find((t) => t.id === id);
  if (!target) throw new Error('Transação não encontrada.');
  if (target.type === 'transferencia') throw new Error('Transferências não têm categoria.');
  const key = merchantKey(target);
  const group = target.installment?.groupId;
  let changed = 0;
  const next = transactions.map((t) => {
    const same = t.id === id || (group !== undefined && t.installment?.groupId === group);
    const similar = learn && key !== '' && t.autoCategorized === true && t.type === target.type && merchantKey(t) === key;
    if (!same && !similar) return t;
    if (t.categoryId !== categoryId) changed += 1;
    else if (!same || !t.autoCategorized) return t;
    return { ...t, categoryId, autoCategorized: same ? false : true };
  });
  const nextRules = learn && key
    ? [...rules.filter((r) => !(r.pattern === key && (categoryById(r.categoryId).kind === categoryById(categoryId).kind))),
      { id: newId(), pattern: key, categoryId, learned: true }]
    : [...rules];
  return { transactions: next, rules: nextRules, changed };
}
