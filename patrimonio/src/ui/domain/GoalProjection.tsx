import { useState } from 'react';
import { View } from 'react-native';

import {
  formatMoney, formatMonth, formatPct, goalProgress, INFLATION_CEILING, INFLATION_TARGET, useFinance, useMonthlySalary, usePortfolio, useToday,
  type GoalKind, type GoalPlan, type GoalPrice, type GoalProgress,
} from '@/core';

import { LegendItem, MultiLine } from '../charts';
import { Chip, Segmented, Tag } from '../components/Bits';
import { Button } from '../components/Button';
import { Card, Group, MoreLink, SectionHeader } from '../components/Card';
import { errorMessage, toast } from '../components/Feedback';
import { Row } from '../components/Rows';
import { Sheet } from '../components/Sheet';
import { Slider } from '../components/Slider';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { useMoney } from '../money';
import { font, space, useTheme } from '../theme';
import { Spot } from '../tour/Spot';
import { monthsText, signedPct } from './format';

export const PRICE_OPTIONS: { value: GoalPrice; label: string }[] = [
  { value: 'inflacao', label: 'Sobe' }, { value: 'desvaloriza', label: 'Desvaloriza' }, { value: 'fixo', label: 'Não muda' },
];
export const PRICE_HINT: Record<GoalPrice, string> = {
  inflacao: 'O preço acompanha a inflação, como o de um produto novo.',
  desvaloriza: 'O preço cai com o uso e a idade, mesmo com a inflação. É o caso de um carro que já existe hoje.',
  fixo: 'O valor é o mesmo até o prazo, como em um contrato fechado.',
};
const COST: Partial<Record<GoalKind, string>> = { veiculo: 'O veículo vai custar', imovel: 'O imóvel vai custar', viagem: 'A viagem vai custar' };
const perYear = (v: number) => `${formatPct(v, 2).replace(/,?0+%$/, '%')} ao ano`;
const short = (month: string) => `${formatMonth(month).slice(0, 3).toLowerCase()}/${month.slice(2, 4)}`;
const later = (month: string, n: number) => {
  const i = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
};

function Verdict({ g }: { g: GoalProgress }) {
  const { money } = useMoney();
  const { gap } = g.projection;
  return gap >= 0
    ? <Tag tone="positive" icon="check" label={gap === 0 ? 'Na medida' : `Sobram ${money(gap)}`} />
    : <Tag tone="warning" icon="clock" label={`Faltam ${money(-gap)}`} />;
}

function Pair({ g }: { g: GoalProgress }) {
  const { money } = useMoney();
  const p = g.projection;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xl, rowGap: space.md }}>
      {[['Você terá', p.balance], [COST[g.goal.kind] ?? 'Você vai precisar de', p.cost]].map(([label, v]) => (
        <View key={label} accessible style={{ flexGrow: 1, flexBasis: 130 }}>
          <Txt variant="caption" tone="secondary">{label}</Txt>
          <Txt variant="title2" tabular fit>{money(v as number)}</Txt>
        </View>
      ))}
    </View>
  );
}

/** Do dinheiro de hoje ao prazo: quanto ele vira, quanto a meta vai custar e o que a inflação leva. */
export function GoalProjectionView({ g }: { g: GoalProgress }) {
  const { cat } = useTheme();
  const { money, axis, say } = useMoney();
  const today = useToday();
  const salary = useMonthlySalary();
  const [editing, setEditing] = useState(false);
  const p = g.projection;
  const n = g.monthsLeft;
  if (n < 1) return null;
  const end = short(g.goal.deadline.slice(0, 7));
  const step = Math.max(1, Math.ceil(n / 40));
  const points = p.series.filter((s) => (n - s.month) % step === 0);
  const months = points.map((s) => later(today.slice(0, 7), s.month));
  const years = n / 12;
  const salaryEnd = salary === null ? 0 : Math.round(salary * Math.pow(1 + p.plan.raise, years));
  const salaryPower = Math.pow((1 + p.plan.raise) / (1 + p.plan.inflation), years) - 1;
  const keeps = Math.abs(salaryPower) < 0.005;
  return (
    <>
      <Card style={{ gap: space.lg }}>
        <SectionHeader title={`Projeção para ${end}`} right={<MoreLink label="Ajustar" a11y="Ajustar as hipóteses da projeção" onPress={() => setEditing(true)} />} />
        <Pair g={g} />
        <View style={{ flexDirection: 'row' }}><Verdict g={g} /></View>
        <Spot id="meta.projecao">
        <MultiLine
          series={[
            { key: 'money', label: 'Seu dinheiro', color: cat(0), values: points.map((s) => s.balance) },
            { key: 'cost', label: 'Preço da meta', color: cat(1), values: points.map((s) => s.cost), dashed: true },
          ]}
          ticks={months.map(short)}
          formatAxis={axis}
          summary={`Em ${end}, você terá ${say(p.balance)} e a meta vai custar ${say(p.cost)}.`}
          readout={(i, scrubbing) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">{!scrubbing ? 'Toque no gráfico para ver outros meses' : points[i].month === 0 ? 'Hoje' : `Em ${short(months[i])}`}</Txt>
              <LegendItem line color={cat(0)} label="Seu dinheiro" value={scrubbing ? money(points[i].balance) : undefined} />
              <LegendItem line color={cat(1)} label="Preço da meta" value={scrubbing ? money(points[i].cost) : undefined} />
            </View>
          )}
        />
        </Spot>
      </Card>

      <Spot id="meta.custo">
      <Group title="Quanto a meta vai custar">
        <Row first title="Preço hoje" value={money(g.goal.target)} />
        {p.plan.price === 'fixo' ? null : <Row title="Inflação" sub={perYear(p.plan.inflation)} value={money(p.inflation, { signed: true })} />}
        {p.plan.price === 'desvaloriza' ? <Row title="Desvalorização" sub={`${perYear(p.plan.depreciation)}, por uso e idade`} value={money(p.depreciation, { signed: true })} /> : null}
        <Row title={`Preço em ${end}`} value={money(p.cost)} />
      </Group>
      </Spot>

      <Spot id="meta.dinheiro">
      <Group title="Quanto você vai ter" footer={`Com a inflação, R$ 100 de hoje vão comprar o mesmo que ${money(Math.round(10_000 * p.buyingPower))} em ${end}.`}>
        <Row first title="Já guardado" value={money(g.goal.saved)} />
        <Row title="Aportes" sub={p.lastMonthly === g.goal.monthlyContribution ? `${money(g.goal.monthlyContribution)} por mês` : `De ${money(g.goal.monthlyContribution)} a ${money(p.lastMonthly)} por mês`} value={money(p.contributions, { signed: true })} />
        <Row title="Rendimentos" sub={perYear(p.plan.yieldRate)} value={money(p.earnings, { signed: true })} />
        <Row title={`Total em ${end}`} value={money(p.balance)} />
        <Row title="Em dinheiro de hoje" sub="O que esse total compra a preços atuais" value={money(p.balanceToday)} />
      </Group>
      </Spot>

      {salary !== null ? (
        <Spot id="meta.salario">
        <Group title="Seu salário até lá" footer={keeps ? 'O reajuste empata com a inflação: o número sobe, mas o salário compra o mesmo que hoje.' : salaryPower > 0 ? `O reajuste vence a inflação: seu salário vai comprar ${formatPct(salaryPower, 0)} a mais que hoje.` : `O reajuste perde da inflação: seu salário vai comprar ${formatPct(-salaryPower, 0)} a menos que hoje.`}>
          <Row first title="Salário hoje" value={money(salary)} />
          <Row title={`Salário em ${end}`} sub={`Reajuste de ${perYear(p.plan.raise)}`} value={money(salaryEnd)} />
          <Row title="Parte que vai para a meta" value={formatPct(g.goal.monthlyContribution / salary, 0)} />
        </Group>
        </Spot>
      ) : null}
      <Txt variant="caption" tone="tertiary">Estimativa com as hipóteses que você escolheu. Não é garantia de preço nem de rendimento.</Txt>

      <Sheet visible={editing} onClose={() => setEditing(false)} title="Ajustar a projeção">
        {editing ? <PlanForm g={g} onDone={() => setEditing(false)} /> : <View style={{ height: 420 }} />}
      </Sheet>
    </>
  );
}

