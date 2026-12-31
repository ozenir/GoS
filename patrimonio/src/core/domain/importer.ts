import type { Cents, DateISO, FinanceData, ID, ImportPreview, Transaction, TransactionType } from '../types';
import { cardInvoices, invoiceKey, invoicePaymentId } from './cards';
import { suggestCategoryWith, merchantKey } from './categorize';
import { institutionById, TRANSFER_CATEGORY_ID } from './categories';
import { addMonths, diffDays, isDateISO, makeDate } from './dates';
import { parseMoney } from './money';
import { containsWords, normalizeText } from './text';
import { fail, references, transaction as validateTransaction } from './validate';

type Draft = Omit<Transaction, 'id'>;
/** Lançamento bruto: valor com sinal do ponto de vista de quem é dono (negativo = saiu dinheiro). */
interface RawRow { date: DateISO; amount: Cents; description: string; externalId?: string; where: string; installment?: { number: number; total: number } }

const MAX_ROWS = 20_000;

// ───────────── Leitura dos formatos ─────────────

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const unescapeXml = (s: string) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) => {
  if (e[0] === '#') {
    const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  }
  return ENTITIES[e.toLowerCase()] ?? all;
});

/** Funciona em SGML (1.x, sem fechamento) e XML (2.x): o valor vai até a próxima tag ou quebra de linha. */
function ofxTag(block: string, tag: string): string | undefined {
  const m = new RegExp(`<${tag}>[ \\t\\r\\n]*([^<\\r\\n]*)`, 'i').exec(block);
  const v = m ? unescapeXml(m[1]).replace(/\s+/g, ' ').trim() : '';
  return v || undefined;
}

/** Valor OFX: ponto OU vírgula decimal, nunca separador de milhar sozinho. */
function ofxAmount(raw: string | undefined): Cents | null {
  if (!raw) return null;
  const s = raw.replace(/\s/g, '');
  const m = /^([+-]?)(\d+)[.](\d{3,})$/.exec(s);
  return parseMoney(m ? `${m[1]}${m[2]},${m[3]}` : s);
}

function parseDateText(raw: string | undefined): DateISO | null {
  const s = (raw ?? '').trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(s);
  let out: DateISO | null = null;
  if (m) out = makeDate(+m[1], +m[2], +m[3]);
  else if ((m = /^(\d{4})(\d{2})(\d{2})(?:\d{0,6}.*)?$/.exec(s))) out = makeDate(+m[1], +m[2], +m[3]);
  else if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:[T\s].*)?$/.exec(s))) out = makeDate(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  return isDateISO(out) ? out : null;
}

interface Parsed { rows: RawRow[]; errors: string[]; isCard: boolean; bankHint: string; accountHint: string }

function parseOfx(text: string): Parsed {
  const errors: string[] = [];
  const rows: RawRow[] = [];
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  blocks.slice(0, MAX_ROWS).forEach((chunk, i) => {
    const block = chunk.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0];
    const where = `Lançamento ${i + 1}`;
    const date = parseDateText(ofxTag(block, 'DTPOSTED') ?? ofxTag(block, 'DTUSER'));
    const amount = ofxAmount(ofxTag(block, 'TRNAMT'));
    if (!date) { errors.push(`${where}: data ausente ou inválida.`); return; }
    if (amount === null) { errors.push(`${where}: valor ausente ou inválido.`); return; }
    if (amount === 0) return;
    const name = ofxTag(block, 'NAME');
    const memo = ofxTag(block, 'MEMO');
    const type = (ofxTag(block, 'TRNTYPE') ?? '').toUpperCase();
    // Alguns bancos gravam débitos com valor positivo.
    const signed = type === 'DEBIT' && amount > 0 ? -amount : amount;
    rows.push({ date, amount: signed, description: memo && name && !memo.includes(name) ? `${name} ${memo}` : memo ?? name ?? 'Sem descrição', externalId: ofxTag(block, 'FITID'), where });
  });
  if (!blocks.length) errors.push('Nenhum lançamento encontrado no arquivo OFX.');
  return {
    rows, errors, isCard: /<CREDITCARDMSGSRSV1>|<CCSTMTRS>|<CCACCTFROM>/i.test(text),
    bankHint: `${ofxTag(text, 'ORG') ?? ''} ${ofxTag(text, 'FID') ?? ''} cod${(ofxTag(text, 'BANKID') ?? '').replace(/^0+/, '')}`, accountHint: ofxTag(text, 'ACCTID') ?? '',
  };
}

