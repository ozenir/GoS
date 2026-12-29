import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { goalPlan, goalProgress, useFinance, useToday, type GoalKind, type GoalPrice } from '@/core';
import { Chip, Notice, Segmented } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { DateField } from '@/ui/components/Dates';
import { AmountInput, MoneyField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { GOAL_KIND } from '@/ui/domain/format';
import { NeedText, PRICE_HINT, PRICE_OPTIONS } from '@/ui/domain/GoalProjection';
import { haptic } from '@/ui/haptics';
import { space } from '@/ui/theme';

export default function NovaMeta() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = useToday();
  const existing = useFinance((s) => s.goals.find((a) => a.id === id));
  const add = useFinance((s) => s.addGoal);
  const update = useFinance((s) => s.updateGoal);
  const remove = useFinance((s) => s.removeGoal);
  const [target, setTarget] = useState(existing?.target ?? 0);
  const [kind, setKind] = useState<GoalKind>(existing?.kind ?? 'reserva');
  const [name, setName] = useState(existing?.name ?? '');
  const [saved, setSaved] = useState(existing?.saved ?? 0);
  const [deadline, setDeadline] = useState(existing?.deadline ?? `${Number(today.slice(0, 4)) + 1}${today.slice(4, 8)}${today.slice(8) === '29' ? '28' : today.slice(8)}`);
  const [monthly, setMonthly] = useState(existing?.monthlyContribution ?? 0);
  // Sem escolha da pessoa, o comportamento do preço acompanha o tipo da meta.
  const [picked, setPicked] = useState<GoalPrice | undefined>(existing?.plan?.price);
  const base = goalPlan({ kind, plan: existing?.plan });
  const price = picked ?? base.price;
  const plan = { ...base, price };
  const g = goalProgress({ id: 'rascunho', name, kind, target, saved, deadline, monthlyContribution: monthly, createdAt: today, plan }, today);

  const save = () => {
    if (target <= 0) throw new Error('Informe o valor da meta.');
    const data = { name: name.trim() || GOAL_KIND[kind].label, kind, target, saved, deadline, monthlyContribution: monthly, plan: picked ? plan : undefined };
    if (existing) update(existing.id, data);
    else add(data);
    haptic.success();
    toast(existing ? 'Meta atualizada' : 'Meta criada');
    goBack();
  };

  return (
    <ModalScreen
      title={existing ? 'Editar meta' : 'Nova meta'}
      onSave={save}
      canSave={target > 0}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Remover meta" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.name}?`, confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Meta removida'); goBack(); }
        }} />
      ) : undefined}>
      <AmountInput label="Valor desejado" value={target} onChange={setTarget} autoFocus={!existing} />
      <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -24 }}>Quanto custa hoje</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {(Object.keys(GOAL_KIND) as GoalKind[]).map((k) => <Chip key={k} label={GOAL_KIND[k].label} icon={GOAL_KIND[k].icon} selected={kind === k} onPress={() => setKind(k)} />)}
      </View>
      <Group>
        <TextField first label="Nome" value={name} onChange={setName} placeholder={GOAL_KIND[kind].label} maxLength={40} returnKeyType="done" />
        <MoneyField label="Já guardado" value={saved} onChange={setSaved} />
        <DateField label="Prazo" quick="prazo" value={deadline} min={today} onChange={(d) => d && setDeadline(d)} />
        <MoneyField label="Aporte mensal" value={monthly} onChange={setMonthly} />
      </Group>
      <View style={{ gap: space.sm }}>
        <Txt variant="callout" tone="secondary" style={{ marginLeft: space.xs }}>Preço até o prazo</Txt>
        <Segmented label="Preço até o prazo" value={price} onChange={setPicked} options={PRICE_OPTIONS} />
        <Txt variant="caption" tone="secondary" style={{ marginHorizontal: space.xs }}>{PRICE_HINT[price]}</Txt>
      </View>
      {target > 0 && g.requiredMonthly > monthly ? (
        <View style={{ gap: space.md }}>
          <Notice icon="calculator"><NeedText g={g} plain /></Notice>
          <Button small kind="secondary" label="Usar esse aporte" onPress={() => setMonthly(g.requiredMonthly)} style={{ alignSelf: 'center' }} />
        </View>
      ) : null}
    </ModalScreen>
  );
}
