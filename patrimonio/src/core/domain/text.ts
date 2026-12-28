/** Minúsculas, sem acentos, só letras/dígitos separados por um espaço. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const NOISE = new Set([
  'compra', 'cartao', 'debito', 'credito', 'pix', 'enviado', 'enviada', 'recebido', 'recebida', 'transferencia',
  'pagamento', 'pagto', 'pgto', 'pag', 'boleto', 'ted', 'doc', 'no', 'na', 'de', 'do', 'da', 'em', 'para', 'pelo',
  'parcela', 'parc', 'br', 'bra', 'brasil', 'ltda', 'sa', 'me', 'eireli', 'com', 'www', 'mp', 'mercadopago',
  'pagseguro', 'ec', 'sp', 'rj', 'mg', 'sao', 'paulo', 'loja', 'aprovada', 'efetuada', 'realizada',
]);

const memo = new Map<string, string>();

/** Reduz "COMPRA CARTAO - PAG*PadariaReal 0123 SP" ao núcleo estável do nome ("padariareal"). */
export function normalizeMerchant(text: string): string {
  // As mesmas descrições são normalizadas milhares de vezes por tela.
  const known = memo.get(text);
  if (known !== undefined) return known;
  const all = normalizeText(text).split(' ').filter(Boolean);
  const core = all.filter((w) => !NOISE.has(w) && !/\d/.test(w) && w.length > 1);
  const key = (core.length ? core : all.filter((w) => !/^\d+$/.test(w))).slice(0, 4).join(' ');
  if (memo.size > 20_000) memo.clear();
  memo.set(text, key);
  return key;
}

/** `needle` aparece em `haystack` como palavras inteiras (ambos normalizados). */
export const containsWords = (haystack: string, needle: string): boolean =>
  needle.length > 0 && ` ${haystack} `.includes(` ${needle} `);