/** CSV com aspas, aspas duplicadas e quebras de linha dentro do campo. */
export function parseCsvRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && field.trim() === '') { quoted = true; field = ''; }
    else if (c === delimiter) { row.push(field.trim()); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim()); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field.trim()); rows.push(row); }
  return rows;
}

function detectDelimiter(text: string): string {
  const sample = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 20).map((l) => l.replace(/"[^"]*"/g, ''));
  const score = (d: string) => sample.filter((l) => l.split(d).length >= 3).length;
  // Vírgula só ganha se for estritamente melhor: em arquivo com ';' ela é o separador decimal.
  return [';', '\t', '|', ','].reduce((best, d) => (score(d) > score(best) ? d : best), ';');
}

const COLUMNS = {
  date: ['data', 'date', 'dt', 'data lancamento', 'data do lancamento', 'data movimento', 'data da compra', 'data mov', 'data transacao', 'data da transacao'],
  amount: ['valor', 'amount', 'value', 'montante', 'quantia', 'valor r', 'valor rs', 'valor em r', 'valor brl', 'valor em reais', 'valor da transacao'],
  credit: ['credito', 'creditos', 'entrada', 'entradas', 'credito r', 'entrada r', 'valor credito', 'credit'],
  debit: ['debito', 'debitos', 'saida', 'saidas', 'debito r', 'saida r', 'valor debito', 'debit'],
  description: ['descricao', 'description', 'historico', 'lancamento', 'title', 'titulo', 'estabelecimento', 'memo', 'detalhes', 'descricao lancamento', 'descricao do lancamento', 'transacao', 'nome', 'name'],
  id: ['identificador', 'id', 'documento', 'fitid', 'id transacao', 'id da transacao', 'codigo da transacao', 'docto'],
  kind: ['tipo', 'dc', 'd c', 'c d', 'natureza', 'tipo lancamento', 'tipo de lancamento', 'inf'],
  installment: ['parcela', 'parcelas', 'installment'],
} as const;
type Column = keyof typeof COLUMNS;

