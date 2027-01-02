import type { CategoryRule, Debt, FinanceData, ID, ScheduledItem, Transaction, TransactionType } from '../types';
import { allCategories, categoryById, INVESTMENT_CATEGORY, isCustomId, NEWER_CATEGORIES, TRANSFER_CATEGORY_ID } from './categories';
import { normalizeMerchant, normalizeText } from './text';

/** Termos já normalizados. A primeira categoria com termo mais longo vence ("uber eats" > "uber"). */
const EXPENSE_TERMS: Record<string, string[]> = {
  mercado: [
    'supermercado', 'supermercados', 'mercado', 'mercadinho', 'hipermercado', 'atacadao', 'atacadista', 'assai', 'carrefour', 'pao de acucar', 'sendas', 'makro', 'sams club',
    'savegnago', 'zaffari', 'angeloni', 'condor', 'guanabara', 'mundial supermercados', 'prezunic', 'hortifruti', 'sacolao', 'quitanda', 'acougue', 'feira', 'emporio', 'mercearia', 'oxxo',
  ],
  alimentacao: [
    'ifood', 'ifd', 'uber eats', 'rappi', 'ze delivery', 'aiqfome', 'padaria', 'panificadora', 'confeitaria', 'doceria', 'restaurante', 'lanchonete', 'pizzaria', 'hamburgueria',
    'churrascaria', 'cafeteria', 'cafe', 'mcdonalds', 'mc donalds', 'burger king', 'subway', 'habibs', 'outback', 'starbucks', 'bobs', 'spoleto', 'giraffas',
    'madero', 'cacau show', 'sorveteria', 'food', 'delivery', 'sushi', 'bar e lanches', 'almoco', 'jantar', 'lanche', 'marmita',
  ],
  transporte: [
    'uber', '99app', '99 app', '99pop', '99 pop', '99', 'cabify', 'taxi', 'indrive', 'buser', 'blablacar', 'posto', 'ipiranga', 'shell', 'petrobras',
    'auto posto', 'combustivel', 'gasolina', 'etanol', 'estacionamento', 'estapar', 'zona azul', 'sem parar', 'conectcar', 'veloe',
    'move mais', 'pedagio', 'ccr', 'metro', 'metrorio', 'cptm', 'bilhete unico', 'sptrans', 'riocard', 'onibus', 'passagem de onibus',
    'oficina', 'mecanico', 'auto pecas', 'pneus', 'lava rapido', 'localiza', 'movida', 'unidas',
  ],
  moradia: [
    'aluguel', 'condominio', 'imobiliaria', 'quinto andar', 'quintoandar', 'leroy merlin', 'telhanorte', 'tok stok', 'mobly', 'diarista', 'faxina', 'material de construcao',
    'reforma', 'moveis', 'encanador', 'eletricista', 'pedreiro',
  ],
  contas: [
    'enel', 'eletropaulo', 'light', 'cemig', 'copel', 'cpfl', 'celesc', 'coelba', 'neoenergia', 'equatorial', 'energisa', 'edp', 'sabesp', 'cedae', 'copasa', 'sanepar', 'embasa', 'caesb',
    'comgas', 'naturgy', 'ultragaz', 'liquigas', 'energia eletrica', 'energia', 'luz', 'conta de luz', 'agua', 'conta de agua', 'agua e esgoto', 'gas', 'botijao', 'internet', 'telefone', 'celular',
    'vivo fibra', 'vivo', 'claro net', 'claro', 'tim', 'net servicos', 'telefonica',
  ],
  financiamentos: [
    'financiamento', 'financiamento imobiliario', 'financiamento veiculo', 'financiamento do carro', 'financiamento da casa', 'parcela do carro', 'parcela da casa', 'parcela da moto',
    'parcela do apartamento', 'prestacao', 'prestacao da casa', 'prestacao do carro', 'consorcio', 'minha casa minha vida', 'habitacional', 'credito habitacional',
  ],
  emprestimos: ['emprestimo', 'emprestimo pessoal', 'emprestimo consignado', 'consignado', 'credito pessoal', 'cheque especial', 'renegociacao', 'divida', 'crefisa'],
  saude: [
    'hospital', 'clinica', 'laboratorio', 'fleury', 'delboni', 'lavoisier', 'dasa', 'dentista', 'odonto', 'odontologia', 'psicologa', 'psicologo', 'terapia', 'fisioterapia',
    'medico', 'medica', 'pediatra', 'consulta', 'exame', 'unimed', 'amil', 'bradesco saude', 'sulamerica saude', 'hapvida', 'notredame', 'plano de saude', 'otica',
  ],
  farmacia: [
    'farmacia', 'farmacias', 'drogaria', 'drogarias', 'drogasil', 'droga raia', 'raia', 'drogaria sao paulo', 'pague menos', 'pacheco', 'panvel', 'ultrafarma', 'nissei', 'remedio', 'remedios',
    'medicamento', 'medicamentos',
  ],
  academia: [
    'smart fit', 'smartfit', 'bio ritmo', 'bluefit', 'academia', 'gympass', 'wellhub', 'totalpass', 'crossfit', 'pilates', 'yoga', 'natacao', 'personal trainer', 'futebol', 'jiu jitsu', 'muay thai',
    'suplemento', 'suplementos',
  ],
  beleza: [
    'barbearia', 'barbeiro', 'cabeleireiro', 'cabeleireira', 'salao', 'salao de beleza', 'corte de cabelo', 'manicure', 'unhas', 'estetica', 'depilacao', 'sobrancelha', 'boticario', 'o boticario',
    'sephora', 'natura', 'avon', 'perfumaria', 'cosmeticos', 'maquiagem', 'spa',
  ],
  pet: ['petz', 'cobasi', 'pet', 'pet shop', 'petshop', 'petlove', 'veterinario', 'veterinaria', 'racao', 'banho e tosa', 'cachorro', 'gato'],
  filhos: ['ri happy', 'pbkids', 'brinquedo', 'brinquedos', 'fralda', 'fraldas', 'baba', 'bebe', 'enxoval', 'mesada', 'filho', 'filha', 'filhos', 'transporte escolar', 'pensao alimenticia'],
  educacao: [
    'escola', 'colegio', 'faculdade', 'universidade', 'mensalidade escolar', 'material escolar', 'curso', 'alura', 'udemy', 'coursera', 'hotmart', 'duolingo',
    'cultura inglesa', 'wizard', 'fisk', 'ccaa', 'kumon', 'livraria', 'saraiva', 'papelaria', 'kalunga', 'estacio', 'anhanguera', 'puc', 'fgv', 'senac', 'creche',
  ],
  compras: [
    'shopee', 'mercado livre', 'mercadolivre', 'amazon', 'aliexpress', 'magazine luiza', 'magalu', 'americanas', 'casas bahia', 'ponto frio', 'fast shop', 'kabum', 'terabyte', 'dell', 'lenovo',
    'apple', 'samsung', 'eletronicos', 'eletrodomestico', 'havan', 'shopping', 'loja', 'daiso',
  ],
  roupas: [
    'renner', 'riachuelo', 'c a', 'cea', 'zara', 'shein', 'hering', 'marisa', 'pernambucanas', 'centauro', 'netshoes', 'decathlon', 'dafiti', 'arezzo', 'havaianas', 'nike', 'adidas',
    'roupa', 'roupas', 'calcado', 'calcados', 'sapato', 'sapatos', 'tenis', 'costureira',
  ],
  lazer: [
    'cinema', 'cinemark', 'kinoplex', 'uci cinemas', 'cinepolis', 'ingresso', 'ingressos', 'sympla', 'eventim', 'ticketmaster', 'teatro', 'show', 'museu',
    'parque', 'steam', 'playstation', 'xbox', 'nintendo', 'riot games', 'bar', 'boteco', 'pub', 'choperia', 'cervejaria', 'balada', 'clube', 'festa',
  ],
  viagem: [
    'hotel', 'hostel', 'pousada', 'airbnb', 'booking', 'decolar', 'hurb', '123milhas', 'latam', 'gol linhas', 'azul linhas', 'cvc', 'viagem', 'viagens', 'livelo viagens', 'passagem aerea', 'resort',
  ],
  assinaturas: [
    'netflix', 'spotify', 'amazon prime', 'prime video', 'amazonprimebr', 'disney', 'disney plus', 'hbo max', 'max com', 'globoplay', 'paramount', 'deezer', 'tidal',
    'youtube premium', 'youtube', 'google one', 'google storage', 'icloud', 'apple com bill', 'apple bill', 'microsoft 365', 'office 365', 'dropbox', 'adobe',
    'canva', 'crunchyroll', 'telecine', 'premiere', 'kindle unlimited', 'audible', 'assinatura', 'meli mais', 'game pass', 'ps plus', 'uol', 'folha de s paulo', 'estadao',
  ],
  presentes: ['presente', 'presentes', 'floricultura', 'flores', 'doacao', 'doacoes', 'dizimo', 'oferta igreja', 'igreja', 'vaquinha', 'unicef', 'medicos sem fronteiras'],
  seguros: [
    'seguro', 'seguros', 'seguro auto', 'seguro do carro', 'seguro de vida', 'seguro residencial', 'seguradora', 'porto seguro', 'azul seguros', 'tokio marine', 'youse', 'capitalizacao',
  ],
  impostos: [
    'imposto', 'impostos', 'imposto de renda', 'iptu', 'ipva', 'detran', 'licenciamento', 'darf', 'das mei', 'simples nacional', 'receita federal', 'iof', 'tarifa', 'tarifa bancaria', 'anuidade', 'multa',
    'cartorio', 'taxa', 'inss',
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
  aposentadoria: ['aposentadoria', 'inss', 'beneficio', 'pensao', 'bolsa familia', 'auxilio', 'bpc', 'seguro desemprego', 'vale alimentacao', 'vale refeicao', 'fgts'],
  vendas: ['venda', 'vendas', 'olx', 'enjoei', 'mercado livre', 'shopee'],
  reembolsos: ['reembolso', 'reembolsos', 'restituicao', 'imposto de renda', 'cashback', 'nota paulista', 'estorno', 'devolucao'],
  extras: ['premio', 'bonus', 'plr', 'presente'],
  investimentos: ['resgate', 'resgate rdb', 'resgate cdb', 'resgate tesouro', 'resgate de investimento', 'resgate fundo'],
};

/** Categoria sugerida: regras aprendidas > regras embutidas > genérica. */
export function suggestCategoryWith(
  description: string, type: TransactionType, rules: readonly CategoryRule[] = [],
): { categoryId: string; matched: boolean; /** Veio de uma escolha que a pessoa pediu para repetir. */ byRule?: boolean } {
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
  const byRule = best !== null;
  if (!best) {
    // O nome de uma categoria criada pela pessoa vale mais que os termos do app.
    for (const c of allCategories(type)) if (isCustomId(c.id)) consider(c.id, normalizeText(c.name), 100);
    for (const [id, terms] of Object.entries(type === 'despesa' ? EXPENSE_TERMS : INCOME_TERMS)) {
      for (const term of terms) consider(id, term);
    }
  }
  const found = best as { categoryId: string } | null;
  return found
    ? { categoryId: found.categoryId, matched: true, byRule }
    : { categoryId: type === 'despesa' ? 'outros' : 'outras_receitas', matched: false };
}

/** Categoria da parcela de uma dívida: o tipo da dívida diz mais que o nome dela, mas uma regra da pessoa vence. */
export function debtCategory(debt: Pick<Debt, 'name' | 'kind' | 'categoryId'>, rules: readonly CategoryRule[] = []): string {
  if (debt.categoryId && categoryById(debt.categoryId).kind === 'despesa') return debt.categoryId;
  const s = suggestCategoryWith(`Parcela ${debt.name}`, 'despesa', rules);
  if (s.byRule) return s.categoryId;
  if (debt.kind === 'financiamento') return 'financiamentos';
  if (debt.kind === 'outro' && s.matched && s.categoryId !== INVESTMENT_CATEGORY) return s.categoryId;
  return 'emprestimos';
}

/** Categoria em que um compromisso é lançado: a que a pessoa escolheu ou, sem ela, a sugerida pelo título. */
export function scheduledCategory(item: Pick<ScheduledItem, 'title' | 'type' | 'categoryId'>, rules: readonly CategoryRule[] = []): string {
  if (item.type === 'aplicacao') return INVESTMENT_CATEGORY;
  const kind = item.type === 'receber' ? 'receita' : 'despesa';
  if (item.categoryId && categoryById(item.categoryId).kind === kind) return item.categoryId;
  return suggestCategoryWith(item.title, kind, rules).categoryId;
}

export interface CategoryMove { categoryId: string; ids: ID[]; examples: string[] }
/**
 * O que já estava registrado e hoje teria uma categoria mais precisa. É só uma proposta: nada muda sem a pessoa
 * confirmar, e o que está em uma categoria nova ou criada por ela fica como está.
 */
export function categoryMoves(data: Pick<FinanceData, 'transactions' | 'rules' | 'debts'>): CategoryMove[] {
  const out = new Map<string, CategoryMove>();
  for (const t of data.transactions) {
    if (t.type === 'transferencia' || t.categoryId === INVESTMENT_CATEGORY || NEWER_CATEGORIES.has(t.categoryId) || isCustomId(t.categoryId)) continue;
    const debt = t.externalId?.startsWith('divida:') ? data.debts.find((d) => d.id === t.externalId!.split(':')[1]) : undefined;
    const to = debt ? debtCategory(debt, data.rules) : suggestCategoryWith(t.merchant || t.description, t.type, data.rules).categoryId;
    if (to === t.categoryId || !(NEWER_CATEGORIES.has(to) || isCustomId(to))) continue;
    const move = out.get(to) ?? { categoryId: to, ids: [], examples: [] };
    move.ids.push(t.id);
    const name = t.merchant || t.description;
    if (move.examples.length < 3 && !move.examples.includes(name)) move.examples.push(name);
    out.set(to, move);
  }
  return [...out.values()].sort((a, b) => b.ids.length - a.ids.length);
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
