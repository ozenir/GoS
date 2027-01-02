import { useState } from 'react';
import { View } from 'react-native';

import {
  formatMonth, formatDate, formatPct, goalProgress, ipcaYear, longCdi, parseYield, useFinance, useMonthlySalary, usePortfolio, useToday,
  type GoalPlan, type GoalPrice, type GoalProgress,
} from '@/core';

import { LegendItem, MultiLine } from '../charts';
import { Chip, Segmented } from '../components/Bits';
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
import { signedPct } from './format';
import { NeedText, Pair, pctShort, perYear, Verdict } from './GoalParts';
import { GoalPlaceGroup, placeName } from './GoalPlace';

export const PRICE_OPTIONS: { value: GoalPrice; label: string }[] = [
  { value: 'inflacao', label: 'Sobe' }, { value: 'desvaloriza', label: 'Desvaloriza' }, { value: 'fixo', label: 'Não muda' },
];
export const PRICE_HINT: Record<GoalPrice, string> = {
  inflacao: 'O preço acompanha a inflação, como o de um produto novo.',
  desvaloriza: 'O preço cai com o uso e a idade, mesmo com a inflação. É o caso de um carro que já existe hoje.',
  fixo: 'O valor é o mesmo até o prazo, como em um contrato fechado.',
};
const short = (month: string) => `${formatMonth(month).slice(0, 3).toLowerCase()}/${month.slice(2, 4)}`;
const later = (month: string, n: number) => {
  const i = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
};

/** Do dinheiro de hoje ao prazo: quanto ele vira, quanto a meta vai custar e o que a inflação leva. */
export function GoalProjectionView({ g }: { g: GoalProgress }) {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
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

      <GoalPlaceGroup g={g} />

      <Spot id="meta.custo">
      <Group title="Quanto a meta vai custar">
        <Row first title="Preço hoje" value={money(g.goal.target)} />
        {p.plan.price === 'fixo' ? null : <Row title="Inflação" sub={perYear(p.plan.inflation)} value={money(p.inflation, { signed: true })} valueColor={tint('despesa', p.inflation)} />}
        {p.plan.price === 'desvaloriza' ? <Row title="Desvalorização" sub={`${perYear(p.plan.depreciation)}, por uso e idade`} value={money(p.depreciation, { signed: true })} /> : null}
        <Row title={`Preço em ${end}`} value={money(p.cost)} />
      </Group>
      </Spot>

      <Spot id="meta.dinheiro">
      <Group title="Quanto você vai ter" footer={`Com a inflação, R$ 100 de hoje vão comprar o mesmo que ${money(Math.round(10_000 * p.buyingPower))} em ${end}.`}>
        <Row first title="Já guardado" value={money(g.goal.saved)} valueColor={tint('investido', g.goal.saved)} />
        <Row title="Aportes" sub={p.lastMonthly === g.goal.monthlyContribution ? `${money(g.goal.monthlyContribution)} por mês` : `De ${money(g.goal.monthlyContribution)} a ${money(p.lastMonthly)} por mês`} value={money(p.contributions, { signed: true })} valueColor={tint('investido', p.contributions)} />
        <Row title="Rendimentos" sub={p.priced ? placeName(p.plan.place!) : perYear(p.plan.yieldRate)} value={money(p.earnings, { signed: true })} valueColor={tint('resultado', p.earnings)} />
        {p.tax > 0 ? <Row title="Imposto" sub="Se resgatar tudo no prazo" value={money(-p.tax, { signed: true })} valueColor={tint('despesa', p.tax)} /> : null}
        <Row title={`Total em ${end}`} value={money(p.balance)} valueColor={tint('investido', p.balance)} />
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
      <Txt variant="caption" tone="tertiary">Estimativa com as taxas e previsões do Banco Central e o que você ajustou. Não é garantia de preço nem de rendimento.</Txt>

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
  // Só o que a pessoa muda fica fixo; o resto segue as taxas do dia.
  const [own, setOwn] = useState<Partial<GoalPlan>>(g.goal.plan ?? {});
  const set = (patch: Partial<GoalPlan>) => setOwn((p) => ({ ...p, ...patch }));
  const rates = useFinance((s) => s.rates);
  const investments = useFinance((s) => s.investments);
  const draft = goalProgress({ ...g.goal, plan: own }, today, { rates, investments });
  const { plan } = draft.projection;
  const lastYear = Math.round(ipcaYear(rates) * 1e4) / 1e4;
  const market = own.inflation === undefined;
  const focus = formatDate(rates.focus.asOf, 'curta');
  const index = plan.place ? parseYield(plan.place.rateLabel, plan.place.assetClass)?.index : undefined;
  const save = () => {
    try {
      update(g.goal.id, { plan: own });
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
          <Chip label="Previsão do mercado" selected={market} onPress={() => set({ inflation: undefined })} />
          <Chip label={`Meta oficial, ${pctShort(rates.target)}`} selected={own.inflation === rates.target} onPress={() => set({ inflation: rates.target })} />
          <Chip label={`Últimos 12 meses, ${pctShort(lastYear)}`} selected={own.inflation === lastYear} onPress={() => set({ inflation: lastYear })} />
        </View>
        <Txt variant="caption" tone="secondary">{market ? `Média esperada até o prazo, no Boletim Focus do Banco Central de ${focus}. Muda sozinha.` : 'Fixa no valor que você escolheu.'}</Txt>
      </View>
      <View style={{ gap: 2 }}>
        <Slider label="Reajuste do salário e do aporte" value={plan.raise} onChange={(raise) => set({ raise })} min={0} max={0.15} step={0.0025} format={perYear} />
        <Txt variant="caption" tone="secondary">{plan.raise === 0 ? 'O aporte fica igual e perde valor a cada ano.' : 'Uma vez por ano, o aporte sobe junto com o salário.'}</Txt>
      </View>
      {index === 'cdi' || index === 'poupanca' ? (
        <View style={{ gap: 2 }}>
          <Slider label="CDI daqui a dois anos" value={Math.round(longCdi(plan, rates, today) * 400) / 400} onChange={(cdiLong) => set({ cdiLong })} min={0.02} max={0.2} step={0.0025} format={perYear} />
          <Txt variant="caption" tone="secondary">{`Hoje ele está em ${perYear(rates.cdiYear)}. ${own.cdiLong === undefined ? `A conta segue a previsão do mercado, do Boletim Focus de ${focus}.` : 'A conta vai de um ao outro aos poucos.'}`}</Txt>
          {own.cdiLong === undefined ? null : <View style={{ flexDirection: 'row', marginTop: space.xs }}><Chip label="Voltar à previsão do mercado" onPress={() => set({ cdiLong: undefined })} /></View>}
        </View>
      ) : null}
      {index ? null : <View style={{ gap: 2 }}>
        <Slider label="Rendimento, já sem impostos" value={plan.yieldRate} onChange={(yieldRate) => set({ yieldRate })} min={0} max={0.2} step={0.0025} format={perYear} />
        {portfolio.benchmark.length > 12 ? <Txt variant="caption" tone="secondary">Sua carteira rendeu {signedPct(portfolio.returnYear)} nos últimos 12 meses, antes de impostos.</Txt> : null}
      </View>}
      {draft.projection.gap < 0 ? <Txt variant="sub" style={{ fontFamily: font.semibold }}><NeedText g={draft} /></Txt> : null}
      <Button label="Salvar projeção" onPress={save} />
    </View>
  );
}
