import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { ASSET_CLASS_LABELS, estimatedTax, formatDate, formatMonth, formatPct, institutionById, portfolioSummary, useFinance, useInvestments, useToday, yieldOf } from '@/core';
import { AreaChart } from '@/ui/charts';
import { EmptyState, InlineError, Tag } from '@/ui/components/Bits';
import { Button, IconButton } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { AmountInput } from '@/ui/components/Form';
import { Row } from '@/ui/components/Rows';
import { goBack, Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { AccountChips } from '@/ui/domain/AccountChips';
import { BankBadge } from '@/ui/domain/Bank';
import { LIQUIDITY, signedPct } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { font, space } from '@/ui/theme';

export default function Investimento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const x = useInvestments().find((i) => i.id === id);
  const rates = useFinance((s) => s.rates);
  const { money, axis, say } = useMoney();
  const [adding, setAdding] = useState<'aporte' | 'resgate' | null>(null);
  if (!x) return <Screen title="Investimento"><EmptyState icon="chart-line" title="Investimento não encontrado" body="Ele pode ter sido removido." action="Voltar" onAction={goBack} /></Screen>;
  const gain = x.currentValue - x.invested;
  const pct = x.invested > 0 ? gain / x.invested : 0;
  const last = x.history.slice(-12);
  const matured = x.maturity !== undefined && x.maturity < today;
  const contract = yieldOf(x);
  const p = portfolioSummary([x], rates, today);
  const tax = x.taxes > 0 ? null : estimatedTax(x, today);
  const net = x.currentValue - (tax?.amount ?? x.taxes);
  const edit = () => router.push({ pathname: '/nova/investimento', params: { id: x.id } });
  return (
    <Screen title={x.name} right={<IconButton icon="pencil" label="Editar investimento" onPress={edit} />} footer={<View style={{ flexDirection: 'row', gap: space.md }}><Button kind="secondary" label="Resgatar" style={{ flex: 1 }} onPress={() => setAdding('resgate')} /><Button label="Aportar" icon="plus" style={{ flex: 1.4 }} onPress={() => setAdding('aporte')} /></View>}>
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <BankBadge institutionId={x.institutionId} />
          <View style={{ flex: 1 }}>
            <Txt variant="callout" style={{ fontFamily: font.semibold }}>{ASSET_CLASS_LABELS[x.assetClass]}</Txt>
            <Txt variant="sub" tone="secondary">{institutionById(x.institutionId).name}</Txt>
          </View>
          {matured ? <Tag label="Venceu" tone="warning" icon="clock" /> : null}
        </View>
        <Money value={x.currentValue} variant="hero" />
        <Txt variant="callout" tone={gain >= 0 ? 'positive' : 'negative'} style={{ fontFamily: font.semibold }}>{money(gain, { signed: true })} ({signedPct(pct)})</Txt>
      </View>

      {last.length > 1 ? (
        <Card>
          <Txt variant="title2" accessibilityRole="header" style={{ marginBottom: space.sm }}>Valor em {last.length} meses</Txt>
          <AreaChart
            points={last.map((h) => ({ value: h.month === today.slice(0, 7) ? x.currentValue : h.value, tick: formatMonth(h.month).slice(0, 3), label: formatMonth(h.month) }))}
            zero={false}
            rest="last"
            format={(v) => money(v, { compact: true })}
            formatAxis={axis}
            summary={`Valor de ${say(last[0].value)} para ${say(x.currentValue)}.`}
          />
        </Card>
      ) : null}

      {p.since ? (
        <Group>
          <Row first title={`Rendeu ${p.span}`} value={signedPct(p.returnYear)} />
          <Row title="CDI nos mesmos dias" value={signedPct(p.cdiYear)} />
          <Row title="Inflação (IPCA)" value={signedPct(p.ipcaYear)} />
          <Row title={p.realReturnYear < 0 ? 'Abaixo da inflação' : 'Acima da inflação'} value={signedPct(p.realReturnYear)} />
        </Group>
      ) : null}

      <Group>
        <Row first title="Valor aplicado" value={money(x.invested)} />
        <Row title={tax ? `Imposto se resgatar hoje (IR ${formatPct(tax.rate)})` : 'Impostos e taxas'} value={money(tax?.amount ?? x.taxes)} />
        <Row title="Valor líquido estimado" value={money(net)} />
        <Row title="Aplicado em" value={formatDate(x.startDate, 'curta')} />
        {x.rateLabel ? <Row title="Taxa contratada" value={x.rateLabel} /> : null}
        {x.maturity ? <Row title="Vencimento" value={formatDate(x.maturity, 'curta')} /> : null}
        <Row title="Liquidez" value={LIQUIDITY[x.liquidity]} />
      </Group>
      <Button kind="secondary" icon="refresh-cw" label="Atualizar valor" onPress={edit} />
      <Txt variant="caption" tone="tertiary" align="center">{contract ? `${matured ? 'Parou de render no vencimento. ' : ''}Calculado pela taxa contratada, com os dados do Banco Central até ${formatDate(rates.asOf, 'curta')}. O valor do banco pode variar alguns centavos.` : 'O valor é informado por você. Atualize quando quiser para manter a rentabilidade em dia.'}</Txt>
      <Sheet visible={adding !== null} onClose={() => setAdding(null)} title={adding === 'resgate' ? 'Resgatar' : 'Novo aporte'}>
        {adding ? <Contribute key={adding} id={x.id} out={adding === 'resgate'} onDone={() => setAdding(null)} /> : <View style={{ height: 320 }} />}
      </Sheet>
    </Screen>
  );
}

function Contribute({ id, out, onDone }: { id: string; /** Resgate. */ out: boolean; onDone: () => void }) {
  const contribute = useFinance((s) => (out ? s.withdrawFromInvestment : s.contributeToInvestment));
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const [amount, setAmount] = useState(0);
  const [account, setAccount] = useState<string | undefined>(accounts[0]?.id);
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: space.xl }}>
      <AmountInput value={amount} onChange={setAmount} autoFocus label={out ? 'Valor do resgate' : 'Valor do aporte'} />
      <AccountChips label={out ? 'Vai para' : 'Sai de'} value={account} onChange={setAccount} />
      <InlineError message={error} />
      <Button
        label={out ? 'Resgatar' : 'Aportar'}
        disabled={amount <= 0 || !account}
        onPress={() => {
          try {
            contribute(id, amount, account!);
            haptic.success();
            onDone();
            toast(out ? 'Resgate registrado' : 'Aporte registrado');
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      />
    </View>
  );
}
