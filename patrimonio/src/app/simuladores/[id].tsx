import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { expectedInflation, expectedNetYield, formatPct, sim, useDashboard, useFinance, useGoals, usePeriod, usePortfolio, useToday } from '@/core';
import { AreaChart, LegendItem, MultiLine } from '@/ui/charts';
import { EmptyState, Notice, Segmented, Tag } from '@/ui/components/Bits';
import { Card, Group } from '@/ui/components/Card';
import { Row } from '@/ui/components/Rows';
import { goBack, Screen } from '@/ui/components/Screen';
import { Slider } from '@/ui/components/Slider';
import { Txt } from '@/ui/components/Txt';
import { monthsText } from '@/ui/domain/format';
import { SIMULATORS, type SimulatorId } from '@/ui/domain/simulators';
import { useMoney } from '@/ui/money';
import { space, useTheme } from '@/ui/theme';

const BODY: Record<SimulatorId, () => ReactNode> = {
  cenarios: Scenarios,
  'juros-compostos': Compound,
  reserva: Reserve,
  independencia: Independence,
  'viver-de-renda': Drawdown,
  'renda-passiva': Passive,
  financiamento: Loan,
  dividas: Payoff,
  inflacao: Inflation,
};

export default function Simulador() {
  const { id } = useLocalSearchParams<{ id: SimulatorId }>();
  const info = SIMULATORS.find((s) => s.id === id);
  if (!info) return <Screen title="Simulador"><EmptyState icon="calculadora" title="Simulador não encontrado" body="Escolha outro na lista." action="Voltar" onAction={goBack} /></Screen>;
  const Body = BODY[info.id];
  return (
    <Screen title={info.title}>
      <Body />
      <Notice>Estimativa com as taxas que você escolheu. Não é promessa de rentabilidade.</Notice>
    </Screen>
  );
}

const pctYear = (v: number) => `${formatPct(v, 1)} a.a.`;
const years = (v: number) => (v === 1 ? '1 ano' : `${v} anos`);

/** Ponto de partida realista: arredonda os números da pessoa para o passo do controle. */
const snap = (v: number, step: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));

function useDefaults() {
  const period = usePeriod('6m');
  const d = useDashboard(period);
  const p = usePortfolio();
  return { expense: d.expense / 6, saved: Math.max(0, (d.income - d.expense) / 6), invested: p.current };
}

