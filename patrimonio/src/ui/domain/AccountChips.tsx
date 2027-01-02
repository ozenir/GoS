import { View } from 'react-native';

import { useAccountBalances, useFinance } from '@/core';

import { Chip } from '../components/Bits';
import { Txt } from '../components/Txt';
import { useMoney } from '../money';
import { space } from '../theme';

/** Escolha da conta dentro de uma folha, com o saldo de cada uma. */
export function AccountChips({ label, value, onChange }: { label: string; value?: string; onChange: (id: string) => void }) {
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const balances = useAccountBalances();
  const { money } = useMoney();
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="sub" tone="secondary">{label}</Txt>
      {accounts.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {accounts.map((a) => <Chip key={a.id} icon="wallet" label={a.name} selected={value === a.id} onPress={() => onChange(a.id)} />)}
        </View>
      ) : <Txt variant="callout" tone="secondary">Cadastre uma conta primeiro.</Txt>}
      {value ? <Txt variant="caption" tone="tertiary">Saldo atual: {money(balances[value] ?? 0)}</Txt> : null}
    </View>
  );
}
