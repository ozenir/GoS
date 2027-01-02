import { View } from 'react-native';

import { formatDate, formatMonth, useDailySpending, useDashboard, type DailyPoint, type Period } from '@/core';

import { AreaChart, type AreaPoint } from '../charts';
import { Delta } from '../components/Bits';
import { Card } from '../components/Card';
import { Txt } from '../components/Txt';
import { Money, useMoney } from '../money';
import { space } from '../theme';

/** Dias até cerca de um mês e meio, semanas até quatro meses, meses daí em diante. */
function bucket(days: DailyPoint[]): { points: AreaPoint[]; unit: string } {
  const short = (d: string) => formatDate(d, 'curta').slice(0, 5);
  if (days.length <= 45) {
    return { unit: 'dia', points: days.map((d) => ({ value: d.value, tick: days.length <= 10 ? short(d.date) : String(Number(d.date.slice(8))), label: short(d.date) })) };
  }
  if (days.length <= 125) {
    const out: AreaPoint[] = [];
    // Conta de trás para frente: a última semana está sempre completa.
    for (let end = days.length; end > 0; end -= 7) {
      const week = days.slice(Math.max(0, end - 7), end);
      if (week.length < 7 && out.length) break;
      out.unshift({ value: week.reduce((s, d) => s + d.value, 0), tick: short(week[0].date), label: `${short(week[0].date)} a ${short(week[week.length - 1].date)}` });
    }
    return { unit: 'semana', points: out };
  }
  const months = new Map<string, number>();
  for (const d of days) months.set(d.date.slice(0, 7), (months.get(d.date.slice(0, 7)) ?? 0) + d.value);
  return { unit: 'mês', points: [...months].map(([m, value]) => ({ value, tick: formatMonth(m).slice(0, 3), label: formatMonth(m) })) };
}

export function SpendingChart({ period }: { period: Period }) {
  const days = useDailySpending(period);
  const d = useDashboard(period);
  const { money, axis, say, pct } = useMoney();
  const { points, unit } = bucket(days);
  const peak = points.reduce<AreaPoint | null>((m, p) => (!m || p.value > m.value ? p : m), null);
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md, marginBottom: space.md }}>
        <View style={{ flex: 1 }}>
          <Txt variant="callout" tone="secondary">Gastos por {unit}</Txt>
          <Money value={d.expense} means="despesa" variant="title2" />
        </View>
        <Delta variant="headline" goodWhenUp={false} value={d.expenseChange} text={pct(Math.abs(d.expenseChange ?? 0))} />
      </View>
      {d.expense > 0 && points.length > 1 ? (
        <AreaChart
          points={points}
          format={(v) => money(v)}
          formatAxis={axis}
          summary={`Gastos por ${unit}. Total de ${say(d.expense)}. Maior valor: ${say(peak?.value ?? 0)} em ${peak?.label}.`}
        />
      ) : (
        <Txt variant="callout" tone="secondary" style={{ paddingVertical: space.xxl }} align="center">Nenhum gasto neste período.</Txt>
      )}
    </Card>
  );
}