function Result({ label, value, color, sub, tag }: { label: string; value: string; color?: string; sub?: string; tag?: ReactNode }) {
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${label}: ${value}. ${sub ?? ''}`} style={{ gap: 2 }}>
      <Txt variant="callout" tone="secondary">{label}</Txt>
      <Txt variant="hero" color={color} fit>{value}</Txt>
      {sub ? <Txt variant="callout" tone="secondary">{sub}</Txt> : null}
      {tag}
    </View>
  );
}

const Controls = ({ children }: { children: ReactNode }) => <Card style={{ gap: space.lg }}>{children}</Card>;

/** Menos pontos, em passos iguais de meses, para o gráfico responder ao dedo sem ondular. */
function thin<T>(list: T[]): T[] {
  const last = list.length - 1;
  const step = [1, 2, 3, 4, 6, 12].find((k) => last / k <= 48) ?? Math.ceil(last / 48);
  const out = list.filter((_, i) => i % step === 0);
  if (last % step !== 0) out[out.length - 1] = list[last];
  return out;
}
/** Eixo do tempo: meses em prazos curtos, anos nos longos. */
const ticker = (total: number) => (m: number) => (m === 0 ? 'hoje' : total <= 36 ? `${m} m` : `${Math.round(m / 12)}a`);

function Scenarios() {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const d = useDefaults();
  const [principal, setPrincipal] = useState(() => snap(d.invested, 500_000, 0, 100_000_000));
  const [monthly, setMonthly] = useState(() => snap(d.saved || 50_000, 10_000, 0, 2_000_000));
  const [horizon, setHorizon] = useState(10);
  const [base, setBase] = useNetYield(horizon);
  const inflation = useExpectedInflation(horizon);
  const list = sim.scenarios({ principal, monthly, months: horizon * 12, rates: { pessimista: Math.max(0, base - 0.04), base, otimista: base + 0.03 }, annualInflation: inflation });
  const mid = list.find((x) => x.key === 'base')!;
  const colors = { pessimista: cat(1), base: cat(0), otimista: cat(4) };
  const idx = thin(mid.series.map((_, i) => i));
  return (
    <>
      <Result label={`Em ${years(horizon)}, no cenário moderado`} value={money(mid.final)} color={tint('investido', mid.final)} sub={`${money(mid.realFinal)} em dinheiro de hoje`} />
      <Card>
        <MultiLine
          series={list.map((x) => ({ key: x.key, label: x.label, color: colors[x.key], values: idx.map((i) => x.series[i].total), dashed: x.key !== 'base' }))}
          ticks={idx.map(ticker(horizon * 12))}
          formatAxis={axis}
          summary={`Patrimônio em ${years(horizon)}: ${list.map((x) => `${x.label} ${say(x.final)}`).join(', ')}.`}
          readout={(i, scrubbing) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">{scrubbing ? `Em ${monthsText(idx[i])}` : `Em ${years(horizon)}`}</Txt>
              {list.map((x) => <LegendItem key={x.key} line color={colors[x.key]} label={`${x.label} (${pctYear(x.annualRate)})`} value={money(x.series[idx[i]].total)} />)}
            </View>
          )}
        />
      </Card>
      <Controls>
        <Slider label="Patrimônio inicial" value={principal} onChange={setPrincipal} min={0} max={100_000_000} step={500_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Aporte mensal" value={monthly} onChange={setMonthly} min={0} max={2_000_000} step={10_000} format={(v) => money(v)} />
        <Slider label="Prazo" value={horizon} onChange={setHorizon} min={1} max={40} step={1} format={years} />
        <Slider label="Rentabilidade moderada" value={base} onChange={setBase} min={0.02} max={0.2} step={0.005} format={pctYear} />
      </Controls>
      <Txt variant="caption" tone="tertiary">Pessimista rende 4 pontos a menos e otimista, 3 a mais. {`Inflação considerada: ${pctYear(inflation)}, a previsão do mercado reunida pelo Banco Central.`}</Txt>
    </>
  );
}

function Compound() {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const d = useDefaults();
  const [principal, setPrincipal] = useState(() => snap(d.invested, 500_000, 0, 100_000_000));
  const [monthly, setMonthly] = useState(50_000);
  const [horizon, setHorizon] = useState(15);
  const [rate, setRate] = useNetYield(horizon);
  const r = sim.compoundInterest({ principal, monthly, annualRate: rate, months: horizon * 12 });
  const pts = thin(r.series);
  return (
    <>
      <Result label={`Em ${years(horizon)} você teria`} value={money(r.final)} color={tint('investido', r.final)} sub={`${money(r.interest)} vieram dos juros`} />
      <Card>
        <MultiLine
          series={[{ key: 'total', label: 'Com juros', color: cat(0), values: pts.map((p) => p.total) }, { key: 'inv', label: 'Só o que você aplicou', color: cat(1), values: pts.map((p) => p.invested), dashed: true }]}
          ticks={pts.map((p) => ticker(horizon * 12)(p.month))}
          formatAxis={axis}
          summary={`Total de ${say(r.final)}, sendo ${say(r.invested)} aplicados e ${say(r.interest)} de juros.`}
          readout={(i) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">Em {monthsText(pts[i].month)}</Txt>
              <LegendItem line color={cat(0)} label="Com juros" value={money(pts[i].total)} />
              <LegendItem line color={cat(1)} label="Só o que você aplicou" value={money(pts[i].invested)} />
            </View>
          )}
        />
      </Card>
      <Controls>
        <Slider label="Valor inicial" value={principal} onChange={setPrincipal} min={0} max={100_000_000} step={500_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Aporte mensal" value={monthly} onChange={setMonthly} min={0} max={1_000_000} step={5_000} format={(v) => money(v)} />
        <Slider label="Prazo" value={horizon} onChange={setHorizon} min={1} max={40} step={1} format={years} />
        <Slider label="Rentabilidade" value={rate} onChange={setRate} min={0.01} max={0.2} step={0.005} format={pctYear} />
      </Controls>
    </>
  );
}

function Reserve() {
  const { money, tint } = useMoney();
  const d = useDefaults();
  const goal = useGoals().find((g) => g.goal.kind === 'reserva');
  const [expense, setExpense] = useState(() => snap(d.expense || 400_000, 10_000, 50_000, 3_000_000));
  const [months, setMonths] = useState(6);
  const [current, setCurrent] = useState(() => snap(goal?.goal.saved ?? 0, 50_000, 0, 20_000_000));
  const [monthly, setMonthly] = useState(() => snap(goal?.goal.monthlyContribution ?? 50_000, 5_000, 0, 1_000_000));
  const r = sim.emergencyFund({ monthlyExpense: expense, months, current, monthly, annualRate: 0.1 });
  return (
    <>
      <Result
        label="Sua reserva ideal"
        value={money(r.target)}
        color={tint('investido', r.target)}
        sub={r.missing === 0 ? 'Você já chegou lá.' : r.monthsToReach === null ? 'Defina um aporte para calcular o prazo.' : `Faltam ${money(r.missing)}: pronta em ${monthsText(r.monthsToReach)}`}
      />
      <Group>
        <Row first title="Cobertura hoje" value={`${r.coverageMonths.toFixed(1).replace('.', ',')} meses`} />
        <Row title="Progresso" value={formatPct(r.pct, 0)} />
      </Group>
      <Controls>
        <Slider label="Gasto mensal essencial" value={expense} onChange={setExpense} min={50_000} max={3_000_000} step={10_000} format={(v) => money(v)} />
        <Slider label="Meses de cobertura" value={months} onChange={setMonths} min={3} max={24} step={1} format={(v) => `${v} meses`} />
        <Slider label="Já guardado" value={current} onChange={setCurrent} min={0} max={20_000_000} step={50_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Aporte mensal" value={monthly} onChange={setMonthly} min={0} max={1_000_000} step={5_000} format={(v) => money(v)} />
      </Controls>
      <Txt variant="caption" tone="tertiary">Considera rendimento de 10% ao ano. Renda variável pede uma reserva maior.</Txt>
    </>
  );
}

function Independence() {
  const { money, axis, say, tint } = useMoney();
  const d = useDefaults();
  const [expense, setExpense] = useState(() => snap(d.expense || 500_000, 10_000, 50_000, 5_000_000));
  const [current, setCurrent] = useState(() => snap(d.invested, 500_000, 0, 200_000_000));
  const [monthly, setMonthly] = useState(() => snap(d.saved || 100_000, 10_000, 0, 3_000_000));
  const [rate, setRate] = useState(0.05);
  const r = sim.financialIndependence({ monthlyExpense: expense, current, monthly, annualRealRate: rate });
  const pts = thin(r.series);
  return (
    <>
      <Result
        label="Independência financeira em"
        value={r.months === null ? 'Fora de alcance' : r.months === 0 ? 'Agora mesmo' : monthsText(r.months)}
        color={tint('resultado', r.months === null ? -1 : 1)}
        sub={r.months === null ? 'Aumente o aporte ou reduza o gasto mensal.' : `Patrimônio necessário: ${money(r.target)}`}
      />
      <Card>
        <AreaChart
          points={pts.map((p) => ({ value: p.total, tick: ticker(r.series.length)(p.month), label: p.month === 0 ? 'hoje' : `em ${monthsText(p.month)}` }))}
          rest="last"
          format={(v) => money(v, { compact: true })}
          formatAxis={axis}
          summary={`Projeção do patrimônio de ${say(current)} até ${say(pts[pts.length - 1].total)}.`}
          maxTicks={6}
        />
      </Card>
      <Group>
        <Row first title="Caminho percorrido" value={formatPct(r.pct, 0)} />
        <Row title="Renda que você já teria" value={`${money(r.currentMonthlyIncome)}/mês`} valueColor={tint('receita', r.currentMonthlyIncome)} />
        <Row title="Quanto tempo o dinheiro dura" href="/simuladores/viver-de-renda" />
      </Group>
      <Controls>
        <Slider label="Gasto mensal desejado" value={expense} onChange={setExpense} min={50_000} max={5_000_000} step={10_000} format={(v) => money(v)} />
        <Slider label="Já investido" value={current} onChange={setCurrent} min={0} max={200_000_000} step={500_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Aporte mensal" value={monthly} onChange={setMonthly} min={0} max={3_000_000} step={10_000} format={(v) => money(v)} />
        <Slider label="Rentabilidade acima da inflação" value={rate} onChange={setRate} min={0.01} max={0.1} step={0.005} format={pctYear} />
      </Controls>
      <Txt variant="caption" tone="tertiary">Valores em dinheiro de hoje, com retirada de 4% ao ano. Essa regra nasceu de dados dos Estados Unidos: use como ponto de partida.</Txt>
    </>
  );
}

/** O gráfico vai até pouco depois de o dinheiro acabar, com este limite em meses. */
const CHART_MAX = 720;

function Drawdown() {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const d = useDefaults();
  const [monthly, setMonthly] = useState(() => snap(d.expense || 500_000, 10_000, 50_000, 5_000_000));
  const [rate, setRate] = useState(0.04);
  const [horizon, setHorizon] = useState(30);
  const annualInflation = useExpectedInflation(horizon);
  const rates = { annualRealRate: rate, annualInflation };
  // Abre no alvo, não em um valor qualquer: quanto juntar para os gastos de hoje durarem o prazo.
  const [principal, setPrincipal] = useState(() => snap((sim.capitalFor(monthly, horizon * 12, rates) ?? 0) + 500_000, 1_000_000, 1_000_000, 1_000_000_000));
  const weak = { ...rates, annualRealRate: Math.max(0, rate - 0.01) };
  const wanted = horizon * 12;
  const { months } = sim.drawdown({ principal, monthly, ...rates });
  const length = Math.min(CHART_MAX, months === null ? wanted : Math.max(24, Math.ceil((months * 1.1) / 12) * 12));
  const good = sim.drawdown({ principal, monthly, ...rates }, length);
  const bad = sim.drawdown({ principal, monthly, ...weak }, length);
  const idx = thin(good.series.map((_, i) => i));
  const lasts = (n: number | null) => (n === null ? 'Mais de 100 anos' : n === 0 ? 'Menos de 1 mês' : monthsText(n));
  const tens = (v: number) => Math.floor(v / 1_000) * 1_000; // é estimativa: sem centavos
  const enough = months === null || months >= wanted;
  const need = sim.capitalFor(monthly, wanted, rates) ?? 0;
  const forever = sim.capitalFor(monthly, null, rates);
  return (
    <>
      <Result
        label="Seu dinheiro dura"
        value={lasts(months)}
        color={tint('resultado', enough ? 1 : -1)}
        sub={enough ? `Cobre os ${years(horizon)} que você quer` : `Faltam ${money(Math.max(0, need - principal), { compact: true })} para durar ${years(horizon)}`}
      />
      <Card>
        <MultiLine
          series={[{ key: 'base', label: 'No rendimento escolhido', color: cat(0), values: idx.map((i) => good.series[i].balance) }, { key: 'menos', label: '1 ponto a menos', color: cat(1), values: idx.map((i) => bad.series[i].balance), dashed: true }]}
          ticks={idx.map(ticker(length))}
          formatAxis={axis}
          summary={`Começando com ${say(principal)} e tirando ${say(monthly)} por mês, o dinheiro dura: ${lasts(months)}. Rendendo 1 ponto a menos: ${lasts(bad.months)}.`}
          readout={(i, scrubbing) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">{scrubbing ? `Saldo em ${monthsText(idx[i])}` : 'Quanto dura, pelo ganho acima da inflação'}</Txt>
              <LegendItem line color={cat(0)} label={`Rendendo ${pctYear(rate)}`} value={scrubbing ? money(good.series[idx[i]].balance) : lasts(months)} />
              <LegendItem line color={cat(1)} label={`Rendendo ${pctYear(weak.annualRealRate)}`} value={scrubbing ? money(bad.series[idx[i]].balance) : lasts(bad.months)} />
            </View>
          )}
        />
      </Card>
      <Group title={`Para tirar ${money(monthly)} por mês`}>
        <Row first title={`Por ${years(horizon)}`} sub="Usando o principal até o fim" value={money(need, { compact: true })} />
        <Row title="Sem gastar o principal" sub="A renda não acaba" value={forever === null ? 'Não alcança' : money(forever, { compact: true })} />
      </Group>
      <Group title={`Com ${money(principal, { compact: true })} guardados`}>
        <Row first title={`Dá para tirar por ${years(horizon)}`} value={`${money(tens(sim.withdrawalFor(principal, wanted, rates)))}/mês`} />
        <Row title="Sem gastar o principal" value={`${money(tens(sim.withdrawalFor(principal, null, rates)))}/mês`} />
      </Group>
      <Controls>
        <Slider label="Quanto você terá guardado" value={principal} onChange={setPrincipal} min={1_000_000} max={1_000_000_000} step={1_000_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Retirada por mês" value={monthly} onChange={setMonthly} min={50_000} max={5_000_000} step={10_000} format={(v) => money(v)} />
        <Slider label="Rentabilidade acima da inflação" value={rate} onChange={setRate} min={0.01} max={0.1} step={0.005} format={pctYear} />
        <Slider label="Por quanto tempo" value={horizon} onChange={setHorizon} min={5} max={60} step={1} format={years} />
      </Controls>
      <Txt variant="caption" tone="tertiary">{`Valores em dinheiro de hoje, já sem 15% de imposto sobre o ganho. A retirada sobe com a inflação, prevista em ${pctYear(annualInflation)} pelo mercado. Sem taxas de corretora.`}</Txt>
    </>
  );
}

function Passive() {
  const { money, tint } = useMoney();
  const d = useDefaults();
  const [desired, setDesired] = useState(500_000);
  const [rate, setRate] = useState(0.08);
  const [current, setCurrent] = useState(() => snap(d.invested, 500_000, 0, 200_000_000));
  const [monthly, setMonthly] = useState(() => snap(d.saved || 100_000, 10_000, 0, 3_000_000));
  const r = sim.passiveIncome({ desiredMonthly: desired, annualRate: rate, current, monthly });
  return (
    <>
      <Result label={`Para receber ${money(desired)} por mês`} value={r.required === null ? 'Sem rendimento' : money(r.required)} color={tint('investido', r.required ?? 0)} sub={r.months === null ? 'Com esse aporte, a renda não é alcançada.' : r.months === 0 ? 'Seu patrimônio já gera essa renda.' : `Você chega lá em ${monthsText(r.months)}`} />
      <Group>
        <Row first title="Renda possível hoje" value={`${money(r.currentMonthly)}/mês`} valueColor={tint('receita', r.currentMonthly)} />
        <Row title="Caminho percorrido" value={formatPct(r.pct, 0)} />
      </Group>
      <Controls>
        <Slider label="Renda mensal desejada" value={desired} onChange={setDesired} min={50_000} max={5_000_000} step={50_000} format={(v) => money(v)} />
        <Slider label="Rendimento" value={rate} onChange={setRate} min={0.01} max={0.15} step={0.005} format={pctYear} />
        <Slider label="Já investido" value={current} onChange={setCurrent} min={0} max={200_000_000} step={500_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Aporte mensal" value={monthly} onChange={setMonthly} min={0} max={3_000_000} step={10_000} format={(v) => money(v)} />
      </Controls>
    </>
  );
}

function Loan() {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const [principal, setPrincipal] = useState(20_000_000);
  const [rate, setRate] = useState(0.0085);
  const [horizon, setHorizon] = useState(20);
  const [view, setView] = useState<'price' | 'sac'>('sac');
  const r = sim.loan({ principal, monthlyRate: rate, months: horizon * 12 });
  const cur = r[view];
  const best = r.sac.totalInterest <= r.price.totalInterest;
  const idx = thin(r.price.schedule.map((_, i) => i));
  return (
    <>
      <Segmented label="Sistema" value={view} onChange={setView} options={[{ value: 'sac', label: 'SAC' }, { value: 'price', label: 'Price' }]} />
      <Result
        label={view === 'price' ? 'Parcela fixa' : 'Primeira parcela'}
        value={money(cur.firstPayment)}
        color={tint('divida', cur.firstPayment)}
        sub={view === 'price' ? `${horizon * 12} parcelas iguais` : `Diminui até ${money(cur.lastPayment)} na última`}
      />
      <Card>
        <MultiLine
          series={[{ key: 'sac', label: 'SAC', color: cat(2), values: idx.map((i) => r.sac.schedule[i].payment), dashed: view !== 'sac' }, { key: 'price', label: 'Price', color: cat(1), values: idx.map((i) => r.price.schedule[i].payment), dashed: view !== 'price' }]}
          ticks={idx.map(ticker(horizon * 12))}
          formatAxis={axis}
          summary={`Parcela na Price: ${say(r.price.firstPayment)}. No SAC: de ${say(r.sac.firstPayment)} a ${say(r.sac.lastPayment)}.`}
          readout={(i) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">Parcela {r.price.schedule[idx[i]].number}</Txt>
              <LegendItem line color={cat(2)} label="SAC" value={money(r.sac.schedule[idx[i]].payment)} />
              <LegendItem line color={cat(1)} label="Price" value={money(r.price.schedule[idx[i]].payment)} />
            </View>
          )}
        />
      </Card>
      <Group title="Custo total">
        <Row first title="Juros no SAC" value={money(r.sac.totalInterest)} valueColor={tint('despesa', r.sac.totalInterest)} />
        <Row title="Juros na Price" value={money(r.price.totalInterest)} valueColor={tint('despesa', r.price.totalInterest)} />
        <Row title="Diferença" sub={best ? 'O SAC custa menos, mas começa mais caro' : undefined} value={money(Math.abs(r.price.totalInterest - r.sac.totalInterest))} />
      </Group>
      <Controls>
        <Slider label="Valor financiado" value={principal} onChange={setPrincipal} min={500_000} max={150_000_000} step={500_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Juros" value={rate} onChange={setRate} min={0.001} max={0.06} step={0.0005} format={(v) => `${formatPct(v, 2)} a.m.`} />
        <Slider label="Prazo" value={horizon} onChange={setHorizon} min={1} max={35} step={1} format={years} />
      </Controls>
      <Txt variant="caption" tone="tertiary">Sem seguros, tarifas nem correção do saldo.</Txt>
    </>
  );
}

function Payoff() {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const debts = useFinance((s) => s.debts).filter((x) => x.balance > 0);
  const [extra, setExtra] = useState(30_000);
  if (!debts.length) {
    return <EmptyState icon="hand-coins" title="Nenhuma dívida registrada" body="Cadastre suas dívidas para comparar as estratégias de quitação." action="Adicionar dívida" onAction={() => router.push('/nova/divida')} />;
  }
  const r = sim.payoffStrategies({ debts: debts.map((x) => ({ name: x.name, balance: x.balance, monthlyRate: x.monthlyRate, minPayment: x.monthlyPayment })), extra });
  const n = Math.max(r.avalanche.series.length, r.snowball.series.length);
  const idx = thin(Array.from({ length: n }, (_, i) => i));
  const at = (s: { balance: number }[], i: number) => s[Math.min(i, s.length - 1)].balance;
  const plan = r.avalanche;
  const single = debts.length === 1;
  return (
    <>
      <Result
        label="Livre das dívidas em"
        value={plan.months === null ? 'Sem previsão' : monthsText(plan.months)}
        color={tint('resultado', plan.months === null ? -1 : 1)}
        sub={plan.months === null ? 'As parcelas não vencem os juros. Aumente o valor extra.' : `Pagando ${money(plan.totalInterest ?? 0)} de juros`}
        tag={r.savings !== null && r.savings > 0 ? <Tag tone="positive" label={`A avalanche economiza ${money(r.savings)}`} style={{ marginTop: 6 }} /> : undefined}
      />
      <Controls>
        <Slider label="Extra por mês" value={extra} onChange={setExtra} min={0} max={1_000_000} step={5_000} format={(v) => money(v)} />
      </Controls>
      <Card>
        <MultiLine
          series={[{ key: 'a', label: 'Avalanche', color: cat(0), values: idx.map((i) => at(r.avalanche.series, i)) }, ...(single ? [] : [{ key: 's', label: 'Bola de neve', color: cat(4), values: idx.map((i) => at(r.snowball.series, i)), dashed: true }])]}
          ticks={idx.map(ticker(n))}
          formatAxis={axis}
          summary={`Saldo devedor ao longo do tempo, a partir de ${say(r.avalanche.series[0].balance)}.`}
          readout={(i) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">Saldo devedor em {monthsText(idx[i])}</Txt>
              <LegendItem line color={cat(0)} label={single ? debts[0].name : 'Avalanche'} value={money(at(r.avalanche.series, idx[i]))} />
              {single ? null : <LegendItem line color={cat(4)} label="Bola de neve" value={money(at(r.snowball.series, idx[i]))} />}
            </View>
          )}
        />
      </Card>
      {single ? <Txt variant="caption" tone="tertiary">Com duas ou mais dívidas, o app compara a avalanche (juro mais alto primeiro) com a bola de neve (menor saldo primeiro).</Txt> : (
        <>
      <Group title="Avalanche: juro mais alto primeiro">
        {r.avalanche.order.map((o, i) => <Row key={o.name} first={i === 0} title={`${i + 1}. ${o.name}`} value={`em ${monthsText(o.month)}`} />)}
      </Group>
      <Group title="Bola de neve: menor saldo primeiro">
        {r.snowball.order.map((o, i) => <Row key={o.name} first={i === 0} title={`${i + 1}. ${o.name}`} value={`em ${monthsText(o.month)}`} />)}
      </Group>
        </>
      )}
    </>
  );
}

/** Começa no que um CDB de 100% do CDI deve render, já sem imposto, e fica no que a pessoa escolher. */
function useNetYield(years: number): [number, (v: number) => void] {
  const rates = useFinance((s) => s.rates);
  const [own, setOwn] = useState<number>();
  return [own ?? Math.round(expectedNetYield(rates, useToday(), years * 12) * 200) / 200, setOwn];
}
/** Média por ano que o mercado espera, segundo o Boletim Focus. */
function useExpectedInflation(years: number): number {
  const rates = useFinance((s) => s.rates);
  return Math.round(expectedInflation(rates, useToday(), years * 12) * 400) / 400;
}

function Inflation() {
  const { cat } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const [amount, setAmount] = useState(1_000_000);
  const [horizon, setHorizon] = useState(10);
  const expected = useExpectedInflation(horizon);
  const [own, setRate] = useState<number>();
  const rate = own ?? expected;
  const r = sim.inflation({ amount, annualRate: rate, years: horizon });
  return (
    <>
      <Result label={`${money(amount)} parados por ${years(horizon)}`} value={money(r.purchasingPower)} color={tint('despesa', r.loss)} sub={`em poder de compra. Uma perda de ${money(r.loss)}`} />
      <Card>
        <MultiLine
          series={[{ key: 'custo', label: 'Preço das mesmas coisas', color: cat(3), values: r.series.map((x) => x.futureCost) }, { key: 'poder', label: 'Poder de compra', color: cat(2), values: r.series.map((x) => x.purchasingPower) }]}
          ticks={r.series.map((x) => (x.year === 0 ? 'hoje' : `${x.year}a`))}
          formatAxis={axis}
          summary={`O que custa ${say(amount)} hoje custará ${say(r.futureCost)} em ${years(horizon)}.`}
          readout={(i) => (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">{i === 0 ? 'Hoje' : `Em ${years(i)}`}</Txt>
              <LegendItem line color={cat(3)} label="Preço das mesmas coisas" value={money(r.series[i].futureCost)} />
              <LegendItem line color={cat(2)} label="Poder de compra" value={money(r.series[i].purchasingPower)} />
            </View>
          )}
        />
      </Card>
      <Controls>
        <Slider label="Valor hoje" value={amount} onChange={setAmount} min={10_000} max={20_000_000} step={10_000} format={(v) => money(v, { compact: true })} />
        <Slider label="Inflação" value={rate} onChange={setRate} min={0.01} max={0.15} step={0.005} format={pctYear} />
        <Slider label="Tempo" value={horizon} onChange={setHorizon} min={1} max={40} step={1} format={years} />
      </Controls>
    </>
  );
}
