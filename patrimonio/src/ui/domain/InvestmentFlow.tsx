import { useState } from 'react';
import { View } from 'react-native';

import { useFinance } from '@/core';

import { InlineError } from '../components/Bits';
import { Button } from '../components/Button';
import { errorMessage, toast } from '../components/Feedback';
import { AmountInput } from '../components/Form';
import { haptic } from '../haptics';
import { space } from '../theme';
import { AccountChips } from './AccountChips';

/** Aporte ou resgate: muda o investimento e a conta. */
export function InvestmentFlow({ id, out, suggested = 0, onDone }: { id: string; /** Resgate. */ out?: boolean; suggested?: number; onDone: () => void }) {
  const contribute = useFinance((s) => (out ? s.withdrawFromInvestment : s.contributeToInvestment));
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const [amount, setAmount] = useState(suggested);
  const [account, setAccount] = useState<string | undefined>(accounts[0]?.id);
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: space.xl }}>
      <AmountInput value={amount} onChange={setAmount} autoFocus label={out ? 'Valor do resgate' : 'Valor do aporte'} />
      <AccountChips label={out ? 'Vai para' : 'Sai de'} value={account} onChange={setAccount} />
      <InlineError message={error} />
      <Button
        label={out ? 'Resgatar' : 'Aportar'}
        disabled={amount <= 0 || !account}
        onPress={() => {
          try {
            contribute(id, amount, account!);
            haptic.success();
            onDone();
            toast(out ? 'Resgate registrado' : 'Aporte registrado');
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      />
    </View>
  );
}