function PlanForm({ g, onDone }: { g: GoalProgress; onDone: () => void }) {
  const today = useToday();
  const update = useFinance((s) => s.updateGoal);
  const portfolio = usePortfolio();
  const [plan, setPlan] = useState<GoalPlan>(g.projection.plan);
  const set = (patch: Partial<GoalPlan>) => setPlan((p) => ({ ...p, ...patch }));
  const draft = goalProgress({ ...g.goal, plan }, today);
  const save = () => {
    try {
      update(g.goal.id, { plan });
      haptic.success();
      toast('Projeção atualizada');
      onDone();
    } catch (e) {
      toast(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: space.xl }}>
      <Card style={{ gap: space.md }}>
        <Pair g={draft} />
        <View style={{ flexDirection: 'row' }}><Verdict g={draft} /></View>
      </Card>
      <View style={{ gap: space.sm }}>
        <Txt variant="callout" tone="secondary">Preço até o prazo</Txt>
        <Segmented label="Preço até o prazo" value={plan.price} onChange={(price) => set({ price })} options={PRICE_OPTIONS} />
        <Txt variant="caption" tone="secondary">{PRICE_HINT[plan.price]}</Txt>
      </View>
      {plan.price === 'desvaloriza' ? <Slider label="Desvalorização" value={plan.depreciation} onChange={(depreciation) => set({ depreciation })} min={0} max={0.3} step={0.01} format={perYear} /> : null}
      <View style={{ gap: space.sm }}>
        <Slider label="Inflação" value={plan.inflation} onChange={(inflation) => set({ inflation })} min={0} max={0.15} step={0.0025} format={perYear} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Chip label="Meta oficial, 3%" selected={plan.inflation === INFLATION_TARGET} onPress={() => set({ inflation: INFLATION_TARGET })} />
          <Chip label="Teto da meta, 4,5%" selected={plan.inflation === INFLATION_CEILING} onPress={() => set({ inflation: INFLATION_CEILING })} />
        </View>
      </View>
      <View style={{ gap: 2 }}>
        <Slider label="Reajuste do salário e do aporte" value={plan.raise} onChange={(raise) => set({ raise })} min={0} max={0.15} step={0.0025} format={perYear} />
        <Txt variant="caption" tone="secondary">{plan.raise === 0 ? 'O aporte fica igual e perde valor a cada ano.' : 'Uma vez por ano, o aporte sobe junto com o salário.'}</Txt>
      </View>
      <View style={{ gap: 2 }}>
        <Slider label="Rendimento, já sem impostos" value={plan.yieldRate} onChange={(yieldRate) => set({ yieldRate })} min={0} max={0.2} step={0.0025} format={perYear} />
        {portfolio.benchmark.length > 12 ? <Txt variant="caption" tone="secondary">Sua carteira rendeu {signedPct(portfolio.returnYear)} nos últimos 12 meses, antes de impostos.</Txt> : null}
      </View>
      {draft.projection.gap < 0 ? <Txt variant="sub" style={{ fontFamily: font.semibold }}><NeedText g={draft} /></Txt> : null}
      <Button label="Salvar projeção" onPress={save} />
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
