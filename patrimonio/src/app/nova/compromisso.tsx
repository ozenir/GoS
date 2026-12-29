import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useFinance, useToday, type Recurrence, type ScheduledItem } from '@/core';
import { Segmented } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { DateField } from '@/ui/components/Dates';
import { AmountInput, SelectField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { options, RECURRENCE, SCHEDULED } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';

export default function NovoCompromisso() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = useToday();
  const existing = useFinance((s) => s.scheduled.find((a) => a.id === id));
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const add = useFinance((s) => s.addScheduled);
  const update = useFinance((s) => s.updateScheduled);
  const remove = useFinance((s) => s.removeScheduled);
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [type, setType] = useState<ScheduledItem['type']>(existing?.type ?? 'pagar');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [date, setDate] = useState(existing?.date ?? today);
  const [recurrence, setRecurrence] = useState<Recurrence>(existing?.recurrence ?? 'mensal');
  const [account, setAccount] = useState(existing?.accountId ?? accounts[0]?.id ?? '');
  const save = () => {
    if (!title.trim()) throw new Error('Dê um nome ao compromisso.');
    const data = { title: title.trim(), type, amount, date, recurrence, accountId: account || undefined };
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
        <Button kind="danger" icon="trash-2" label="Remover compromisso" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.title}?`, message: existing.recurrence !== 'nenhuma' ? 'Todas as próximas ocorrências saem do calendário.' : undefined, confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Compromisso removido'); goBack(); }
        }} />
      ) : undefined}>
      <Segmented label="Tipo" value={type} onChange={setType} options={(Object.keys(SCHEDULED) as ScheduledItem['type'][]).map((k) => ({ value: k, label: SCHEDULED[k].label }))} />
      <AmountInput value={amount} onChange={setAmount} autoFocus={!existing} />
      <Group>
        <TextField first label="Nome" value={title} onChange={setTitle} placeholder="Ex.: Aluguel" maxLength={60} returnKeyType="done" />
        <DateField label="Data" quick="futuro" value={date} onChange={(d) => d && setDate(d)} />
        <SelectField label="Repetição" value={recurrence} onChange={(v) => setRecurrence(v as Recurrence)} options={options(RECURRENCE)} />
        <SelectField label="Conta" value={account} onChange={setAccount} options={[{ value: '', label: 'Nenhuma' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))]} />
      </Group>
    </ModalScreen>
  );
}
