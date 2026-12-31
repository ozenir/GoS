import { type Cents, formatMoney, formatPct, INVESTMENT_CATEGORY, type TransactionType, useFinance } from '@/core';

import { Txt, type TxtProps } from './components/Txt';
import { type Means, numberColor, useTheme } from './theme';

export const MASK = 'R$\u00a0••••';
export const MASK_A11Y = 'Valor oculto';

interface MoneyOptions { compact?: boolean; signed?: boolean }

/** O valor nunca se separa do cifrão nem da unidade na quebra de linha. */
const glue = (t: string) => t.replace(/R\$ /g, 'R$\u00a0').replace(/(\d) (mil|mi|bi)\b/g, '$1\u00a0$2');

/** Formatadores que respeitam "ocultar valores" em qualquer lugar, inclusive leitores de tela. */
export function useMoney() {
  const hidden = useFinance((s) => s.settings.hideValues);
  const { c } = useTheme();
  return {
    hidden,
    money: (v: Cents, o?: MoneyOptions) => (hidden ? MASK : glue(formatMoney(v, o))),
    say: (v: Cents, o?: MoneyOptions) => (hidden ? MASK_A11Y : formatMoney(v, o)),
    /** Marcas de eixo: sem símbolo e sem centavos, para caber na margem. */
    axis: (v: Cents) => (hidden ? '••' : formatMoney(v, { compact: true }).replace(/R\$\s?/, '').replace(/,00$/, '')),
    /** Oculta valores embutidos em frases prontas (alertas, relatórios, assistente). */
    mask: (text: string) => (hidden ? text.replace(/[+\-−]?R\$\s?[\d.,]*\d(\s(mil|mi|bi)\b)?/g, MASK) : glue(text)),
    /** Cor do número pelo que ele representa. Com os valores ocultos não há cor, que também contaria algo. */
    tint: (means: Means, v: number): string | undefined => (hidden ? undefined : numberColor(c, means, v)),
    pct: (f: number, digits?: number) => formatPct(f, digits),
  };
}

/** O que representa o valor de uma movimentação. Aporte não é gasto: o dinheiro só mudou de lugar. */
export const meansOf = (t: { type: TransactionType; categoryId?: string }): Means | undefined =>
  t.type === 'transferencia' ? undefined : t.categoryId === INVESTMENT_CATEGORY ? 'investido' : t.type;

interface MoneyProps extends Omit<TxtProps, 'children'>, MoneyOptions { value: Cents; prefix?: string; means?: Means }

export function Money({ value, compact, signed, prefix = '', means, color, ...rest }: MoneyProps) {
  const { money, say, tint } = useMoney();
  return (
    <Txt fit accessibilityLabel={`${prefix}${say(value, { signed })}`} color={color ?? (means ? tint(means, value) : undefined)} {...rest}>
      {prefix}
      {money(value, { compact, signed })}
    </Txt>
  );
}
