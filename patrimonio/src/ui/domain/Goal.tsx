import { View } from 'react-native';

import { formatDate, formatPct, type GoalProgress } from '@/core';

import { Gauge } from '../charts';
import { Tag } from '../components/Bits';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { useMoney } from '../money';
import { space, useTheme } from '../theme';
import { GOAL_KIND } from './format';

export function goalStatus(g: GoalProgress): { label: string; tone: 'positive' | 'warning'; icon: 'check' | 'clock' } {
  if (g.pct >= 1) return { label: 'Concluída', tone: 'positive', icon: 'check' };
  return g.onTrack ? { label: 'No prazo', tone: 'positive', icon: 'check' } : { label: 'Abaixo do ritmo', tone: 'warning', icon: 'clock' };
}

export function GoalBody({ g }: { g: GoalProgress }) {
  const { cat } = useTheme();
  const { money } = useMoney();
  const k = GOAL_KIND[g.goal.kind];
  const st = goalStatus(g);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
      <Gauge full value={g.pct} size={72} thickness={8} label="" color={cat(k.slot)}>
        <Icon name={k.icon} size={26} color={cat(k.slot)} />
      </Gauge>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="headline">{g.goal.name}</Txt>
        <Txt variant="sub" tone="secondary">{money(g.goal.saved, { compact: true })} de {money(g.goal.target, { compact: true })} · {formatPct(g.pct, 0)}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 3, flexWrap: 'wrap' }}>
          <Tag label={st.label} tone={st.tone} icon={st.icon} />
          <Txt variant="caption" tone="secondary">até {formatDate(g.goal.deadline, 'curta').slice(3)}</Txt>
        </View>
        {g.pct < 1 && g.monthsLeft > 0 ? <Txt variant="caption" tone="secondary">Projeção: {money(g.projection.balance, { compact: true })} para um preço de {money(g.projection.cost, { compact: true })}</Txt> : null}
      </View>
    </View>
  );
}
