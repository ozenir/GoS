import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatMonth, formatPct, useFinance, useToday, type Debt } from '@/core';

import { InlineError, Notice } from '../components/Bits';
import { Button } from '../components/Button';
import { Group } from '../components/Card';
import { errorMessage, toast } from '../components/Feedback';
import { Row } from '../components/Rows';
import { afterSheet, Sheet } from '../components/Sheet';
import { haptic } from '../haptics';
import { useMoney } from '../money';
import { space } from '../theme';
import { AccountChips } from './AccountChips';
import { DEBT_KIND } from './format';

/** Detalhe da dívida: registrar a parcela do mês ou editar os dados. */
export function DebtSheet({ debt, onClose }: { debt: Debt | null; onClose: () => void }) {
  // Mantém o conteúdo enquanto a folha se fecha.
  const [last, setLast] = useState(debt);
  if (debt && debt !== last) setLast(debt);
  const d = debt ?? last;
  return (
    <Sheet visible={!!debt} onClose={onClose} title={d?.name ?? 'Dívida'}>
      {d ? <Body key={d.id} debt={d} onClose={onClose} /> : <View />}
    </Sheet>
  );
}

function Body({ debt: d, onClose }: { debt: Debt; onClose: () => void }) {
  const today = useToday();
  const month = today.slice(0, 7);
  const { money, tint } = useMoney();
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const paid = useFinance((s) => s.transactions.some((t) => t.externalId?.startsWith(`divida:${d.id}:${month}:`)));
  const pay = useFinance((s) => s.payDebtInstallment);
  const [account, setAccount] = useState<string | undefined>(accounts.length === 1 ? accounts[0].id : undefined);
  const [error, setError] = useState<string | null>(null);
  const settled = d.balance <= 0;
  const register = () => {
    setError(null);
    try {
      if (!account) throw new Error('Escolha a conta de pagamento.');
      pay(d.id, account);
      haptic.success();
      onClose();
      toast('Parcela registrada');
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <View style={{ gap: space.xl }}>
      <Group>
        <Row first title="Saldo devedor" value={money(d.balance)} valueColor={tint('divida', d.balance)} />
        <Row title="Parcela" sub={settled ? undefined : `${d.remainingInstallments} restantes`} value={money(d.monthlyPayment)} valueColor={tint('despesa', d.monthlyPayment)} />
        <Row title="Juros" value={`${formatPct(d.monthlyRate, 2)} a.m.`} />
        <Row title="Tipo" value={DEBT_KIND[d.kind]} />
      </Group>
      {settled ? <Notice icon="circle-check">Dívida quitada.</Notice> : paid ? (
        <Notice icon="circle-check">A parcela de {formatMonth(month, 'longo').split(' ')[0]} já foi registrada.</Notice>
      ) : (
        <>
          <AccountChips label="Pagar com" value={account} onChange={setAccount} />
          <InlineError message={error} />
          <Button label="Registrar parcela do mês" icon="check" onPress={register} />
        </>
      )}
      <Button kind="secondary" icon="pencil" label="Editar dívida" onPress={() => { onClose(); afterSheet(() => router.push({ pathname: '/nova/divida', params: { id: d.id } })); }} />
    </View>
  );
}
