import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { INSTITUTIONS, useAccountBalances, useFinance, type AccountKind } from '@/core';
import { Segmented } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { AmountInput, SelectField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { ACCOUNT_KIND, options } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';

export default function NovaConta() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useFinance((s) => s.accounts.find((a) => a.id === id));
  const balance = useAccountBalances()[id ?? ''] ?? 0;
  const add = useFinance((s) => s.addAccount);
  const update = useFinance((s) => s.updateAccount);
  const remove = useFinance((s) => s.removeAccount);
  const moves = useFinance((s) => s.transactions.filter((t) => t.accountId === id || t.toAccountId === id).length);
  const [name, setName] = useState(existing?.name ?? '');
  const [bank, setBank] = useState<string | undefined>(existing?.institutionId);
  const [kind, setKind] = useState<AccountKind>(existing?.kind ?? 'corrente');
  const [amount, setAmount] = useState(Math.abs(balance));
  const [sign, setSign] = useState<'pos' | 'neg'>(balance < 0 ? 'neg' : 'pos');
  const value = sign === 'neg' ? -amount : amount;

  const save = () => {
    const institutionId = kind === 'dinheiro' ? 'outra' : bank;
    if (!institutionId) throw new Error('Escolha a instituição.');
    const label = name.trim() || (kind === 'dinheiro' ? 'Carteira' : INSTITUTIONS.find((x) => x.id === institutionId)!.name);
    // O saldo digitado é o de hoje: a abertura absorve a diferença, sem criar movimentações falsas.
    if (existing) update(existing.id, { name: label, institutionId, kind, openingBalance: existing.openingBalance + (value - balance) });
    else add({ name: label, institutionId, kind, openingBalance: value });
    haptic.success();
    toast(existing ? 'Conta atualizada' : 'Conta adicionada');
    goBack();
  };

  return (
    <ModalScreen
      title={existing ? 'Editar conta' : 'Nova conta'}
      onSave={save}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Remover conta" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.name}?`, message: moves ? 'A conta sai da lista, mas o histórico de movimentações é mantido.' : undefined, confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Conta removida'); goBack(); }
        }} />
      ) : undefined}>
      <AmountInput label="Saldo de hoje" value={amount} onChange={setAmount} autoFocus={!existing} />
      <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -24 }}>Saldo de hoje</Txt>
      <Segmented label="Situação" value={sign} onChange={setSign} options={[{ value: 'pos', label: 'Tenho esse valor' }, { value: 'neg', label: 'Está negativa' }]} />
      <Group>
        <SelectField first label="Tipo" value={kind} onChange={(v) => setKind(v as AccountKind)} options={options(ACCOUNT_KIND)} />
        {kind === 'dinheiro' ? null : <SelectField label="Instituição" value={bank} onChange={setBank} options={INSTITUTIONS.map((x) => ({ value: x.id, label: x.name }))} />}
        <TextField label="Apelido" value={name} onChange={setName} placeholder="Opcional" maxLength={40} returnKeyType="done" />
      </Group>
    </ModalScreen>
  );
}
