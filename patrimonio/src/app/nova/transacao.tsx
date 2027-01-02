import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { categoryById, formatMoney, suggestCategory, useFinance, useToday, type PaymentMethod, type Recurrence, type TransactionType } from '@/core';
import { Chip, Notice, Segmented } from '@/ui/components/Bits';
import { MoreLink, Group } from '@/ui/components/Card';
import { toast } from '@/ui/components/Feedback';
import { DateField } from '@/ui/components/Dates';
import { AmountInput, SelectField, TextField } from '@/ui/components/Form';
import { goBack, ModalScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { CategoryField } from '@/ui/domain/CategoryPicker';
import { METHOD, options, RECURRENCE } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';
import { linkedTo } from '@/ui/domain/linked';
import { Money } from '@/ui/money';
import { GUTTER, space, useTheme } from '@/ui/theme';

/** Valor, categoria, salvar: três toques para o caso comum. O resto tem bons padrões. */
export default function NovaTransacao() {
  const { c } = useTheme();
  const today = useToday();
  const params = useLocalSearchParams<{ id?: string; cartao?: string; conta?: string }>();
  const existing = useFinance((s) => s.transactions.find((t) => t.id === params.id));
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const cards = useFinance((s) => s.cards);
  // A última origem usada que ainda existe: uma conta ou cartão removido não volta sozinho.
  const lastSource = useFinance((s) => s.transactions.findLast((t) => t.type === 'despesa' && t.source === 'manual' && (t.cardId ? s.cards.some((k) => k.id === t.cardId) : s.accounts.some((a) => a.id === t.accountId && !a.archived))));
  const add = useFinance((s) => s.addTransaction);
  const update = useFinance((s) => s.updateTransaction);
  const contribute = useFinance((s) => s.contributeToInvestment);

  const [type, setType] = useState<TransactionType>(existing?.type ?? 'despesa');
  const [amount, setAmount] = useState(existing?.amount ?? 0);
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState<string | undefined>(existing?.categoryId);
  const [date, setDate] = useState(existing?.date ?? today);
  const [source, setSource] = useState<string>(() => {
    if (existing) return existing.cardId ? `card:${existing.cardId}` : `acc:${existing.accountId ?? ''}`;
    if (params.cartao) return `card:${params.cartao}`;
    if (params.conta) return `acc:${params.conta}`;
    if (lastSource?.cardId) return `card:${lastSource.cardId}`;
    return `acc:${lastSource?.accountId ?? accounts[0]?.id ?? ''}`;
  });
  const [to, setTo] = useState<string | undefined>(existing?.toAccountId);
  const [method, setMethod] = useState<PaymentMethod>(existing?.method ?? 'pix');
  const [recurrence, setRecurrence] = useState<Recurrence>(existing?.recurrence ?? 'nenhuma');
  const [installments, setInstallments] = useState(1);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [investment, setInvestment] = useState('');
  const [more, setMore] = useState(!!existing);

  const isCard = source.startsWith('card:') && type === 'despesa';
  const cardId = isCard ? source.slice(5) : undefined;
  const accountId = isCard ? undefined : source.startsWith('acc:') ? source.slice(4) : accounts[0]?.id;
  const guess = description.trim() && type !== 'transferencia' ? suggestCategory(description, type) : undefined;
  const chosen = category ?? guess;

  const linked = existing ? linkedTo(existing) : null;
  const investments = useFinance((s) => s.investments);
  // O aporte move dinheiro da conta para o ativo de uma vez, e só vale para hoje.
  const canInvest = !existing && type === 'despesa' && chosen === 'investimentos' && !isCard && !!accountId && date === today && recurrence === 'nenhuma' && investments.length > 0;

  const sources = [
    ...accounts.map((a) => ({ value: `acc:${a.id}`, label: a.name })),
    ...(type === 'despesa' ? cards.map((k) => ({ value: `card:${k.id}`, label: k.name })) : []),
  ];
  const activeSource = isCard ? source : `acc:${accountId ?? ''}`;

  const save = () => {
    if (existing && linked) {
      update(existing.id, { description: description.trim() || existing.description, notes: notes.trim() || undefined });
      toast('Alterações salvas');
      goBack();
      return;
    }
    if (amount <= 0) throw new Error('Informe o valor.');
    if (!sources.length) throw new Error('Cadastre uma conta antes de registrar movimentações.');
    if (type === 'transferencia' && !to) throw new Error('Escolha a conta de destino.');
    if (type !== 'transferencia' && !chosen) throw new Error('Escolha uma categoria.');
    const base = {
      type,
      amount,
      date,
      description: description.trim() || (type === 'transferencia' ? 'Transferência' : categoryById(chosen!).name),
      categoryId: type === 'transferencia' ? 'transferencia' : chosen!,
      accountId,
      toAccountId: type === 'transferencia' ? to : undefined,
      cardId,
      method: isCard ? ('credito' as const) : method === 'credito' ? ('debito' as const) : method,
      recurrence,
      notes: notes.trim() || undefined,
    };
    if (existing) update(existing.id, base);
    else if (canInvest && investment) {
      const id = contribute(investment, amount, accountId!);
      const extra = { ...(description.trim() ? { description: description.trim() } : null), ...(notes.trim() ? { notes: notes.trim() } : null) };
      if (Object.keys(extra).length) update(id, extra);
    }
    else add(base, isCard && installments > 1 ? { installments } : undefined);
    haptic.success();
    toast(existing ? 'Alterações salvas' : `${{ receita: 'Receita', despesa: 'Despesa', transferencia: 'Transferência' }[type]} registrada`);
    goBack();
  };

  if (existing && linked) {
    return (
      <ModalScreen title="Editar movimentação" onSave={save} saveLabel="Salvar alterações">
        <Money value={existing.amount} variant="hero" align="center" style={{ marginVertical: space.xl }} />
        <Notice icon="link">Ligado a {linked === 'investimento' ? 'um investimento' : `uma ${linked}`}: o valor e a data não mudam aqui. Para corrigir, exclua e registre de novo.</Notice>
        <Group>
          <TextField first label="Descrição" value={description} onChange={setDescription} maxLength={80} returnKeyType="done" />
          <TextField label="Observação" value={notes} onChange={setNotes} placeholder="Opcional" maxLength={200} />
        </Group>
      </ModalScreen>
    );
  }

  return (
    <ModalScreen title={existing ? 'Editar movimentação' : 'Nova movimentação'} onSave={save} saveLabel={existing ? 'Salvar alterações' : 'Salvar'} canSave={amount > 0}>
      <Segmented
        label="Tipo"
        value={type}
        onChange={(v) => { setType(v); setCategory(undefined); }}
        options={[{ value: 'despesa', label: 'Despesa' }, { value: 'receita', label: 'Receita' }, { value: 'transferencia', label: 'Transferência' }]}
      />
      <AmountInput value={amount} onChange={setAmount} autoFocus={!existing} color={type === 'receita' ? c.positive : undefined} />

      <View style={{ gap: space.sm }}>
        <Txt variant="sub" tone="secondary">{type === 'receita' ? 'Entra em' : type === 'transferencia' ? 'Sai de' : 'Pago com'}</Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm }}>
          {sources.map((s) => <Chip key={s.value} label={s.label} icon={s.value.startsWith('card:') ? 'credit-card' : 'wallet'} selected={activeSource === s.value} onPress={() => setSource(s.value)} />)}
          {!sources.length ? <Chip label="Cadastrar conta" icon="plus" selected={false} onPress={() => router.push('/nova/conta')} /> : null}
        </ScrollView>
      </View>

      {type === 'transferencia' ? (
        <View style={{ gap: space.sm }}>
          <Txt variant="sub" tone="secondary">Vai para</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {accounts.filter((a) => a.id !== accountId).map((a) => <Chip key={a.id} label={a.name} icon="wallet" selected={to === a.id} onPress={() => setTo(a.id)} />)}
            {accounts.length < 2 ? <Txt variant="callout" tone="secondary">Você precisa de duas contas para transferir.</Txt> : null}
          </View>
        </View>
      ) : (
        <View style={{ gap: space.sm }}>
          <Txt variant="sub" tone="secondary">Categoria{!category && guess ? ' sugerida' : ''}</Txt>
          <CategoryField key={type} kind={type} value={chosen} onChange={setCategory} />
        </View>
      )}

      {canInvest ? (
        <Group footer={investment ? 'O valor sai da conta e entra no investimento.' : undefined}>
          <SelectField first label="Em qual investimento?" value={investment} onChange={setInvestment} options={[{ value: '', label: 'Só registrar' }, ...investments.map((x) => ({ value: x.id, label: x.name }))]} />
        </Group>
      ) : null}

      <Group>
        <TextField first label="Descrição" value={description} onChange={setDescription} placeholder="Opcional" maxLength={80} returnKeyType="done" />
        <DateField label="Data" quick="passado" steps value={date} onChange={(d) => d && setDate(d)} />
        {isCard && !existing ? (
          <SelectField label="Parcelas" value={String(installments)} onChange={(v) => setInstallments(Number(v))} options={Array.from({ length: 24 }, (_, i) => ({ value: String(i + 1), label: i === 0 ? 'À vista' : `${i + 1}x de ${formatMoney(Math.floor(amount / (i + 1)))}` }))} />
        ) : null}
        {more ? (
          <>
            {!isCard && type !== 'transferencia' ? <SelectField label="Forma" value={method === 'credito' ? 'debito' : method} onChange={(v) => setMethod(v as PaymentMethod)} options={options(METHOD).filter((o) => o.value !== 'credito')} /> : null}
            {installments === 1 && !existing?.installment ? <SelectField label="Repetição" value={recurrence} onChange={(v) => setRecurrence(v as Recurrence)} options={options(RECURRENCE)} /> : null}
            <TextField label="Observação" value={notes} onChange={setNotes} placeholder="Opcional" maxLength={200} />
          </>
        ) : null}
      </Group>
      {more ? null : <View style={{ alignItems: 'center' }}><MoreLink label="Mais opções" icon="plus" onPress={() => setMore(true)} /></View>}
    </ModalScreen>
  );
}
