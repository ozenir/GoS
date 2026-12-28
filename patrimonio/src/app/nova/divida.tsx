import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useFinance, type DebtKind } from '@/core';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { AmountInput, MoneyField, NumberField, parseIntSafe, parsePct, SelectField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { DEBT_KIND, options } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';

export default function NovaDivida() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useFinance((s) => s.debts.find((a) => a.id === id));
  const add = useFinance((s) => s.addDebt);
  const update = useFinance((s) => s.updateDebt);
  const remove = useFinance((s) => s.removeDebt);
  const [balance, setBalance] = useState(existing?.balance ?? 0);
  const [kind, setKind] = useState<DebtKind>(existing?.kind ?? 'financiamento');
  const [name, setName] = useState(existing?.name ?? '');
  const [payment, setPayment] = useState(existing?.monthlyPayment ?? 0);
  const [rate, setRate] = useState(existing ? String(Number((existing.monthlyRate * 100).toFixed(3))).replace('.', ',') : '');
  const [left, setLeft] = useState(existing ? String(existing.remainingInstallments) : '');
  const [due, setDue] = useState(String(existing?.dueDay ?? 10));
  const save = () => {
    if (payment <= 0) throw new Error('Informe o valor da parcela.');
    if (parseIntSafe(left) < 1) throw new Error('Informe quantas parcelas faltam.');
    const data = { name: name.trim() || DEBT_KIND[kind], kind, balance, monthlyPayment: payment, monthlyRate: parsePct(rate), remainingInstallments: parseIntSafe(left), dueDay: Number(due) };
    if (existing) update(existing.id, data);
    else add(data);
    haptic.success();
    toast(existing ? 'Dívida atualizada' : 'Dívida adicionada');
    goBack();
  };
  return (
    <ModalScreen
      title={existing ? 'Editar dívida' : 'Nova dívida'}
      onSave={save}
      canSave={balance > 0}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Remover dívida" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.name}?`, confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Dívida removida'); goBack(); }
        }} />
      ) : undefined}>
      <AmountInput label="Saldo devedor" value={balance} onChange={setBalance} autoFocus={!existing} />
      <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -24 }}>Quanto falta pagar</Txt>
      <Group>
        <SelectField first label="Tipo" value={kind} onChange={(v) => setKind(v as DebtKind)} options={options(DEBT_KIND)} />
        <TextField label="Nome" value={name} onChange={setName} placeholder={DEBT_KIND[kind]} maxLength={60} returnKeyType="done" />
        <MoneyField label="Parcela mensal" value={payment} onChange={setPayment} />
        <NumberField label="Juros" suffix="% ao mês" value={rate} onChange={setRate} placeholder="0,00" />
        <TextField label="Parcelas restantes" value={left} onChange={(t) => setLeft(t.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="Ex.: 48" />
        <SelectField label="Vencimento" value={due} onChange={setDue} options={Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Dia ${i + 1}` }))} />
      </Group>
    </ModalScreen>
  );
}
