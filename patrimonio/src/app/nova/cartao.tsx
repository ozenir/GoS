import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { INSTITUTIONS, useFinance, type CreditCard } from '@/core';
import { Button } from '@/ui/components/Button';
import { Group } from '@/ui/components/Card';
import { confirm, toast } from '@/ui/components/Feedback';
import { AmountInput, SelectField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { haptic } from '@/ui/haptics';

const BRANDS = [{ value: 'visa', label: 'Visa' }, { value: 'mastercard', label: 'Mastercard' }, { value: 'elo', label: 'Elo' }, { value: 'amex', label: 'American Express' }];
const DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Dia ${i + 1}` }));

export default function NovoCartao() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useFinance((s) => s.cards.find((a) => a.id === id));
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const add = useFinance((s) => s.addCard);
  const update = useFinance((s) => s.updateCard);
  const remove = useFinance((s) => s.removeCard);
  const [limit, setLimit] = useState(existing?.limit ?? 0);
  const [name, setName] = useState(existing?.name ?? '');
  const [bank, setBank] = useState<string | undefined>(existing?.institutionId);
  const [brand, setBrand] = useState<string>(existing?.brand ?? 'mastercard');
  const [last4, setLast4] = useState(existing?.last4 ?? '');
  const [closing, setClosing] = useState(String(existing?.closingDay ?? 3));
  const [due, setDue] = useState(String(existing?.dueDay ?? 10));
  const [account, setAccount] = useState(existing?.paymentAccountId ?? accounts[0]?.id ?? '');

  const save = () => {
    if (limit <= 0) throw new Error('Informe o limite do cartão.');
    if (!bank) throw new Error('Escolha a instituição.');
    const data = { name: name.trim() || INSTITUTIONS.find((x) => x.id === bank)!.name, institutionId: bank, brand: brand as CreditCard['brand'], last4, limit, closingDay: Number(closing), dueDay: Number(due), paymentAccountId: account || undefined };
    if (existing) update(existing.id, data);
    else add(data);
    haptic.success();
    toast(existing ? 'Cartão atualizado' : 'Cartão adicionado');
    goBack();
  };

  return (
    <ModalScreen
      title={existing ? 'Editar cartão' : 'Novo cartão'}
      onSave={save}
      extra={existing ? (
        <Button kind="danger" icon="trash-2" label="Remover cartão" onPress={async () => {
          if (await confirm({ title: `Remover ${existing.name}?`, message: 'As compras já feitas continuam no histórico. As parcelas futuras são apagadas.', confirmLabel: 'Remover', destructive: true })) { remove(existing.id); toast('Cartão removido'); goBack(); }
        }} />
      ) : undefined}>
      <AmountInput label="Limite total" value={limit} onChange={setLimit} autoFocus={!existing} />
      <Txt variant="sub" tone="secondary" align="center" style={{ marginTop: -24 }}>Limite total</Txt>
      <Group footer="Só os 4 últimos dígitos. Nunca pedimos o número completo, a validade ou o código.">
        <SelectField first label="Instituição" value={bank} onChange={setBank} options={INSTITUTIONS.map((x) => ({ value: x.id, label: x.name }))} />
        <SelectField label="Bandeira" value={brand} onChange={setBrand} options={BRANDS} />
        <TextField label="Final do cartão" value={last4} onChange={(t) => setLast4(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="4 dígitos" maxLength={4} />
        <TextField label="Apelido" value={name} onChange={setName} placeholder="Opcional" maxLength={40} returnKeyType="done" />
      </Group>
      <Group>
        <SelectField first label="Fechamento" value={closing} onChange={setClosing} options={DAYS} />
        <SelectField label="Vencimento" value={due} onChange={setDue} options={DAYS} />
        <SelectField label="Conta de pagamento" value={account} onChange={setAccount} options={[{ value: '', label: 'Nenhuma' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))]} />
      </Group>
    </ModalScreen>
  );
}
