import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { formatDate, formatMonth, formatPct, useFinance, useGoals } from '@/core';
import { Gauge } from '@/ui/charts';
import { EmptyState, InlineError, Notice, Tag } from '@/ui/components/Bits';
import { Button, IconButton } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { AmountInput } from '@/ui/components/Form';
import { ColorIcon } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { goBack, Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { GOAL_KIND, monthsText } from '@/ui/domain/format';
import { goalStatus } from '@/ui/domain/Goal';
import { NeedText } from '@/ui/domain/GoalParts';
import { GoalProjectionView } from '@/ui/domain/GoalProjection';
import { InvestmentFlow } from '@/ui/domain/InvestmentFlow';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { space, useTheme } from '@/ui/theme';

export default function Meta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const g = useGoals().find((x) => x.goal.id === id);
  const { cat } = useTheme();
  const { money, tint } = useMoney();
  const [adding, setAdding] = useState(false);
  if (!g) return <Screen title="Meta"><EmptyState icon="flag" title="Meta não encontrada" body="Ela pode ter sido removida." action="Voltar" onAction={goBack} /></Screen>;
  const k = GOAL_KIND[g.goal.kind];
  const st = goalStatus(g);
  const done = g.pct >= 1;
  return (
    <Screen
      title={g.goal.name}
      right={<IconButton icon="pencil" label="Editar meta" onPress={() => router.push({ pathname: '/nova/meta', params: { id: g.goal.id } })} />}
      footer={done ? undefined : <Button label="Adicionar aporte" icon="plus" onPress={() => setAdding(true)} />}>
      <View style={{ alignItems: 'center', gap: space.lg, paddingTop: space.md }}>
        <Gauge full value={g.pct} size={228} thickness={20} label={`${formatPct(g.pct, 0)} da meta concluída`} color={cat(k.slot)}>
          <ColorIcon name={k.icon} size={34} color={cat(k.slot)} />
          <Txt variant="largeTitle" color={tint(done ? 'resultado' : 'investido', g.pct)} style={{ marginTop: 4 }}>{formatPct(g.pct, 0)}</Txt>
          <View style={{ width: 150 }}><Money value={g.goal.saved} variant="sub" tone="secondary" align="center" /></View>
        </Gauge>
        <View><Tag label={st.label} tone={st.tone} /></View>
      </View>
      {!done && !g.onTrack ? <Notice tone="warning" icon="clock">{g.monthsLeft > 0 ? <NeedText g={g} /> : 'O prazo terminou. Edite a meta e escolha uma nova data.'}</Notice> : null}
      {done ? null : <GoalProjectionView g={g} />}
      <Group title="Detalhes">
        <Row first title="Valor desejado" sub="A preços de hoje" value={money(g.goal.target)} />
        <Row title="Acumulado" sub={g.investment ? `Valor de hoje de ${g.investment.name}` : undefined} value={money(g.goal.saved)} valueColor={tint('investido', g.goal.saved)} />
        <Row title="Falta" value={money(Math.max(0, g.goal.target - g.goal.saved))} />
        <Row title="Prazo" value={formatDate(g.goal.deadline, 'curta')} sub={done ? undefined : g.monthsLeft > 0 ? `Faltam ${monthsText(g.monthsLeft)}` : 'Prazo encerrado'} />
        {done ? null : (
          <>
            <Row title="Aporte necessário" value={`${money(g.requiredMonthly)}/mês`} />
            <Row title="Seu aporte" value={`${money(g.goal.monthlyContribution)}/mês`} valueColor={tint(g.onTrack ? 'resultado' : 'uso', g.onTrack ? g.goal.monthlyContribution : 0.9)} sub={g.goal.later ? `Pelo seu plano, ${money(g.goal.later.monthly)} a partir de ${formatMonth(g.goal.later.from.slice(0, 7))}` : undefined} />
            <Row title="Previsão" value={g.projectedDate ? formatDate(g.projectedDate, 'curta').slice(3) : 'Sem previsão'} sub={g.projectedDate ? 'Quando seu dinheiro alcança o preço da meta' : g.goal.monthlyContribution > 0 ? 'Neste ritmo, o dinheiro não alcança o preço' : 'Defina um aporte mensal para calcular'} />
          </>
        )}
      </Group>
      <Sheet visible={adding} onClose={() => setAdding(false)} title={g.investment ? `Aporte em ${g.investment.name}` : 'Quanto você guardou?'}>
        {adding && g.investment ? <InvestmentFlow id={g.investment.id} suggested={g.goal.monthlyContribution} onDone={() => setAdding(false)} /> : adding ? <Contribute id={g.goal.id} suggested={g.goal.monthlyContribution} onDone={() => setAdding(false)} /> : <View style={{ height: 240 }} />}
      </Sheet>
    </Screen>
  );
}

function Contribute({ id, suggested, onDone }: { id: string; suggested: number; onDone: () => void }) {
  const contribute = useFinance((s) => s.contributeToGoal);
  const [amount, setAmount] = useState(suggested);
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: space.md }}>
      <AmountInput value={amount} onChange={setAmount} autoFocus label="Valor do aporte" />
      <InlineError message={error} />
      <Button
        label="Registrar aporte"
        disabled={amount <= 0}
        onPress={() => {
          try {
            contribute(id, amount);
            haptic.success();
            toast('Aporte registrado');
            onDone();
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      />
      <Txt variant="caption" tone="tertiary" align="center">Atualiza o progresso da meta. Não movimenta suas contas.</Txt>
    </View>
  );
}
