import { useState } from 'react';
import { Keyboard, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { scheduledCategory, useCategory, useFinance, useToday, type Recurrence, type ScheduledItem } from '@/core';
import { Segmented } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { toast } from '@/ui/components/Feedback';
import { DateField } from '@/ui/components/Dates';
import { AmountInput, FieldShell, SelectField, TextField } from '@/ui/components/Form';
import { CategoryTile, Icon } from '@/ui/components/Icon';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { CategorySheet } from '@/ui/domain/CategoryPicker';
import { NO_INVESTMENT, removeScheduled } from '@/ui/domain/events';
import { options, RECURRENCE, SCHEDULED } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';
import { useTheme } from '@/ui/theme';

export default function NovoCompromisso() {
  const { id, dia } = useLocalSearchParams<{ id?: string; dia?: string }>();
  const { c } = useTheme();
  const today = useToday();
  const existing = useFinance((s) => s.scheduled.find((a) => a.id === id));
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const add = useFinance((s) => s.addScheduled);
  const update = useFinance((s) => s.updateScheduled);
  const rules = useFinance((s) => s.rules);
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [type, setType] = useState<ScheduledItem['type']>(existing?.type ?? 'pagar');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [date, setDate] = useState(existing?.date ?? today);
  const [recurrence, setRecurrence] = useState<Recurrence>(existing?.recurrence ?? 'mensal');
  const [account, setAccount] = useState(existing?.accountId ?? accounts[0]?.id ?? '');
  // Sem escolha, mostra a que o nome sugere, que é a que será usada.
  const [chosen, setChosen] = useState(existing?.categoryId);
  const [picking, setPicking] = useState(false);
  const category = useCategory(scheduledCategory({ title, type, categoryId: chosen }, rules));
  const save = () => {
    if (!title.trim()) throw new Error('Dê um nome ao compromisso.');
    const data = { title: title.trim(), type, amount, date, recurrence, accountId: account || undefined, categoryId: category.id === chosen ? chosen : undefined };
    if (existing) update(existing.id, data);
    else add(data);
    haptic.success();
    toast(existing ? 'Compromisso atualizado' : 'Compromisso agendado');
    goBack();
  };
  return (
    <ModalScreen
      title={existing ? 'Editar compromisso' : 'Novo compromisso'}
      onSave={save}
      canSave={amount > 0}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Excluir compromisso" onPress={async () => { if (await removeScheduled(existing, dia)) goBack(); }} />
      ) : undefined}>
      <Segmented label="Tipo" value={type} onChange={setType} options={(Object.keys(SCHEDULED) as ScheduledItem['type'][]).map((k) => ({ value: k, label: SCHEDULED[k].label }))} />
      <AmountInput value={amount} onChange={setAmount} autoFocus={!existing} />
      <Group>
        <TextField first label="Nome" value={title} onChange={setTitle} placeholder="Ex.: Aluguel" maxLength={60} returnKeyType="done" />
        {type === 'aplicacao' ? null : (
          <FieldShell label="Categoria" a11y={`Categoria: ${category.name}`} onPress={() => { Keyboard.dismiss(); setPicking(true); }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
              <CategoryTile categoryId={category.id} size={26} />
              <Txt variant="body" align="right" style={{ flexShrink: 1 }}>{category.name}</Txt>
              <Icon name="chevron-down" size={17} color={c.textTertiary} />
            </View>
          </FieldShell>
        )}
        <DateField label="Data" quick="futuro" value={date} onChange={(d) => d && setDate(d)} />
        <SelectField label="Repetição" value={recurrence} onChange={(v) => setRecurrence(v as Recurrence)} options={options(RECURRENCE)} />
        <SelectField label="Conta" value={account} onChange={setAccount} options={[{ value: '', label: 'Nenhuma' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))]} />
      </Group>
      <CategorySheet visible={picking} onClose={() => setPicking(false)} kind={type === 'receber' ? 'receita' : 'despesa'} value={category.id} without={NO_INVESTMENT} onPick={(x) => { setChosen(x); setPicking(false); }} />
    </ModalScreen>
  );
}
