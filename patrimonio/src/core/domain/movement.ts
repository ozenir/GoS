import type { Transaction } from '../types';
import { categoryOf, isCustomId } from './categories';
import { normalizeMerchant, normalizeText } from './text';

/** Tipos mais finos que a categoria: servem só para escolher o ícone, nunca para somar ou orçar. */
const HOME_BILLS = {
  energia: ['enel', 'eletropaulo', 'light', 'cemig', 'copel', 'cpfl', 'celesc', 'coelba', 'neoenergia', 'equatorial', 'energisa', 'edp', 'energia eletrica', 'energia', 'conta de luz', 'luz'],
  agua: ['sabesp', 'cedae', 'copasa', 'sanepar', 'embasa', 'caesb', 'conta de agua', 'agua e esgoto', 'agua'],
  internet: ['internet', 'vivo fibra', 'vivo', 'claro net', 'claro', 'tim', 'net servicos', 'telefonica', 'telefone', 'celular'],
} as const;
const GADGETS = ['dell', 'fast shop', 'kabum', 'apple', 'samsung', 'terabyte', 'lenovo', 'eletronicos'] as const;
const PRODUCE = ['feira', 'hortifruti', 'sacolao', 'quitanda', 'acougue'] as const;
const TERMS = {
  alimentacao: {
    mercado: ['supermercado', 'supermercados', 'mercado', 'mercadinho', 'hipermercado', 'atacadao', 'atacadista', 'assai', 'carrefour', 'pao de acucar', 'makro', 'sams club', 'savegnago', 'zaffari', 'angeloni', 'condor', 'guanabara', 'prezunic', 'emporio', 'oxxo'],
    feira: PRODUCE,
    padaria: ['padaria', 'panificadora', 'confeitaria', 'cafeteria', 'cafe', 'starbucks', 'sorveteria', 'cacau show', 'doceria'],
    delivery: ['ifood', 'ifd', 'uber eats', 'rappi', 'ze delivery', 'aiqfome', 'delivery'],
  },
  mercado: { feira: PRODUCE },
  contas: HOME_BILLS,
  compras: { eletronicos: GADGETS },
  transporte: {
    corrida: ['uber', '99app', '99 app', '99pop', '99 pop', '99', 'cabify', 'taxi', 'indrive', 'blablacar'],
    combustivel: ['posto', 'ipiranga', 'shell', 'petrobras', 'auto posto', 'combustivel', 'gasolina', 'etanol'],
    pedagio: ['sem parar', 'conectcar', 'veloe', 'move mais', 'pedagio', 'ccr', 'estacionamento', 'estapar', 'zona azul'],
    coletivo: ['metro', 'metrorio', 'cptm', 'bilhete unico', 'sptrans', 'riocard', 'onibus', 'buser'],
    oficina: ['oficina', 'auto pecas', 'pneus', 'lava rapido', 'mecanica', 'funilaria'],
  },
  moradia: {
    ...HOME_BILLS,
    casa: ['leroy merlin', 'telhanorte', 'tok stok', 'mobly', 'casas bahia', 'magazine luiza', 'magalu', 'material de construcao', 'diarista', 'faxina'],
  },
  saude: {
    farmacia: ['farmacia', 'drogaria', 'drogasil', 'droga raia', 'raia', 'pague menos', 'pacheco', 'panvel', 'ultrafarma'],
    academia: ['smart fit', 'smartfit', 'bio ritmo', 'bluefit', 'academia', 'gympass', 'wellhub', 'totalpass', 'crossfit', 'pilates'],
  },
  lazer: {
    viagem: ['hotel', 'pousada', 'airbnb', 'booking', 'decolar', 'hurb', '123milhas', 'latam', 'gol linhas', 'azul linhas', 'cvc', 'viagem', 'livelo viagens', 'passagem aerea'],
    bar: ['bar', 'boteco', 'pub', 'choperia', 'cervejaria', 'balada'],
    jogos: ['steam', 'playstation', 'xbox', 'nintendo', 'riot games', 'game pass', 'ps plus'],
  },
  assinaturas: {
    musica: ['spotify', 'deezer', 'tidal', 'apple music', 'youtube music', 'amazon music'],
    nuvem: ['icloud', 'google one', 'google storage', 'dropbox', 'onedrive', 'microsoft 365', 'office 365', 'adobe', 'canva'],
    jogos: ['game pass', 'ps plus', 'xbox', 'playstation', 'nintendo'],
  },
  outros: {
    compras: ['renner', 'riachuelo', 'c a', 'cea', 'zara', 'shein', 'shopee', 'mercado livre', 'amazon', 'magazine luiza', 'magalu', 'decathlon', 'centauro', 'netshoes', 'americanas', 'shopping', 'loja', 'roupa', 'roupas'],
    eletronicos: GADGETS,
    pet: ['petz', 'cobasi', 'pet', 'pet shop', 'petshop', 'petlove', 'veterinario', 'veterinaria'],
  },
} as const satisfies Record<string, Record<string, readonly string[]>>;

type Terms = typeof TERMS;
type FineKind = { [K in keyof Terms]: keyof Terms[K] }[keyof Terms];
/** Ids de categoria com ícone próprio, usados quando o estabelecimento não diz mais nada. */
type BaseKind =
  | 'moradia' | 'alimentacao' | 'transporte' | 'saude' | 'educacao' | 'lazer' | 'assinaturas' | 'investimentos' | 'outros'
  | 'mercado' | 'contas' | 'farmacia' | 'academia' | 'beleza' | 'pet' | 'filhos' | 'compras' | 'roupas' | 'viagem' | 'presentes'
  | 'financiamentos' | 'emprestimos' | 'seguros' | 'impostos' | 'aposentadoria' | 'vendas' | 'reembolsos'
  | 'salario' | 'rendimentos' | 'servicos' | 'alugueis' | 'extras' | 'outras_receitas' | 'transferencia';
export type MovementKind = BaseKind | FineKind;

/** Tipo da movimentação para fins de ícone. A categoria escolhida pela pessoa sempre manda; o texto só a detalha. */
export function movementKind(t: Pick<Transaction, 'type' | 'categoryId' | 'merchant' | 'description'>): MovementKind {
  if (t.type === 'transferencia') return 'transferencia';
  // Uma categoria criada pela pessoa tem o próprio desenho; quem a mostra confere antes.
  const known = categoryOf(t).id;
  const base = (isCustomId(known) ? 'outros' : known) as BaseKind;
  const fine = (TERMS as Record<string, Record<string, readonly string[]>>)[base];
  if (!fine || t.type !== 'despesa') return base;
  const said = t.merchant || t.description;
  const text = ` ${normalizeText(said)} ${normalizeMerchant(said)} `;
  let best: { kind: MovementKind; size: number } | null = null;
  for (const [kind, terms] of Object.entries(fine)) {
    for (const term of terms) {
      if (text.includes(` ${term} `) && (!best || term.length > best.size)) best = { kind: kind as MovementKind, size: term.length };
    }
  }
  return best?.kind ?? base;
}
