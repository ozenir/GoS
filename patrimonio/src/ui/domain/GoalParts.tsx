import { View } from 'react-native';

import { formatMoney, formatPct, type GoalKind, type GoalProgress } from '@/core';

import { Tag } from '../components/Bits';
import { Txt } from '../components/Txt';
import { useMoney } from '../money';
import { space } from '../theme';
import { monthsText } from './format';

const COST: Partial<Record<GoalKind, string>> = { veiculo: 'O veículo vai custar', imovel: 'O imóvel vai custar', viagem: 'A viagem vai custar' };
/** 4,5% e 3%, sem zeros à toa. */
export const pctShort = (v: number) => formatPct(v, 2).replace(/(,\d*?)0+%$/, '$1%').replace(',%', '%');
export const perYear = (v: number) => `${pctShort(v)} ao ano`;

export function Verdict({ g }: { g: GoalProgress }) {
  const { money } = useMoney();
  const { gap } = g.projection;
  return gap >= 0
    ? <Tag tone="positive" label={gap === 0 ? 'Na medida' : `Sobram ${money(gap)}`} />
    : <Tag tone="warning" label={`Faltam ${money(-gap)}`} />;
}

export function Pair({ g }: { g: GoalProgress }) {
  const { money, tint } = useMoney();
  const p = g.projection;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xl, rowGap: space.md }}>
      {([['Você terá', p.balance, tint('resultado', p.balance >= p.cost ? 1 : -1)], [COST[g.goal.kind] ?? 'Você vai precisar de', p.cost, undefined]] as const).map(([label, v, color]) => (
        <View key={label} accessible style={{ flexGrow: 1, flexBasis: 130 }}>
          <Txt variant="caption" tone="secondary">{label}</Txt>
          <Txt variant="title2" color={color} tabular fit>{money(v)}</Txt>
        </View>
      ))}
    </View>
  );
}

/** "Para chegar no prazo, comece com R$ X por mês e reajuste 4,5% ao ano." */
export function NeedText({ g, plain }: { g: GoalProgress; /** No formulário os valores já estão à vista. */ plain?: boolean }) {
  const m = useMoney();
  const money = plain ? (v: number) => formatMoney(v) : m.money;
  const raise = g.projection.plan.raise;
  return <>{`Para chegar em ${monthsText(Math.max(1, g.monthsLeft))}, ${raise > 0 && g.monthsLeft > 12 ? `comece com ${money(g.requiredMonthly)} por mês e reajuste ${perYear(raise)}` : `aporte ${money(g.requiredMonthly)} por mês`}.`}</>;
}