function parseCsv(input: string, filename: string): Parsed {
  const out: Parsed = { rows: [], errors: [], isCard: false, bankHint: filename, accountHint: '' };
  const delimiter = detectDelimiter(input);
  const table = parseCsvRows(input, delimiter);

  let header = -1;
  let cols: Partial<Record<Column, number>> = {};
  for (let i = 0; i < Math.min(table.length, 25); i++) {
    const names = table[i].map((c) => normalizeText(c));
    const found: Partial<Record<Column, number>> = {};
    for (const key of Object.keys(COLUMNS) as Column[]) {
      const at = names.findIndex((n) => (COLUMNS[key] as readonly string[]).includes(n));
      if (at >= 0) found[key] = at;
    }
    if (found.date !== undefined && (found.amount !== undefined || found.credit !== undefined || found.debit !== undefined)) { header = i; cols = found; break; }
  }
  if (header < 0) {
    // Sem cabeçalho: deduz pelas primeiras linhas legíveis.
    const sample = table.find((r) => r.length >= 3 && r.some((c) => parseDateText(c)) && r.some((c) => /[.,]\d{2}\D*$/.test(c) && parseMoney(c) !== null));
    if (!sample) { out.errors.push('Não encontramos as colunas de data e valor neste arquivo.'); return out; }
    cols.date = sample.findIndex((c) => parseDateText(c) !== null);
    cols.amount = sample.findIndex((c, i) => i !== cols.date && /[.,]\d{2}\D*$/.test(c) && parseMoney(c) !== null);
    const texts = sample.map((c, i) => ({ i, size: i === cols.date || i === cols.amount ? -1 : c.replace(/[^a-zà-ú]/gi, '').length }));
    cols.description = texts.reduce((a, b) => (b.size > a.size ? b : a)).i;
  }
  const names = header >= 0 ? table[header].map(normalizeText) : [];
  // Cartão Nubank: date,title,amount (ou date,category,title,amount). Compras vêm positivas.
  const nubankCard = names.includes('date') && names.includes('title') && names.includes('amount');
  const nubankAccount = names.includes('identificador') && names.includes('valor') && names.includes('data');
  if (nubankCard || nubankAccount) out.bankHint += ' nubank';
  out.isCard = nubankCard || /\b(fatura|cartao|credit card)\b/.test(normalizeText(filename));

  const positives: number[] = [];
  table.slice(header + 1, header + 1 + MAX_ROWS).forEach((r, i) => {
    if (r.every((c) => !c)) return;
    const where = `Linha ${header + i + 2}`;
    const cell = (c: Column) => (cols[c] === undefined ? undefined : r[cols[c]!]);
    const description = (cell('description') ?? '').replace(/\s+/g, ' ').trim();
    if (/^(saldo|total)\b/.test(normalizeText(description))) return;
    const date = parseDateText(cell('date'));
    if (!date) { out.errors.push(`${where}: data ausente ou inválida.`); return; }

    let amount: Cents | null = null;
    const raw = cell('amount');
    if (raw) {
      const suffix = /\s*([CD])$/i.exec(raw);
      amount = parseMoney(suffix ? raw.slice(0, suffix.index) : raw);
      const kind = normalizeText(suffix?.[1] ?? cell('kind') ?? '');
      if (amount !== null && amount > 0 && /^(d|debito|saida|despesa)$/.test(kind)) amount = -amount;
    } else {
      const credit = cell('credit') ? parseMoney(cell('credit')!) : 0;
      const debit = cell('debit') ? parseMoney(cell('debit')!) : 0;
      if (credit !== null && debit !== null && (credit || debit)) amount = credit ? Math.abs(credit) : -Math.abs(debit);
    }
    if (amount === null) { out.errors.push(`${where}: valor ausente ou inválido.`); return; }
    if (amount === 0) return;
    if (amount > 0) positives.push(out.rows.length);
    const parcel = /(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})/.exec(cell('installment') ?? '');
    out.rows.push({
      date, amount, description: description || 'Sem descrição', where, externalId: cell('id') || undefined,
      ...(parcel ? { installment: { number: +parcel[1], total: +parcel[2] } } : {}),
    });
  });
  // Em fatura, a maioria positiva significa que compra é positiva: inverte para a convenção interna.
  if (nubankCard || (out.isCard && positives.length * 2 > out.rows.length)) for (const r of out.rows) r.amount = -r.amount;
  if (!out.rows.length && !out.errors.length) out.errors.push('Nenhum lançamento encontrado no arquivo.');
  return out;
}

// ───────────── Interpretação ─────────────

const BANKS: [string, string[]][] = [
  ['nubank', ['nubank', 'nu pagamentos', 'nu', 'cod260']], ['bb', ['banco do brasil', 'bb', 'cod1']], ['caixa', ['caixa', 'cef', 'cod104']],
  ['itau', ['itau', 'cod341']], ['bradesco', ['bradesco', 'cod237']], ['santander', ['santander', 'cod33']], ['inter', ['inter', 'cod77']], ['c6', ['c6', 'cod336']],
  ['mercadopago', ['mercado pago', 'mercadopago', 'cod323']], ['picpay', ['picpay', 'cod380']], ['btg', ['btg', 'btg pactual', 'cod208']], ['xp', ['xp investimentos', 'banco xp', 'cod102', 'cod348']],
  ['sicredi', ['sicredi', 'cod748']], ['sicoob', ['sicoob', 'cod756']], ['sofisa', ['sofisa', 'cod637']],
];
const guessBank = (hint: string) => {
  const h = normalizeText(hint);
  return BANKS.find(([, terms]) => terms.some((t) => containsWords(h, t)))?.[0];
};

