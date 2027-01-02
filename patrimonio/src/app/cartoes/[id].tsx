import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { formatDate, formatMonth, formatPct, useAccountBalances, useCards, useFinance, useInvoices, useTransactionFlags } from '@/core';
import { Chip, EmptyState, InlineError, ProgressBar, Tag } from '@/ui/components/Bits';
import { Button, IconButton } from '@/ui/components/Button';
import { Card, Group, SectionHeader } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { Row } from '@/ui/components/Rows';
import { goBack, Screen } from '@/ui/components/Screen';
import { afterSheet, Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { BankBadge } from '@/ui/domain/Bank';
import { CardFace, useCardLabel } from '@/ui/domain/CreditCard';
import { INVOICE } from '@/ui/domain/format';
import { TransactionRow } from '@/ui/domain/TransactionRow';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { CONTENT_MAX, font, GUTTER, space, useLayout, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function Cartao() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { width: screen } = useLayout();
  const cards = useCards();
  const index = cards.findIndex((x) => x.card.id === id);
  const s = cards[index];
  const invoices = useInvoices(id);
  const flags = useTransactionFlags();
  const accounts = useFinance((st) => st.accounts).filter((a) => !a.archived);
  const balances = useAccountBalances();
  const pay = useFinance((st) => st.payInvoice);
  const label = useCardLabel();
  const { money, tint } = useMoney();
  const months = useRef<ComponentRef<typeof ScrollView>>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!s) {
    return <Screen title="Cartão"><EmptyState icon="credit-card" title="Cartão não encontrado" body="Ele pode ter sido removido." action="Voltar" onAction={goBack} /></Screen>;
  }

  const selected = invoices.find((x) => x.month === (month ?? s.current.month)) ?? s.current;
  const st = INVOICE[selected.status];
  const w = Math.min(CONTENT_MAX, screen) - GUTTER * 2;
  const faceW = Math.min(w, 420);
  const payable = selected.total > 0 && (selected.status === 'fechada' || selected.status === 'vencida');

  const confirmPay = (accountId: string) => {
    setError(null);
    try {
      pay(s.card.id, selected.month, accountId);
      haptic.success();
      toast('Fatura marcada como paga');
      setPaying(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Screen title={s.card.name} right={<IconButton icon="pencil" label="Editar cartão" onPress={() => router.push({ pathname: '/nova/cartao', params: { id: s.card.id } })} />}>
      <View accessible accessibilityLabel={label(s)} style={{ alignItems: 'center' }}>
        <CardFace summary={s} tint={index} width={faceW} height={Math.round(faceW * 0.58)} />
      </View>

      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="sub" tone="secondary">Limite disponível</Txt>
            <Money value={s.available} color={tint('uso', s.usedPct)} variant="title2" />
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Txt variant="sub" tone="secondary">Limite total</Txt>
            <Money value={s.card.limit} variant="title2" tone="secondary" align="right" />
          </View>
        </View>
        <ProgressBar label={`${formatPct(s.usedPct, 0)} do limite usado`} value={s.usedPct} color={s.usedPct > 1 ? c.negative : s.usedPct >= 0.8 ? c.warning : c.accent} height={10} />
        <Txt variant="caption" tone="secondary">Fecha dia {s.card.closingDay}, vence dia {s.card.dueDay}.{s.futureInstallments > 0 ? ` Parcelas futuras somam ${money(s.futureInstallments)}.` : ''}</Txt>
      </Card>

      <View style={{ gap: space.md }}>
        <SectionHeader title="Faturas" />
        <Spot id="cartao.fatura" style={{ gap: space.md }}>
        <ScrollView ref={months} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm }}>
          {invoices.map((x) => (
            // Abre já com a fatura atual à vista, e não com a mais antiga.
            <View key={x.month} onLayout={x.month === selected.month && month === null ? (e) => months.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - GUTTER * 4), animated: false }) : undefined}>
              <Chip label={formatMonth(x.month, 'curto')} selected={x.month === selected.month} onPress={() => setMonth(x.month)} />
            </View>
          ))}
        </ScrollView>
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Txt variant="sub" tone="secondary">Fatura de {formatMonth(selected.month, 'longo')}</Txt>
              <Money value={selected.total} means="despesa" variant="title" />
            </View>
            <Tag label={st.label} tone={st.tone} />
          </View>
          <Txt variant="sub" tone="secondary">Fecha em {formatDate(selected.closingDate, 'curta')} e vence em {formatDate(selected.dueDate, 'curta')}.</Txt>
          {payable ? <Button label="Pagar fatura" onPress={() => { setError(null); setPaying(true); }} /> : null}
        </Card>
        </Spot>
        {selected.transactions.length ? (
          <Group>{selected.transactions.map((t, i) => <TransactionRow key={t.id} t={t} first={i === 0} flags={flags[t.id]} showDate />)}</Group>
        ) : <Txt variant="callout" tone="secondary" align="center" style={{ paddingVertical: space.lg }}>Nenhuma compra nesta fatura.</Txt>}
      </View>

      <Sheet visible={paying} onClose={() => setPaying(false)} title="Pagar com qual conta?">
        <View style={{ gap: space.lg }}>
          <Txt variant="callout" tone="secondary">O app registra o pagamento de <Txt variant="callout" style={{ fontFamily: font.bold }}>{money(selected.total)}</Txt> e desconta da conta. O pagamento em si é feito no app do banco.</Txt>
          <InlineError message={error} />
          {accounts.length ? (
            <Group>
              {accounts.map((a, i) => <Row key={a.id} first={i === 0} leading={<BankBadge institutionId={a.institutionId} />} title={a.name} sub={`Saldo ${money(balances[a.id] ?? 0)}${a.id === s.card.paymentAccountId ? ' · conta padrão' : ''}`} chevron onPress={() => confirmPay(a.id)} />)}
            </Group>
          ) : <Button label="Cadastrar conta" onPress={() => { setPaying(false); afterSheet(() => router.push('/nova/conta')); }} />}
        </View>
      </Sheet>
    </Screen>
  );
}
