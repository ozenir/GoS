import { formatMoney, formatPct, useFinance, type Cents } from '@/core';

import { Txt, type TxtProps } from './components/Txt';

export const MASK = 'R$\u00a0••••';
export const MASK_A11Y = 'Valor oculto';

interface MoneyOptions { compact?: boolean; signed?: boolean }

/** O valor nunca se separa do cifrão nem da unidade na quebra de linha. */
const glue = (t: string) => t.replace(/R\$ /g, 'R$\u00a0').replace(/(\d) (mil|mi|bi)\b/g, '$1\u00a0$2');

/** Formatadores que respeitam "ocultar valores" em qualquer lugar, inclusive leitores de tela. */
export function useMoney() {
  const hidden = useFinance((s) => s.settings.hideValues);
  return {
    hidden,
    money: (v: Cents, o?: MoneyOptions) => (hidden ? MASK : glue(formatMoney(v, o))),
    say: (v: Cents, o?: MoneyOptions) => (hidden ? MASK_A11Y : formatMoney(v, o)),
    /** Marcas de eixo: sem símbolo e sem centavos, para caber na margem. */
    axis: (v: Cents) => (hidden ? '••' : formatMoney(v, { compact: true }).replace(/R\$\s?/, '').replace(/,00$/, '')),
    /** Oculta valores embutidos em frases prontas (alertas, relatórios, assistente). */
    mask: (text: string) => (hidden ? text.replace(/[+\-−]?R\$\s?[\d.,]*\d(\s(mil|mi|bi)\b)?/g, MASK) : glue(text)),
    pct: (f: number, digits?: number) => formatPct(f, digits),
  };
}

interface MoneyProps extends Omit<TxtProps, 'children'>, MoneyOptions { value: Cents; prefix?: string }

export function Money({ value, compact, signed, prefix = '', ...rest }: MoneyProps) {
  const { money, say } = useMoney();
  return (
    <Txt fit accessibilityLabel={`${prefix}${say(value, { signed })}`} {...rest}>
      {prefix}
      {money(value, { compact, signed })}
    </Txt>
  );
}