const INVOICE_PAYMENT = /\b(pagamento|pagto|pgto|pag|debito aut\w*|deb aut\w*)\b.*\b(fatura|cartao)\b|\bfatura (cartao|do cartao|de cartao|paga)\b/;
const CARD_CREDIT_PAYMENT = /\b(pagamento|pagto|pgto)\b.*\b(recebido|efetuado|debito|fatura|obrigado)\b|^pagamento$|^pagto$/;
const OWN_TRANSFER = /\bmesma titularidade\b|\bentre contas\b|\bcontas? propria\b|\bmesmo titular\b|\bminha conta\b/;
const TRANSFER_LIKE = /\b(transf\w*|pix|ted|doc|tef)\b/;
const PARCEL = /(?:\bparc(?:ela)?\.?\s*|\s|\()(\d{1,2})\s*(?:\/|\bde\b)\s*(\d{1,2})\)?\s*$/i;

type ByAmount = Map<Cents, Transaction[]>;
/** Evita varrer todo o histórico a cada linha do arquivo. */
function indexByAmount(transactions: readonly Transaction[]): ByAmount {
  const map: ByAmount = new Map();
  for (const t of transactions) {
    const list = map.get(t.amount);
    if (list) list.push(t); else map.set(t.amount, [t]);
  }
  return map;
}

const sideOf = (t: Pick<Transaction, 'type' | 'accountId' | 'toAccountId'>, accountId: ID): 'in' | 'out' | null => {
  if (t.type === 'transferencia') return t.accountId === accountId ? 'out' : t.toAccountId === accountId ? 'in' : null;
  return t.accountId === accountId ? (t.type === 'receita' ? 'in' : 'out') : null;
};

