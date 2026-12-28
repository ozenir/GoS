import type { Cents } from '../types';

export const MAX_CENTS = 1e14; // R$ 1 trilhão: acima disso é erro de digitação e ameaça a precisão inteira.

/** Meio para longe do zero, sem o viés de Math.round em negativos. */
export function roundCents(value: number): Cents {
  if (!Number.isFinite(value)) return 0;
  const r = Math.sign(value) * Math.round(Math.abs(value));
  return r === 0 ? 0 : r;
}

export const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

export function sumBy<T>(items: readonly T[], pick: (item: T) => number): number {
  let total = 0;
  for (const item of items) total += pick(item);
  return total;
}

/** Divide em parcelas que somam exatamente o total; os centavos que sobram vão para as primeiras. */
export function splitInstallments(total: Cents, count: number): Cents[] {
  if (!Number.isInteger(total) || total <= 0) throw new Error('O valor precisa ser maior que zero.');
  if (!Number.isInteger(count) || count < 1) throw new Error('O número de parcelas é inválido.');
  const base = Math.floor(total / count);
  const rest = total - base * count;
  return Array.from({ length: count }, (_, i) => base + (i < rest ? 1 : 0));
}

const group = (int: string) => int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function formatDecimal(value: number, digits: number): string {
  const [int, dec] = Math.abs(value).toFixed(digits).split('.');
  return `${value < 0 && Number(value.toFixed(digits)) !== 0 ? '-' : ''}${group(int)}${dec ? `,${dec}` : ''}`;
}

export function formatMoney(cents: Cents, opts: { compact?: boolean; signed?: boolean } = {}): string {
  const c = roundCents(cents);
  const abs = Math.abs(c);
  const sign = c < 0 ? '-' : opts.signed && c > 0 ? '+' : '';
  if (opts.compact && abs >= 100_000) {
    // O corte usa o valor já arredondado: 999.950 vira "1 mi", nunca "1.000 mil".
    const units: [number, string][] = [[1e11, 'bi'], [1e8, 'mi'], [1e5, 'mil']];
    for (const [i, [size, label]] of units.entries()) {
      const scaled = Math.round((abs / size) * 10) / 10;
      if (scaled < 1 || abs < size * 0.99995) continue;
      if (scaled >= 1000 && i > 0) {
        return `${sign}R$ ${formatDecimal(scaled / 1000, 1).replace(/,0$/, '')} ${units[i - 1][1]}`;
      }
      return `${sign}R$ ${formatDecimal(scaled, 1).replace(/,0$/, '')} ${label}`;
    }
  }
  return `${sign}R$ ${group(String(Math.floor(abs / 100)))},${String(abs % 100).padStart(2, '0')}`;
}

export function formatPct(fraction: number, digits = 1): string {
  if (!Number.isFinite(fraction)) return '–';
  return `${formatDecimal(fraction * 100, digits)}%`;
}

/** Aceita "1.234,56", "1234.56", "R$ 50", "1,5", "-10", "(10,00)" e "10,00-". */
export function parseMoney(text: string): Cents | null {
  let s = String(text ?? '').replace(/[\s\u00a0]/g, '').replace(/\u2212/g, '-').replace(/R\$|BRL/gi, '');
  let negative = false;
  if (/^\(.+\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
  const sign = /^([+-])|([+-])$/.exec(s);
  if (sign) {
    if (sign[0] === '-') negative = !negative;
    s = sign.index === 0 ? s.slice(1) : s.slice(0, -1);
  }
  if (!/^\d*(?:[.,]\d*)*$/.test(s) || !/\d/.test(s)) return null;

  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');
  let decimalAt = -1;
  if (comma >= 0 && dot >= 0) decimalAt = Math.max(comma, dot);
  else if (comma >= 0) decimalAt = s.indexOf(',') === comma ? comma : -1;
  else if (dot >= 0) {
    // Um único ponto seguido de 3 dígitos é separador de milhar no Brasil: "1.500" = mil e quinhentos.
    const thousands = s.indexOf('.') !== dot || (s.length - dot - 1 === 3 && dot > 0 && dot <= 3 && s[0] !== '0');
    decimalAt = thousands ? -1 : dot;
  }
  const rawInt = decimalAt < 0 ? s : s.slice(0, decimalAt);
  // "1,2,3" e "12.34,5" são erros de digitação, não números com milhar.
  if (rawInt && !/^\d+$|^\d{1,3}(?:\.\d{3})+$|^\d{1,3}(?:,\d{3})+$/.test(rawInt)) return null;
  const intPart = rawInt.replace(/[.,]/g, '') || '0';
  const decPart = decimalAt < 0 ? '' : s.slice(decimalAt + 1);
  if (/[.,]/.test(decPart)) return null;
  const digits = (decPart + '000').slice(0, 3);
  const cents = Number(intPart) * 100 + Number(digits.slice(0, 2)) + (Number(digits[2]) >= 5 ? 1 : 0);
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) return null;
  return negative && cents !== 0 ? -cents : cents;
}

/** Taxa anual efetiva equivalente e vice-versa. */
export const annualToMonthly = (annual: number): number => Math.pow(1 + Math.max(annual, -0.9999), 1 / 12) - 1;
export const monthlyToAnnual = (monthly: number): number => Math.pow(1 + Math.max(monthly, -0.9999), 12) - 1;