function toDraft(row: RawRow, ctx: { accountId?: ID; cardId?: ID; isCard: boolean; byAmount: ByAmount }, data: FinanceData): Draft {
  const text = normalizeText(row.description);
  const amount = Math.abs(row.amount);
  const out = row.amount < 0;
  const base = {
    amount, date: row.date, description: row.description, recurrence: 'nenhuma' as const, source: 'arquivo' as const,
    ...(row.externalId ? { externalId: row.externalId } : {}),
  };

  if (ctx.isCard) {
    if (!out && CARD_CREDIT_PAYMENT.test(text)) {
      return { ...base, type: 'transferencia', categoryId: TRANSFER_CATEGORY_ID, method: 'outro', cardId: ctx.cardId };
    }
    const m = row.installment ? null : PARCEL.exec(row.description);
    const inst = row.installment ?? (m ? { number: +m[1], total: +m[2] } : undefined);
    const valid = inst && inst.total >= 2 && inst.total <= 48 && inst.number >= 1 && inst.number <= inst.total;
    const description = valid && m ? row.description.slice(0, m.index).replace(/[\s\-–(]+$/, '') || row.description : row.description;
    // Estorno é classificado como a despesa que ele devolve.
    const categoryId = suggestCategoryWith(description, 'despesa', data.rules).categoryId;
    return {
      ...base, description, type: out ? 'despesa' : 'receita', categoryId, method: 'credito', cardId: ctx.cardId, autoCategorized: true,
      ...(valid && out ? { installment: { groupId: `parc:${ctx.cardId ?? ''}:${merchantKey({ description })}:${inst.total}:${amount}`, number: inst.number, total: inst.total } } : {}),
    };
  }

  const accountId = ctx.accountId;
  const transfer = (extra: Partial<Draft>): Draft => ({
    ...base, type: 'transferencia', categoryId: TRANSFER_CATEGORY_ID, method: /\bpix\b/.test(text) ? 'pix' : 'ted',
    ...(out ? { accountId } : { toAccountId: accountId }), ...extra,
  });

  if (out && INVOICE_PAYMENT.test(text)) return transfer({ method: 'boleto', ...matchInvoice(data, text, amount, row.date) });

  // Transferência própria: o texto diz, cita o titular, ou a outra ponta já está em outra conta.
  const owner = normalizeText(data.profile.name);
  const byName = owner.includes(' ') && containsWords(text, owner);
  if (accountId && TRANSFER_LIKE.test(text)) {
    const other = ctx.byAmount.get(amount)?.find((t) => t.accountId && t.accountId !== accountId && t.type === (out ? 'receita' : 'despesa')
      && !t.cardId && Math.abs(diffDays(t.date, row.date)) <= 2 && TRANSFER_LIKE.test(normalizeText(t.description)));
    if (other) return transfer(out ? { toAccountId: other.accountId } : { accountId: other.accountId });
  }
  if (OWN_TRANSFER.test(text) || byName) return transfer({});

  const type: TransactionType = out ? 'despesa' : 'receita';
  const { categoryId } = suggestCategoryWith(row.description, type, data.rules);
  const method = /\bpix\b/.test(text) ? 'pix' : /\b(ted|doc)\b/.test(text) ? 'ted' : /\bboleto\b/.test(text) ? 'boleto' : /\b(debito|compra|cartao)\b/.test(text) ? 'debito' : 'outro';
  return { ...base, type, categoryId, method, accountId, autoCategorized: true };
}

/** Cartão e fatura correspondentes a um pagamento no extrato: pelo valor da fatura ou pelo nome. */
function matchInvoice(data: FinanceData, text: string, amount: Cents, date: DateISO): { cardId?: ID } {
  for (const card of data.cards) {
    if (cardInvoices(data, card.id, date).some((i) => i.total === amount && Math.abs(diffDays(i.dueDate, date)) <= 15)) return { cardId: card.id };
  }
  const named = data.cards.filter((c) => containsWords(text, normalizeText(c.name)) || containsWords(text, normalizeText(institutionById(c.institutionId).name)));
  return named.length === 1 ? { cardId: named[0].id } : data.cards.length === 1 ? { cardId: data.cards[0].id } : {};
}

const signature = (t: Draft | Transaction) => `${t.type}|${t.date}|${t.amount}|${t.accountId ?? ''}|${t.toAccountId ?? ''}|${t.cardId ?? ''}|${normalizeText(t.description)}`;
const idKey = (t: Draft | Transaction) => `${t.cardId ?? t.accountId ?? t.toAccountId ?? ''}|${t.externalId}`;

/** Marca linhas que já existem. Duas compras idênticas no mesmo dia só são duplicadas se já houver duas gravadas. */
function markDuplicates(drafts: readonly Draft[], existing: readonly Transaction[]): boolean[] {
  const ids = new Map<string, Transaction[]>();
  const bySignature = new Map<string, number>();
  for (const t of existing) {
    if (t.externalId) {
      // Transferência entre contas aparece nos dois extratos.
      for (const owner of [t.cardId, t.accountId, t.toAccountId]) {
        if (!owner) continue;
        const k = `${owner}|${t.externalId}`;
        ids.set(k, [...(ids.get(k) ?? []), t]);
      }
    }
    bySignature.set(signature(t), (bySignature.get(signature(t)) ?? 0) + 1);
  }
  const byAmount = indexByAmount(existing);
  const used = new Set<ID>();
  const seen = new Set<string>();
  // Identificadores primeiro, para que um lançamento já reconhecido não sirva de par para outra linha parecida.
  const byId = drafts.map((d) => {
    if (!d.externalId) return false;
    const k = `${idKey(d)}|${d.date}|${d.amount}`;
    if (seen.has(k)) return true;
    seen.add(k);
    // Há bancos que reciclam o FITID; por isso o valor também precisa bater.
    const match = ids.get(idKey(d))?.find((t) => t.amount === d.amount);
    if (match) used.add(match.id);
    return match !== undefined;
  });
  return drafts.map((d, i) => {
    if (byId[i]) return true;
    const same = byAmount.get(d.amount) ?? [];
    // Um centavo de folga: o resto da divisão muda de parcela para parcela.
    if (d.installment && [...same, ...(byAmount.get(d.amount - 1) ?? []), ...(byAmount.get(d.amount + 1) ?? [])].some((t) => t.cardId === d.cardId
      && t.installment?.number === d.installment!.number && t.installment.total === d.installment!.total && merchantKey(t) === merchantKey(d))) return true;
    const s = signature(d);
    const left = bySignature.get(s) ?? 0;
    const twin = left > 0 && same.find((t) => !used.has(t.id) && signature(t) === s && !(d.externalId && t.externalId && t.externalId !== d.externalId));
    if (twin) { used.add(twin.id); bySignature.set(s, left - 1); return true; }

    const loose = same.find((t) => {
      if (used.has(t.id)) return false;
      if (d.type === 'transferencia') {
        if (t.type !== 'transferencia') return false;
        const near = Math.abs(diffDays(t.date, d.date)) <= 3;
        if (d.cardId && !d.accountId) return near && t.cardId === d.cardId;
        if (d.accountId && t.accountId === d.accountId) return near && t.source !== 'arquivo';
        return near && !!d.toAccountId && t.toAccountId === d.toAccountId && (!!t.accountId || t.source !== 'arquivo');
      }
      const account = d.accountId;
      // Outra ponta de uma transferência já registrada, ou lançamento digitado à mão no mesmo dia.
      if (account && t.type === 'transferencia') return Math.abs(diffDays(t.date, d.date)) <= 2 && sideOf(t, account) === sideOf(d, account) && !!t.accountId && !!(t.toAccountId ?? t.cardId);
      return t.source === 'manual' && t.type === d.type && t.date === d.date && t.accountId === d.accountId && t.cardId === d.cardId && !t.installment;
    });
    if (loose) { used.add(loose.id); return true; }
    return false;
  });
}

export function parseStatement(text: string, filename: string, data: FinanceData): ImportPreview {
  const content = text.replace(/^\ufeff/, '');
  const isOfx = /<OFX>/i.test(content) || /^\s*OFXHEADER/i.test(content) || /<STMTTRN>/i.test(content);
  const format = isOfx ? 'ofx' : 'csv';
  let parsed: Parsed;
  try {
    parsed = content.trim() ? (isOfx ? parseOfx(content) : parseCsv(content, filename)) : { rows: [], errors: ['O arquivo está vazio.'], isCard: false, bankHint: '', accountHint: '' };
  } catch {
    return { format, rows: [], errors: ['Não foi possível ler o arquivo.'] };
  }
  const bank = guessBank(parsed.bankHint) ?? guessBank(filename);
  const accounts = data.accounts.filter((a) => !a.archived && a.kind !== 'dinheiro');
  const cardMatches = data.cards.filter((c) => c.institutionId === bank);
  const digits = parsed.accountHint.slice(-4);
  const card = parsed.isCard
    ? data.cards.find((c) => digits.length === 4 && c.last4 === digits) ?? (cardMatches.length === 1 ? cardMatches[0] : data.cards.length === 1 ? data.cards[0] : undefined) : undefined;
  const account = parsed.isCard ? undefined
    : accounts.find((a) => a.institutionId === bank && a.kind !== 'poupanca') ?? accounts.find((a) => a.institutionId === bank) ?? (accounts.length === 1 ? accounts[0] : undefined);

  const byAmount = indexByAmount(data.transactions);
  const drafts = parsed.rows.map((r) => toDraft(r, { accountId: account?.id, cardId: card?.id, isCard: parsed.isCard, byAmount }, data));
  const dup = markDuplicates(drafts, data.transactions);
  return {
    format, ...(account ? { accountId: account.id, detectedAccountId: account.id } : {}), ...(card ? { cardId: card.id } : {}),
    rows: drafts.map((transaction, i) => ({ transaction, duplicate: dup[i] })), errors: parsed.errors,
  };
}

// ───────────── Gravação ─────────────

/** Aplica conta/cartão escolhidos na prévia às linhas que ainda não têm destino certo. */
function retarget(d: Draft, preview: ImportPreview): Draft {
  if (d.method === 'credito' || (d.type === 'transferencia' && !d.accountId && !d.toAccountId)) {
    const cardId = preview.cardId ?? d.cardId;
    return { ...d, cardId, ...(d.installment ? { installment: { ...d.installment, groupId: d.installment.groupId.replace(/^parc:[^:]*:/, `parc:${cardId ?? ''}:`) } } : {}) };
  }
  if (!preview.accountId) return d;
  if (d.type !== 'transferencia') return { ...d, accountId: preview.accountId };
  // Só a ponta que veio do arquivo muda; a outra foi identificada em outra conta.
  const original = preview.detectedAccountId;
  if (original === undefined) return d.accountId || !d.toAccountId ? { ...d, accountId: preview.accountId } : { ...d, toAccountId: preview.accountId };
  const moved = {
    ...d, ...(d.accountId === original ? { accountId: preview.accountId } : {}), ...(d.toAccountId === original ? { toAccountId: preview.accountId } : {}),
  };
  // Escolher justamente a conta que seria a outra ponta desfaz a suposição de transferência entre as duas.
  if (moved.accountId === moved.toAccountId) delete moved[d.accountId === original ? 'toAccountId' : 'accountId'];
  return moved;
}

/** Grava as linhas não duplicadas. Devolve só o que mudou, para o store aplicar de uma vez. */
export function applyImport(data: FinanceData, preview: ImportPreview, newId: () => ID): { transactions: Transaction[]; paidInvoices: string[]; count: number } {
  const drafts = preview.rows.filter((r) => !r.duplicate).map((r) => {
    const d = retarget(r.transaction, preview);
    if (d.type !== 'transferencia' && !d.accountId && !d.cardId) {
      return fail(d.method === 'credito' ? 'Cadastre ou escolha o cartão desta fatura antes de importar.' : 'Escolha a conta deste extrato antes de importar.');
    }
    if (d.type === 'transferencia' && !d.accountId && !d.toAccountId && !d.cardId) return fail('Escolha a conta ou o cartão deste arquivo antes de importar.');
    return d;
  });
  const dup = markDuplicates(drafts, data.transactions);
  let transactions = [...data.transactions];
  const paidInvoices = [...data.paidInvoices];
  const parcels = new Set(transactions.flatMap((t) => (t.installment ? [`${t.installment.groupId}|${t.installment.number}`] : [])));
  let count = 0;
  drafts.forEach((d, i) => {
    if (dup[i]) return;
    if (d.type === 'transferencia' && d.accountId && d.toAccountId) {
      // A outra ponta foi importada antes como receita/despesa: as duas viram uma transferência só.
      const at = transactions.findIndex((t) => t.type !== 'transferencia' && !t.cardId && t.amount === d.amount && Math.abs(diffDays(t.date, d.date)) <= 2
        && ((t.type === 'receita' && t.accountId === d.toAccountId) || (t.type === 'despesa' && t.accountId === d.accountId)) && TRANSFER_LIKE.test(normalizeText(t.description)));
      if (at >= 0) transactions = transactions.filter((_, k) => k !== at);
    }
    let tx = references(validateTransaction({ ...d, id: newId() }), data);
    if (tx.type === 'transferencia' && tx.cardId && tx.accountId) {
      const inv = cardInvoices({ ...data, transactions, paidInvoices }, tx.cardId, tx.date)
        .find((x) => x.total === tx.amount && x.status !== 'paga' && Math.abs(diffDays(x.dueDate, tx.date)) <= 15);
      if (inv) {
        paidInvoices.push(invoiceKey(inv.cardId, inv.month));
        tx = { ...tx, externalId: invoicePaymentId(inv.cardId, inv.month) };
      }
    }
    transactions.push(tx);
    if (tx.installment) parcels.add(`${tx.installment.groupId}|${tx.installment.number}`);
    count += 1;
    // Fatura mostra só a parcela do mês; as seguintes já são compromisso assumido.
    if (tx.installment) {
      for (let n = tx.installment.number + 1; n <= tx.installment.total; n++) {
        const next = { ...tx, id: newId(), date: addMonths(tx.date, n - tx.installment.number), installment: { ...tx.installment, number: n } };
        delete next.externalId;
        const k = `${next.installment.groupId}|${n}`;
        if (!parcels.has(k)) { parcels.add(k); transactions.push(next); }
      }
    }
  });
  return { transactions, paidInvoices, count };
}
